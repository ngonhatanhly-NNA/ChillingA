import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  Backpack,
  CircleDot,
  Flame,
  Footprints,
  Heart,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ITEM_ORDER, getItemDef } from '../data/items';
import { getCreatureSpeciesDef } from '../data/pets';
import { ELEMENT_META, getSkillById } from '../data/skills';
import type { BattleState, BattleUnit, ItemId } from '../data/types';
import { rpgAudioVfx } from '../engine/audioVfx';
import {
  calculateCaptureProbability,
  executeEnemyTurn,
  executePlayerSkill,
  executeThrowCaptureCore,
  executeUseItem,
  getKaelenBondCritBonus,
  getKaelenBondShieldPercent,
  getUnitByUid,
} from '../engine/battleEngine';
import { STUDY_SPRING } from '../../study/components/studyTheme';
import { AnimePortrait } from './AnimePortrait';
import {
  EnemyPortraitSvg,
  HeroAvatarSvg,
  PetPortraitSvg,
} from './SquadAvatar';

interface BattleSceneProps {
  initialBattle: BattleState;
  onVictory: (finalState: BattleState) => void;
  onRetreat: (latestState: BattleState) => void;
  onRetry: () => void;
}

type CommandMode = 'skills' | 'items';

interface FloatingNumber {
  id: string;
  uid: string;
  amount: number;
  kind: 'hit' | 'crit' | 'break' | 'heal' | 'buff' | 'capture' | 'assist';
}

interface CaptureAnimState {
  phase: 'arc' | 'shake' | 'burst';
  shakes: 1 | 2 | 3;
  caught: boolean;
  message: string;
  pendingBattle: BattleState;
}

function HpBarWithGhost({
  hp,
  maxHp,
  barrierHp,
  side,
}: {
  hp: number;
  maxHp: number;
  barrierHp: number;
  side: 'player' | 'enemy';
}) {
  const pct = Math.max(
    0,
    Math.min(100, Math.round((hp / Math.max(1, maxHp)) * 100)),
  );
  const fillClass =
    side === 'player'
      ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
      : 'bg-gradient-to-r from-rose-500 to-amber-400';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between font-mono text-[11px]">
        <span className="text-slate-300">
          HP {hp}/{maxHp}
        </span>
        {barrierHp > 0 && (
          <span className="inline-flex items-center gap-0.5 text-cyan-300">
            <Shield className="h-3 w-3" />+{barrierHp}
          </span>
        )}
      </div>
      <div className="relative h-2.5 overflow-hidden rounded-full border border-white/10 bg-[#07090F]">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-white/40 transition-all duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
        <div
          className={`relative z-10 h-full rounded-full transition-all duration-200 ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function KaelenCompactBadgeSvg({ size = 86 }: { size?: number }) {
  return <AnimePortrait character="kaelen" emotion="serious" size={size} />;
}

export function BattleScene({
  initialBattle,
  onVictory,
  onRetreat,
  onRetry,
}: BattleSceneProps) {
  const [battle, setBattle] = useState<BattleState>(initialBattle);
  const [commandMode, setCommandMode] = useState<CommandMode>('skills');
  const [selectedTargetUid, setSelectedTargetUid] = useState<string | null>(() => {
    const firstEnemy = initialBattle.units.find(
      (u) => u.side === 'enemy' && u.hp > 0,
    );
    return firstEnemy?.uid ?? null;
  });
  const [floatingNumbers, setFloatingNumbers] = useState<FloatingNumber[]>([]);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const [vfxFlashColor, setVfxFlashColor] = useState<string | null>(null);
  const [captureAnim, setCaptureAnim] = useState<CaptureAnimState | null>(null);
  const [introBanner, setIntroBanner] = useState<boolean>(true);
  const [muted, setMuted] = useState(() => rpgAudioVfx.isMuted());

  useEffect(() => {
    setBattle(initialBattle);
    setCommandMode('skills');
    setCaptureAnim(null);
    setIntroBanner(true);
    const firstEnemy = initialBattle.units.find(
      (u) => u.side === 'enemy' && u.hp > 0,
    );
    setSelectedTargetUid(firstEnemy?.uid ?? null);
    const timer = window.setTimeout(() => setIntroBanner(false), 1600);
    return () => window.clearTimeout(timer);
  }, [initialBattle]);

  useEffect(() => {
    const aliveEnemies = battle.units.filter(
      (u) => u.side === 'enemy' && u.hp > 0,
    );
    if (
      aliveEnemies.length > 0 &&
      !aliveEnemies.some((e) => e.uid === selectedTargetUid)
    ) {
      setSelectedTargetUid(aliveEnemies[0].uid);
    }
  }, [battle.units, selectedTargetUid]);

  useEffect(() => {
    const evt = battle.lastEvent;
    if (!evt || evt.targetUids.length === 0) {
      return;
    }

    if (evt.type === 'break' || evt.type === 'crit') {
      setShakeTrigger((prev) => prev + 1);
    }

    const spawned: FloatingNumber[] = evt.targetUids.map((uid) => ({
      id: `${evt.timestamp}-${uid}`,
      uid,
      amount: evt.amount,
      kind: evt.type,
    }));
    setFloatingNumbers((prev) => [...prev.slice(-6), ...spawned]);

    const timer = window.setTimeout(() => {
      setFloatingNumbers((prev) =>
        prev.filter((item) => !spawned.some((s) => s.id === item.id)),
      );
    }, 850);

    return () => window.clearTimeout(timer);
  }, [battle.lastEvent]);

  // Enemy turn automation (paused during capture animation)
  useEffect(() => {
    if (battle.phase !== 'enemy_turn' || captureAnim) {
      return;
    }
    const timer = window.setTimeout(() => {
      setBattle((prev) => {
        const next = executeEnemyTurn(prev);
        if (next.lastEvent) {
          rpgAudioVfx.playAttackHit('kinetic');
        }
        return next;
      });
    }, 550);

    return () => window.clearTimeout(timer);
  }, [battle.phase, battle.activeUnitUid, battle.turnNumber, captureAnim]);

  const activeUnit = getUnitByUid(battle, battle.activeUnitUid);
  const playerUnits = battle.units.filter((u) => u.side === 'player');
  const enemyUnits = battle.units.filter((u) => u.side === 'enemy');
  const hasBoss = enemyUnits.some((e) => e.isBoss);
  const selectedEnemy =
    enemyUnits.find((e) => e.uid === selectedTargetUid && e.hp > 0) ??
    enemyUnits.find((e) => e.hp > 0) ??
    null;

  const captureCoresLeft = battle.inventory.capture_core ?? 0;
  const estimatedCatchPct = selectedEnemy
    ? Math.round(calculateCaptureProbability(selectedEnemy) * 100)
    : 0;

  const handleUseSkill = (skillId: string) => {
    if (battle.phase !== 'player_input' || !activeUnit || captureAnim) {
      return;
    }
    const skill = getSkillById(skillId);
    if (battle.ap < skill.apCost) {
      return;
    }

    const targetUid =
      selectedTargetUid ?? enemyUnits.find((e) => e.hp > 0)?.uid;
    const nextState = executePlayerSkill(battle, skillId, targetUid);

    if (nextState.lastEvent?.type === 'break') {
      rpgAudioVfx.playShieldBreak();
      setVfxFlashColor('rgba(245, 158, 11, 0.25)');
    } else if (
      nextState.lastEvent?.type === 'heal' ||
      nextState.lastEvent?.type === 'buff'
    ) {
      rpgAudioVfx.playHealChime();
      setVfxFlashColor('rgba(16, 185, 129, 0.2)');
    } else {
      rpgAudioVfx.playAttackHit(skill.element);
      setVfxFlashColor(
        skill.element === 'volt'
          ? 'rgba(6, 182, 212, 0.22)'
          : skill.element === 'thermal'
            ? 'rgba(245, 158, 11, 0.22)'
            : 'rgba(226, 232, 240, 0.16)',
      );
    }

    window.setTimeout(() => setVfxFlashColor(null), 220);
    setBattle(nextState);
  };

  const handleThrowCaptureCore = () => {
    if (
      battle.phase !== 'player_input' ||
      !battle.isWildEncounter ||
      captureCoresLeft <= 0 ||
      captureAnim
    ) {
      return;
    }

    rpgAudioVfx.playUiClick();
    const res = executeThrowCaptureCore(
      battle,
      selectedEnemy?.uid ?? undefined,
    );

    setCaptureAnim({
      phase: 'arc',
      shakes: res.shakes,
      caught: res.caught,
      message: res.message,
      pendingBattle: res.state,
    });

    // Core arc -> Shake pulses -> Spark burst -> Apply result
    window.setTimeout(() => {
      setCaptureAnim((prev) => (prev ? { ...prev, phase: 'shake' } : null));
    }, 340);

    const shakeDuration = 340 + res.shakes * 320;
    window.setTimeout(() => {
      rpgAudioVfx.playCapturePulse(res.caught);
      setVfxFlashColor(
        res.caught ? 'rgba(6, 182, 212, 0.3)' : 'rgba(244, 63, 94, 0.2)',
      );
      setCaptureAnim((prev) => (prev ? { ...prev, phase: 'burst' } : null));
    }, shakeDuration);

    window.setTimeout(() => {
      setVfxFlashColor(null);
      setCaptureAnim(null);
      setBattle(res.state);
    }, shakeDuration + 620);
  };

  const handleUseBattleItem = (itemId: ItemId) => {
    if (battle.phase !== 'player_input' || captureAnim) {
      return;
    }
    if ((battle.inventory[itemId] ?? 0) <= 0) {
      return;
    }
    rpgAudioVfx.playHealChime();
    setVfxFlashColor('rgba(16, 185, 129, 0.22)');
    window.setTimeout(() => setVfxFlashColor(null), 220);
    setBattle(executeUseItem(battle, itemId));
    setCommandMode('skills');
  };

  const toggleMute = () => {
    setMuted(rpgAudioVfx.toggleMute());
  };

  const renderUnitPortrait = (unit: BattleUnit) => {
    if (unit.role === 'hero' && unit.avatar) {
      return <HeroAvatarSvg avatar={unit.avatar} size={92} />;
    }
    if (unit.role === 'ally' && unit.defId === 'kaelen') {
      return <KaelenCompactBadgeSvg size={88} />;
    }
    if (unit.role === 'pet' && unit.petId) {
      return <PetPortraitSvg petId={unit.petId} size={86} />;
    }
    return (
      <EnemyPortraitSvg
        archetype={unit.visualArchetype ?? 'drone'}
        isBroken={unit.isBroken}
        size={unit.isBoss ? 124 : 96}
      />
    );
  };

  const battleItems = ITEM_ORDER.filter((id) => id !== 'capture_core');

  return (
    <motion.section
      key={`battle-${battle.id}`}
      aria-label={`Trận chiến: ${battle.encounterTitle}`}
      animate={shakeTrigger > 0 ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: 0.32 }}
      className="relative mx-auto max-w-6xl space-y-4 overflow-hidden rounded-3xl border border-cyan-400/25 border-t-cyan-300/45 bg-[#0A0D12]/95 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
    >
      {/* Distinct Wild Encounter vs Boss/Story Intro Banner */}
      <AnimatePresence>
        {introBanner && (
          <motion.div
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={STUDY_SPRING}
            className={`pointer-events-none absolute top-16 left-1/2 z-30 -translate-x-1/2 rounded-2xl border px-6 py-2.5 text-center backdrop-blur-2xl shadow-2xl ${
              battle.isWildEncounter
                ? 'border-emerald-400/55 bg-[#081A17]/92'
                : hasBoss
                  ? 'border-rose-400/60 bg-[#1B0C13]/92'
                  : 'border-amber-400/50 bg-[#16120A]/92'
            }`}
          >
            <p className="font-mono text-[10px] font-extrabold tracking-[0.2em] uppercase text-cyan-200">
              {battle.isWildEncounter
                ? 'WILD BIO-MECH ENCOUNTER · DÙNG CAPTURE CORE ĐỂ THU PHỤC'
                : hasBoss
                  ? 'SECTOR BOSS ALERT · PHÁ KHIÊN ĐỂ KÍCH HOẠT BREAK'
                  : 'STORY SKIRMISH · PHỐI HỢP CHIẾN ĐẤU'}
            </p>
            <p className="text-sm font-bold text-slate-50">
              {battle.encounterTitle}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Skill / Capture VFX Flash Overlay */}
      <AnimatePresence>
        {vfxFlashColor && (
          <motion.div
            initial={{ opacity: 0.7 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30"
            style={{ backgroundColor: vfxFlashColor }}
          />
        )}
      </AnimatePresence>

      {/* Capture Core Throw & 3-Shake Animation Overlay */}
      <AnimatePresence>
        {captureAnim && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm"
          >
            <motion.div
              animate={
                captureAnim.phase === 'arc'
                  ? { y: [120, -40, 0], x: [-120, 0, 0], scale: [0.6, 1.2, 1] }
                  : captureAnim.phase === 'shake'
                    ? {
                        rotate: [0, -24, 24, -18, 18, 0],
                        scale: [1, 1.1, 1, 1.1, 1],
                      }
                    : { scale: captureAnim.caught ? [1, 1.35, 1] : [1, 0.85, 0] }
              }
              transition={{
                duration: captureAnim.phase === 'arc' ? 0.34 : 0.85,
              }}
              className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 shadow-[0_0_48px_rgba(6,182,212,0.7)] ${
                captureAnim.phase === 'burst' && captureAnim.caught
                  ? 'border-emerald-300 bg-emerald-400/30'
                  : captureAnim.phase === 'burst' && !captureAnim.caught
                    ? 'border-rose-400 bg-rose-500/30'
                    : 'border-cyan-300 bg-cyan-400/20'
              }`}
            >
              <CircleDot className="h-12 w-12 text-cyan-200" />
            </motion.div>

            <p className="mt-5 rounded-full border border-white/15 bg-[#07090F]/90 px-5 py-2 text-xs font-bold text-cyan-100">
              {captureAnim.phase === 'arc'
                ? 'Đang phóng Capture Core...'
                : captureAnim.phase === 'shake'
                  ? `Cộng hưởng lõi năng lượng (${captureAnim.shakes} nhịp)...`
                  : captureAnim.message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Chamfered Tactical HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${
              battle.isWildEncounter
                ? 'border-emerald-400/40 bg-emerald-400/12 text-emerald-200'
                : 'border-amber-400/35 bg-amber-400/12 text-amber-200'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            {battle.isWildEncounter ? 'WILD' : 'TURN'} {battle.turnNumber}
          </span>
          <h2 className="text-sm font-bold text-slate-50 sm:text-base">
            {battle.encounterTitle}
          </h2>
          {battle.kaelenSynergyActive && (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-400/12 px-2.5 py-0.5 text-[10px] font-semibold text-rose-200">
              <Heart className="h-3 w-3 fill-rose-400 text-rose-300" />
              Bond Lv.{battle.bondLevel} (+
              {Math.round(getKaelenBondCritBonus(battle.bondLevel) * 100)}% Crit · +
              {Math.round(getKaelenBondShieldPercent(battle.bondLevel) * 100)}% Shield ·{' '}
              {battle.kaelenAssistUsed ? 'Assist đã dùng' : 'Assist sẵn sàng'})
            </span>
          )}
        </div>

        {/* Turn Order Queue */}
        <div
          aria-label="Thứ tự lượt đánh"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="mr-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
            Lượt:
          </span>
          {battle.turnQueue.map((uid) => {
            const u = getUnitByUid(battle, uid);
            if (!u || u.hp <= 0) {
              return null;
            }
            const isCurrent = battle.activeUnitUid === uid;
            return (
              <span
                key={uid}
                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                  isCurrent
                    ? 'border-cyan-300 bg-cyan-400/25 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                    : u.side === 'player'
                      ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200'
                      : 'border-rose-400/25 bg-rose-400/10 text-rose-200'
                }`}
              >
                {u.name}
              </span>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div
            data-testid="battle-ap-gauge"
            className="flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-3 py-1.5"
          >
            <Zap className="h-3.5 w-3.5 text-cyan-300" />
            <span className="font-mono text-xs font-bold text-cyan-100">
              AP {battle.ap}/{battle.maxAp}
            </span>
            <div className="ml-1 flex items-center gap-1">
              {Array.from({ length: battle.maxAp }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 w-2 rounded-xs transition ${
                    idx < battle.ap
                      ? 'bg-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.9)]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Bật âm thanh trận đấu' : 'Tắt âm thanh trận đấu'}
            className="rounded-xl glass-button p-2 text-slate-300"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
            )}
          </button>
        </div>
      </div>

      {/* Arena Stage: Player Squad (Left) vs Ruins Enemies (Right) */}
      <div className="grid gap-6 rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#0F1522] via-[#090D14] to-[#07090F] p-5 md:grid-cols-2">
        {/* Player Squad */}
        <div className="space-y-3">
          <p className="text-[11px] font-semibold tracking-widest text-emerald-300 uppercase">
            Đội hình Aether
          </p>
          <div className="space-y-3">
            {playerUnits.map((unit) => {
              const isActive = battle.activeUnitUid === unit.uid;
              const unitFloats = floatingNumbers.filter((f) => f.uid === unit.uid);
              return (
                <div
                  key={unit.uid}
                  className={`relative flex items-center gap-3.5 rounded-2xl border p-3.5 transition ${
                    unit.hp <= 0
                      ? 'border-rose-500/20 bg-black/40 opacity-50'
                      : isActive
                        ? 'border-cyan-400/55 bg-cyan-400/[0.08] shadow-[0_0_24px_rgba(6,182,212,0.16)]'
                        : 'border-white/[0.08] bg-white/[0.025]'
                  }`}
                >
                  <div className="relative shrink-0">
                    {renderUnitPortrait(unit)}
                    <AnimatePresence>
                      {unitFloats.map((flt) => (
                        <motion.span
                          key={flt.id}
                          initial={{ opacity: 1, y: 0, scale: 0.9 }}
                          animate={{ opacity: 0, y: -30, scale: 1.15 }}
                          exit={{ opacity: 0 }}
                          className={`pointer-events-none absolute -top-2 right-0 font-mono text-sm font-extrabold ${
                            flt.kind === 'heal' || flt.kind === 'buff'
                              ? 'text-emerald-300'
                              : 'text-rose-400'
                          }`}
                        >
                          {flt.kind === 'heal' || flt.kind === 'buff'
                            ? `+${flt.amount}`
                            : `-${flt.amount}`}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-sm font-bold text-slate-100">
                        {unit.name}
                      </span>
                      {isActive && (
                        <span className="rounded-full bg-cyan-400/20 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                          Đang hành động
                        </span>
                      )}
                    </div>
                    <HpBarWithGhost
                      hp={unit.hp}
                      maxHp={unit.maxHp}
                      barrierHp={unit.barrierHp}
                      side="player"
                    />
                    {unit.statusEffects.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {unit.statusEffects.map((eff, idx) => (
                          <span
                            key={idx}
                            className="rounded border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200 uppercase"
                          >
                            {eff.type} ({eff.duration})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Enemies */}
        <div className="space-y-3">
          <p className="text-[11px] font-semibold tracking-widest text-amber-300 uppercase">
            Mục tiêu tàn tích (Nhấn để chọn)
          </p>
          <div className="space-y-3">
            {enemyUnits.map((enemy) => {
              const isSelected = selectedTargetUid === enemy.uid;
              const isActive = battle.activeUnitUid === enemy.uid;
              const enemyFloats = floatingNumbers.filter(
                (f) => f.uid === enemy.uid,
              );
              const catchPct = Math.round(calculateCaptureProbability(enemy) * 100);
              return (
                <button
                  key={enemy.uid}
                  type="button"
                  disabled={enemy.hp <= 0}
                  onClick={() => {
                    rpgAudioVfx.playUiClick();
                    setSelectedTargetUid(enemy.uid);
                  }}
                  aria-pressed={isSelected}
                  className={`relative flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition ${
                    enemy.hp <= 0
                      ? 'border-white/5 bg-black/40 opacity-40'
                      : isSelected
                        ? 'border-amber-400/65 bg-amber-400/[0.08] shadow-[0_0_24px_rgba(245,158,11,0.18)]'
                        : isActive
                          ? 'border-rose-400/50 bg-rose-500/[0.08]'
                          : 'border-white/[0.08] bg-white/[0.025] hover:border-white/[0.2]'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-100">
                          {enemy.name}
                        </span>
                        {enemy.isBroken ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-amber-400/25 px-2 py-0.5 font-mono text-[10px] font-extrabold text-amber-200">
                            <AlertOctagon className="h-3 w-3" />
                            BROKEN 1.75x
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                            <ShieldAlert className="h-3 w-3" />
                            Khiên {enemy.shield}/{enemy.maxShield}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {battle.isWildEncounter && (
                          <span className="rounded border border-cyan-400/40 bg-cyan-400/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                            Thu phục {catchPct}%
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400">Yếu:</span>
                        {enemy.weaknesses.map((w) => (
                          <span
                            key={w}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              ELEMENT_META[w].badgeClass
                            }`}
                          >
                            {ELEMENT_META[w].label}
                          </span>
                        ))}
                      </div>
                    </div>

                    <HpBarWithGhost
                      hp={enemy.hp}
                      maxHp={enemy.maxHp}
                      barrierHp={enemy.barrierHp}
                      side="enemy"
                    />

                    {enemy.statusEffects.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {enemy.statusEffects.map((eff, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded border border-amber-400/35 bg-amber-400/12 px-1.5 py-0.5 font-mono text-[10px] text-amber-200 uppercase"
                          >
                            <Flame className="h-2.5 w-2.5" />
                            {eff.type} ({eff.duration})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative shrink-0">
                    {renderUnitPortrait(enemy)}
                    <AnimatePresence>
                      {enemyFloats.map((flt) => (
                        <motion.span
                          key={flt.id}
                          initial={{ opacity: 1, y: 0, scale: 0.9 }}
                          animate={{ opacity: 0, y: -34, scale: 1.25 }}
                          exit={{ opacity: 0 }}
                          className={`pointer-events-none absolute -top-2 left-2 font-mono text-base font-black ${
                            flt.kind === 'break'
                              ? 'text-amber-300'
                              : flt.kind === 'crit'
                                ? 'text-cyan-200'
                                : 'text-white'
                          }`}
                        >
                          -{flt.amount}
                          {flt.kind === 'break' ? ' BREAK!' : ''}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom 4-Action Command Bar + Telemetry Log */}
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#07090F]/80 p-4">
          {/* Sleek 4-Button Tactical Bar */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                rpgAudioVfx.playUiClick();
                setCommandMode('skills');
              }}
              aria-pressed={commandMode === 'skills'}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                commandMode === 'skills'
                  ? 'border-cyan-400/60 bg-cyan-400/20 text-cyan-100'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              Kỹ Năng
            </button>

            <button
              type="button"
              disabled={
                battle.phase !== 'player_input' ||
                !battle.isWildEncounter ||
                captureCoresLeft <= 0 ||
                Boolean(captureAnim)
              }
              onClick={handleThrowCaptureCore}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-400/15 px-3 py-2 text-xs font-bold text-emerald-100 transition hover:bg-emerald-400/25 disabled:cursor-not-allowed disabled:opacity-40"
              title={
                battle.isWildEncounter
                  ? `Tỷ lệ thu phục mục tiêu hiện tại: ~${estimatedCatchPct}%`
                  : 'Chỉ dùng được trong trận gặp sinh vật hoang dã'
              }
            >
              <CircleDot className="h-3.5 w-3.5" />
              Thu Phục ({captureCoresLeft})
            </button>

            <button
              type="button"
              onClick={() => {
                rpgAudioVfx.playUiClick();
                setCommandMode((prev) => (prev === 'items' ? 'skills' : 'items'));
              }}
              aria-pressed={commandMode === 'items'}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                commandMode === 'items'
                  ? 'border-amber-400/60 bg-amber-400/20 text-amber-100'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              <Backpack className="h-3.5 w-3.5" />
              Túi Đồ
            </button>

            <button
              type="button"
              disabled={!battle.canFlee || Boolean(captureAnim)}
              onClick={() => {
                rpgAudioVfx.playUiClick();
                onRetreat(battle);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Footprints className="h-3.5 w-3.5" />
              Rút Lui
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.06] pt-2">
            <span className="text-xs font-semibold text-slate-200">
              {battle.phase === 'player_input' && activeUnit
                ? `Lệnh của ${activeUnit.name}`
                : battle.phase === 'enemy_turn'
                  ? 'Địch đang hành động...'
                  : 'Trận chiến kết thúc'}
            </span>
            <span className="text-[11px] text-slate-400">
              {battle.isWildEncounter
                ? `Cơ hội Thu Phục: ${estimatedCatchPct}% (HP < 35% hoặc BROKEN sẽ tăng mạnh)`
                : 'Đòn 0 AP giúp hồi +1 AP'}
            </span>
          </div>

          {battle.phase === 'player_input' && activeUnit ? (
            commandMode === 'skills' ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {activeUnit.skillIds.map((skillId) => {
                  const skill = getSkillById(skillId);
                  const canAfford = battle.ap >= skill.apCost;
                  const elem = ELEMENT_META[skill.element];
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleUseSkill(skill.id)}
                      className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                        canAfford
                          ? 'border-white/[0.12] bg-white/[0.04] hover:border-cyan-400/55 hover:bg-cyan-400/[0.08]'
                          : 'cursor-not-allowed border-white/[0.05] bg-white/[0.015] opacity-40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-100">
                          {skill.name}
                        </span>
                        <div className="flex items-center gap-1">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${elem.badgeClass}`}
                          >
                            {elem.label}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              skill.apCost === 0
                                ? 'bg-emerald-400/20 text-emerald-200'
                                : 'bg-cyan-400/20 text-cyan-200'
                            }`}
                          >
                            {skill.apCost === 0
                              ? `+${skill.apGain} AP`
                              : `-${skill.apCost} AP`}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                        {skill.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-3">
                {battleItems.map((itemId) => {
                  const item = getItemDef(itemId)!;
                  const count = battle.inventory[itemId] ?? 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={count <= 0}
                      onClick={() => handleUseBattleItem(item.id)}
                      className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                        count > 0
                          ? 'border-amber-400/35 bg-amber-400/[0.06] hover:border-amber-300/60 hover:bg-amber-400/[0.12]'
                          : 'cursor-not-allowed border-white/[0.05] bg-white/[0.02] opacity-40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-100">
                          {item.name}
                        </span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                          x{count}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-white/[0.08] text-xs text-slate-400">
              {battle.phase === 'enemy_turn'
                ? 'Đang xử lý lượt phản công của đơn vị tàn tích...'
                : 'Chọn tiếp tục ở bảng kết quả.'}
            </div>
          )}
        </div>

        {/* Combat Telemetry Log */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#07090F]/80 p-4">
          <p className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Nhật ký chiến thuật
          </p>
          <ul className="max-h-40 space-y-1.5 overflow-auto pr-1 text-[11px]">
            {battle.logs
              .slice()
              .reverse()
              .map((entry) => (
                <li
                  key={entry.id}
                  className={
                    entry.tone === 'break'
                      ? 'font-semibold text-amber-300'
                      : entry.tone === 'capture'
                        ? 'font-semibold text-cyan-300'
                        : entry.tone === 'bond'
                          ? 'font-semibold text-rose-300'
                          : entry.tone === 'heal'
                            ? 'text-emerald-300'
                            : entry.tone === 'enemy'
                              ? 'text-rose-300'
                              : 'text-slate-300'
                  }
                >
                  <span className="mr-1.5 font-mono text-[10px] text-slate-500">
                    [T{entry.turn}]
                  </span>
                  {entry.text}
                </li>
              ))}
          </ul>
        </div>
      </div>

      {/* Victory / Defeat Result Modal */}
      {(battle.phase === 'victory' || battle.phase === 'defeat') && !captureAnim && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.94, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            transition={STUDY_SPRING}
            className="w-full max-w-md rounded-3xl border border-cyan-400/35 bg-[#0A0D12] p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.8)]"
          >
            {battle.phase === 'victory' ? (
              <>
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                  <Trophy className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-50">
                  {battle.capturedPet
                    ? 'Thu phục Bio-Mech thành công!'
                    : 'Chiến thắng hoàn hảo!'}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {battle.capturedPet
                    ? `${getCreatureSpeciesDef(battle.capturedPet.speciesId).codename} đã gia nhập tổ đội trong Menu Thực Địa.`
                    : 'Khu vực đã được dọn sạch. Dữ liệu chiến đấu đồng bộ.'}
                </p>

                {battle.capturedPet && (
                  <div className="mt-3 flex items-center justify-center gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-400/10 p-3">
                    <PetPortraitSvg petId={battle.capturedPet.speciesId} size={56} />
                    <div className="text-left">
                      <p className="text-xs font-bold text-cyan-100">
                        {battle.capturedPet.nickname}
                      </p>
                      <p className="text-[11px] text-emerald-300">
                        {getCreatureSpeciesDef(battle.capturedPet.speciesId).role}
                      </p>
                    </div>
                  </div>
                )}

                <div className="my-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-cyan-400/25 bg-cyan-400/10 p-3">
                    <p className="text-[11px] text-cyan-200">EXP nhận được</p>
                    <p className="mt-0.5 font-mono text-lg font-bold text-slate-50">
                      +{battle.rewards.exp}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3">
                    <p className="text-[11px] text-amber-200">Scrap thu hồi</p>
                    <p className="mt-0.5 font-mono text-lg font-bold text-slate-50">
                      +{battle.rewards.scrap}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    rpgAudioVfx.playUiClick();
                    onVictory(battle);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-3 text-sm font-bold text-slate-950"
                >
                  <Sparkles className="h-4 w-4" />
                  Nhận thưởng &amp; Tiếp tục
                </button>
              </>
            ) : (
              <>
                <h3 className="text-xl font-bold text-rose-300">
                  Đội hình bị áp đảo
                </h3>
                <p className="mt-1.5 text-xs text-slate-400">
                  Tập trung đánh vào điểm yếu nguyên tố để phá khiên và tận dụng sát thương 1.75x!
                </p>
                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => onRetreat(battle)}
                    className="flex-1 rounded-2xl glass-button py-2.5 text-xs font-semibold text-slate-200"
                  >
                    Quay lại
                  </button>
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-amber-400 py-2.5 text-xs font-bold text-slate-950"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Thử lại
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </motion.section>
  );
}
