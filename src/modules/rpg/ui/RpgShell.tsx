import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  UserPlus,
} from 'lucide-react';
import { createBioMechCreature } from '../data/pets';
import { CHAPTER_01_STORY_NODES } from '../data/story/chapter01_ashes_and_bond';
import { DAY_01_START_NODE_ID, DAY_01_STORY_NODES } from '../data/story/day01_awakening';
import type {
  BattleState,
  CreatureSpeciesId,
  CustomAvatar,
  PetId,
  SaveData,
  StoryChoice,
} from '../data/types';
import { rpgAudioVfx } from '../engine/audioVfx';
import {
  createBattleState,
  type CreateBattleOptions,
} from '../engine/battleEngine';
import {
  addItemsToInventory,
  applyRewardsToSave,
  clearRpgSave,
  createNewSave,
  getNextDay1StoryNodeId,
  loadRpgSave,
  purchaseArmoryUpgrade,
  saveRpgData,
} from '../engine/saveStore';
import { STUDY_SPRING } from '../../study/components/studyTheme';
import { BattleScene } from './BattleScene';
import { CharacterCreator } from './CharacterCreator';
import { DialogueOverlay } from './DialogueOverlay';
import { HeroAvatarSvg, PetPortraitSvg } from './SquadAvatar';
import { WorldView } from './WorldView';

const ALL_STORY_NODES = {
  ...DAY_01_STORY_NODES,
  ...CHAPTER_01_STORY_NODES,
};

type RpgScreen = 'title' | 'creator' | 'dialogue' | 'world' | 'battle';

export function RpgShell() {
  const [save, setSave] = useState<SaveData | null>(() => loadRpgSave());
  const [screen, setScreen] = useState<RpgScreen>('title');
  const [activeStoryNodeId, setActiveStoryNodeId] = useState<string>(
    DAY_01_START_NODE_ID,
  );
  const [activeBattle, setActiveBattle] = useState<BattleState | null>(null);
  const [lastBattleConfig, setLastBattleConfig] = useState<{
    enemyIds: string[];
    title: string;
    nextStoryNodeId?: string;
    options?: CreateBattleOptions;
  } | null>(null);

  useEffect(() => {
    if (save) {
      saveRpgData(save);
    }
  }, [save]);

  const handleStartNewGame = (avatar: CustomAvatar, petId: PetId) => {
    rpgAudioVfx.playHealChime();
    const fresh = createNewSave(avatar, petId);
    saveRpgData(fresh);
    setSave(fresh);
    setActiveStoryNodeId(DAY_01_START_NODE_ID);
    setScreen('dialogue');
  };

  const handleContinueSave = () => {
    if (!save) {
      return;
    }
    rpgAudioVfx.playUiClick();
    if (
      save.storyFlags.day01_completed ||
      save.storyFlags.seen_intro_bus_stop ||
      save.completedStoryNodes.includes('d01_patrol_skirmish')
    ) {
      setScreen('world');
      return;
    }
    setActiveStoryNodeId(getNextDay1StoryNodeId(save));
    setScreen('dialogue');
  };

  const handleStorySelectPet = (nextPetId: PetId) => {
    setSave((prev) => {
      if (!prev) {
        return prev;
      }
      const nextCaptured = [...prev.capturedPets];
      if (nextCaptured[0]) {
        nextCaptured[0] = createBioMechCreature(nextPetId, {
          level: prev.level,
          uidSuffix: 'starter',
        });
      }
      return {
        ...prev,
        petId: nextPetId,
        capturedPets: nextCaptured,
        activePetIndex: 0,
      };
    });
  };

  const handleCompleteStoryNode = (choice?: StoryChoice) => {
    if (!save) {
      return;
    }
    const node = ALL_STORY_NODES[activeStoryNodeId];
    if (!node) {
      setScreen('world');
      return;
    }

    const bondEventId = choice?.bondEventId ?? node.bondEventId;
    const nextBondEvents =
      bondEventId && !save.bondEventsSeen.includes(bondEventId)
        ? [...save.bondEventsSeen, bondEventId]
        : save.bondEventsSeen;

    let nextSave: SaveData = {
      ...save,
      completedStoryNodes: save.completedStoryNodes.includes(node.id)
        ? save.completedStoryNodes
        : [...save.completedStoryNodes, node.id],
      storyFlags: {
        ...save.storyFlags,
        ...(node.setFlag ? { [node.setFlag]: true } : {}),
        ...(choice?.setFlag ? { [choice.setFlag]: true } : {}),
      },
      unlockedSectors:
        node.unlockSectorId && !save.unlockedSectors.includes(node.unlockSectorId)
          ? [...save.unlockedSectors, node.unlockSectorId]
          : save.unlockedSectors,
      petId: choice?.switchPetId ?? save.petId,
      bondLevel: save.bondLevel + (choice?.bondGain ?? 0),
      bondEventsSeen: nextBondEvents,
      inventory: choice?.itemReward
        ? addItemsToInventory(save.inventory, choice.itemReward)
        : save.inventory,
    };

    const bonusExp = (node.rewardExp ?? 0) + (choice?.grantExp ?? 0);
    const bonusScrap = (node.rewardScrap ?? 0) + (choice?.grantScrap ?? 0);
    if (bonusExp > 0 || bonusScrap > 0) {
      nextSave = applyRewardsToSave(nextSave, {
        exp: bonusExp,
        scrap: bonusScrap,
      }).nextSave;
    }

    setSave(nextSave);

    if (node.type === 'battle' && node.battleEnemyIds) {
      const title = node.battleTitle ?? node.title;
      const battleOptions: CreateBattleOptions = {
        includeKaelen: Boolean(node.includeKaelenInBattle),
        canFlee: !node.includeKaelenInBattle,
      };
      const battle = createBattleState(
        nextSave,
        node.battleEnemyIds,
        title,
        battleOptions,
      );
      setLastBattleConfig({
        enemyIds: node.battleEnemyIds,
        title,
        nextStoryNodeId: node.nextNodeId,
        options: battleOptions,
      });
      setActiveBattle(battle);
      setScreen('battle');
      return;
    }

    const nextNodeId = choice?.nextNodeId ?? node.nextNodeId;
    if (nextNodeId && ALL_STORY_NODES[nextNodeId] && !node.returnToWorldOnEnd) {
      setActiveStoryNodeId(nextNodeId);
      setScreen('dialogue');
      return;
    }

    setScreen('world');
  };

  const handleLaunchEncounter = (
    enemyIds: string[],
    title: string,
    options?: {
      isWild?: boolean;
      wildSpeciesId?: CreatureSpeciesId;
      includeKaelen?: boolean;
      nextStoryNodeId?: string;
    },
  ) => {
    if (!save) {
      return;
    }
    const battleOptions: CreateBattleOptions = {
      isWild: options?.isWild,
      wildSpeciesId: options?.wildSpeciesId,
      includeKaelen: options?.includeKaelen,
    };
    const battle = createBattleState(save, enemyIds, title, battleOptions);
    setLastBattleConfig({
      enemyIds,
      title,
      nextStoryNodeId: options?.nextStoryNodeId,
      options: battleOptions,
    });
    setActiveBattle(battle);
    setScreen('battle');
  };

  const handleBattleVictory = (finalState: BattleState) => {
    if (!save) {
      return;
    }
    const { nextSave: rewardedSave } = applyRewardsToSave(save, {
      exp: finalState.rewards.exp,
      scrap: finalState.rewards.scrap,
      countVictory: true,
    });
    const nextSave: SaveData = {
      ...rewardedSave,
      inventory: { ...finalState.inventory },
      capturedPets: finalState.capturedPet
        ? [...rewardedSave.capturedPets, finalState.capturedPet]
        : rewardedSave.capturedPets,
    };
    setSave(nextSave);
    setActiveBattle(null);

    if (
      lastBattleConfig?.nextStoryNodeId &&
      ALL_STORY_NODES[lastBattleConfig.nextStoryNodeId]
    ) {
      setActiveStoryNodeId(lastBattleConfig.nextStoryNodeId);
      setLastBattleConfig(null);
      setScreen('dialogue');
      return;
    }

    setLastBattleConfig(null);
    setScreen('world');
  };

  const handleRetryBattle = () => {
    if (!save || !lastBattleConfig) {
      return;
    }
    setActiveBattle(
      createBattleState(
        save,
        lastBattleConfig.enemyIds,
        lastBattleConfig.title,
        lastBattleConfig.options,
      ),
    );
  };

  const handleUpgradeArmory = (slot: 'weapon' | 'armor' | 'core') => {
    setSave((prev) => {
      if (!prev) {
        return prev;
      }
      return purchaseArmoryUpgrade(prev, slot).nextSave;
    });
  };

  const handleResetCharacter = () => {
    clearRpgSave();
    setSave(null);
    setActiveBattle(null);
    setLastBattleConfig(null);
    setScreen('creator');
  };

  return (
    <div className="mx-auto max-w-6xl">
      <AnimatePresence mode="sync" initial={false}>
        {screen === 'title' && (
          <motion.section
            key="rpg-title"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }}
            transition={STUDY_SPRING}
            aria-label="Màn hình chính Ashes of Aether"
            className="relative overflow-hidden rounded-3xl border border-cyan-400/25 border-t-cyan-300/50 bg-gradient-to-br from-[#0A0D12]/95 via-[#0C131F]/95 to-[#07090F] p-8 sm:p-12 shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
          >
            {/* Atmospheric Neon Ruins Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-emerald-500/12 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -bottom-24 h-80 w-80 rounded-full bg-cyan-500/14 blur-3xl"
            />

            <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-400/12 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-cyan-200 uppercase">
                    <Sparkles className="h-3.5 w-3.5" />
                    Ashes &amp; Bond · Top-Down RPG
                  </span>
                  <span className="rounded-full border border-amber-400/35 bg-amber-400/12 px-3 py-1 font-mono text-[11px] font-semibold text-amber-200">
                    CHAPTER 01 · SECTOR 01
                  </span>
                </div>

                <div>
                  <h2 className="text-3xl font-extrabold tracking-tight text-slate-50 sm:text-5xl">
                    Ashes of Aether
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
                    Khám phá tàn tích hậu tận thế dưới vòm tro neon. Kiến tạo lữ khách
                    riêng, đồng hành cùng sinh vật Bio-Mech, và làm chủ chiến thuật
                    <strong className="text-cyan-200"> AP &amp; Weakness Break</strong>{' '}
                    theo lượt.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
                    <Swords className="mb-1.5 h-4 w-4 text-amber-300" />
                    <p className="text-xs font-bold text-slate-100">Break 1.75x</p>
                    <p className="text-[11px] text-slate-400">
                      Phá khiên theo nguyên tố, choáng 1 lượt
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
                    <Shield className="mb-1.5 h-4 w-4 text-emerald-300" />
                    <p className="text-xs font-bold text-slate-100">Bio-Mech Pet</p>
                    <p className="text-[11px] text-slate-400">
                      3 cộng sự với nội tại &amp; kỹ năng riêng
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
                    <Sparkles className="mb-1.5 h-4 w-4 text-cyan-300" />
                    <p className="text-xs font-bold text-slate-100">Daily Story</p>
                    <p className="text-[11px] text-slate-400">
                      Lưu tiến trình cục bộ qua từng tập
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {save ? (
                    <>
                      <button
                        type="button"
                        onClick={handleContinueSave}
                        className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 px-6 py-3 text-sm font-bold text-slate-950 shadow-[0_12px_32px_rgba(6,182,212,0.3)] transition hover:brightness-110"
                      >
                        <Play className="h-4 w-4" />
                        Tiếp tục Hành trình
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          rpgAudioVfx.playUiClick();
                          setScreen('world');
                        }}
                        className="inline-flex items-center gap-2 rounded-2xl border border-cyan-400/40 bg-cyan-400/15 px-5 py-3 text-xs font-bold text-cyan-100 transition hover:bg-cyan-400/25"
                      >
                        Khám phá Bản đồ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          rpgAudioVfx.playUiClick();
                          setScreen('creator');
                        }}
                        className="inline-flex items-center gap-2 rounded-2xl glass-button px-5 py-3 text-xs font-semibold text-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Tạo Hành trình mới
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        rpgAudioVfx.playUiClick();
                        setScreen('creator');
                      }}
                      className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-[0_12px_32px_rgba(6,182,212,0.3)] transition hover:brightness-110"
                    >
                      <UserPlus className="h-4 w-4" />
                      Bắt đầu Hành trình Mới
                    </button>
                  )}
                </div>
              </div>

              {/* Right Showcase Card */}
              <div className="flex flex-col items-center justify-center rounded-3xl border border-white/[0.08] bg-[#07090F]/80 p-6 text-center">
                {save ? (
                  <>
                    <div className="flex items-end justify-center">
                      <HeroAvatarSvg avatar={save.avatar} size={140} />
                      <PetPortraitSvg petId={save.petId} size={84} className="-ml-4" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-100">
                      {save.avatar.name} · LV.{save.level}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-amber-200">
                      Scrap: {save.scrap} · Chiến thắng: {save.victories}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-end justify-center gap-2">
                      <PetPortraitSvg petId="volt_fox" size={96} />
                      <PetPortraitSvg petId="moss_tort" size={96} />
                      <PetPortraitSvg petId="ember_hound" size={96} />
                    </div>
                    <p className="mt-3 text-xs font-semibold text-cyan-200">
                      Chọn 1 trong 3 đồng đội Bio-Mech &amp; Xuất thân
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Toàn bộ dữ liệu nhân vật và kho đồ lưu cục bộ trên trình duyệt.
                    </p>
                  </>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {screen === 'creator' && (
          <motion.div
            key="rpg-creator"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }}
            transition={STUDY_SPRING}
          >
            <CharacterCreator
              onConfirm={handleStartNewGame}
              onBack={() => setScreen('title')}
            />
          </motion.div>
        )}

        {screen === 'dialogue' && save && ALL_STORY_NODES[activeStoryNodeId] && (
          <DialogueOverlay
            node={ALL_STORY_NODES[activeStoryNodeId]}
            avatar={save.avatar}
            petId={save.petId}
            onSelectPet={handleStorySelectPet}
            onCompleteNode={handleCompleteStoryNode}
            onSkipToWorld={() => setScreen('world')}
          />
        )}

        {screen === 'world' && save && (
          <WorldView
            save={save}
            onUpdateSave={(updater) => setSave((prev) => (prev ? updater(prev) : prev))}
            onLaunchEncounter={handleLaunchEncounter}
            onStartDialogue={(nodeId) => {
              setActiveStoryNodeId(nodeId);
              setScreen('dialogue');
            }}
            onUpgradeArmory={handleUpgradeArmory}
            onResetCharacter={handleResetCharacter}
            onReturnToTitle={() => setScreen('title')}
          />
        )}

        {screen === 'battle' && activeBattle && (
          <BattleScene
            initialBattle={activeBattle}
            onVictory={handleBattleVictory}
            onRetreat={(latestState) => {
              setSave((prev) =>
                prev
                  ? { ...prev, inventory: { ...latestState.inventory } }
                  : prev,
              );
              setActiveBattle(null);
              setScreen('world');
            }}
            onRetry={handleRetryBattle}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
