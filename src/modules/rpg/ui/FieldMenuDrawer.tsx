import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Backpack,
  Check,
  Hammer,
  Heart,
  Home,
  RotateCcw,
  Save,
  Settings,
  Shield,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ORIGINS } from '../data/customization';
import { ITEM_ORDER, getItemDef } from '../data/items';
import { getCreatureSpeciesDef } from '../data/pets';
import type { ItemId, PetId, SaveData } from '../data/types';
import { rpgAudioVfx } from '../engine/audioVfx';
import {
  getKaelenBondCritBonus,
  getKaelenBondShieldPercent,
} from '../engine/battleEngine';
import {
  getArmoryUpgradeCost,
  saveRpgData,
} from '../engine/saveStore';
import { STUDY_SPRING } from '../../study/components/studyTheme';
import { AnimePortrait } from './AnimePortrait';
import { HeroAvatarSvg, PetPortraitSvg } from './SquadAvatar';

export type FieldMenuTab = 'party' | 'inventory' | 'system';

interface FieldMenuDrawerProps {
  open: boolean;
  initialTab: FieldMenuTab;
  save: SaveData;
  onClose: () => void;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onUpgradeArmory?: (slot: 'weapon' | 'armor' | 'core') => void;
  onReturnToTitle?: () => void;
  onResetCharacter: () => void;
}

export function FieldMenuDrawer({
  open,
  initialTab,
  save,
  onClose,
  onUpdateSave,
  onUpgradeArmory,
  onReturnToTitle,
  onResetCharacter,
}: FieldMenuDrawerProps) {
  const [activeTab, setActiveTab] = useState<FieldMenuTab>(initialTab);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => rpgAudioVfx.isMuted());

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setStatusMessage(null);
      setMuted(rpgAudioVfx.isMuted());
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!statusMessage) {
      return;
    }
    const t = window.setTimeout(() => setStatusMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [statusMessage]);

  const origin = ORIGINS[save.avatar.originId] ?? ORIGINS.ex_vanguard;
  const bondPct = Math.min(100, Math.round((save.bondLevel / 10) * 100));

  const handleSelectFollowerPet = (index: number) => {
    const picked = save.capturedPets[index];
    if (!picked) {
      return;
    }
    rpgAudioVfx.playUiClick();
    onUpdateSave((prev) => {
      const nextPetId: PetId =
        picked.speciesId === 'volt_fox' ||
        picked.speciesId === 'moss_tort' ||
        picked.speciesId === 'ember_hound'
          ? picked.speciesId
          : prev.petId;
      return {
        ...prev,
        activePetIndex: index,
        petId: nextPetId,
      };
    });
    setStatusMessage(
      `Đã chọn ${picked.nickname} làm đồng đội Bio-Mech đi theo trên bản đồ!`,
    );
  };

  const handleUseFieldItem = (itemId: ItemId) => {
    const count = save.inventory[itemId] ?? 0;
    if (count <= 0) {
      return;
    }
    if (itemId === 'med_patch') {
      const injuredIdx = save.capturedPets.findIndex((p) => p.hp < p.maxHp);
      if (injuredIdx === -1) {
        setStatusMessage('Tất cả Bio-Mech Pet đang đầy HP rồi!');
        return;
      }
      rpgAudioVfx.playHealChime();
      onUpdateSave((prev) => {
        const nextPets = prev.capturedPets.map((p, idx) =>
          idx === injuredIdx
            ? { ...p, hp: Math.min(p.maxHp, p.hp + 70) }
            : p,
        );
        return {
          ...prev,
          capturedPets: nextPets,
          inventory: {
            ...prev.inventory,
            med_patch: Math.max(0, (prev.inventory.med_patch ?? 1) - 1),
          },
        };
      });
      setStatusMessage(
        `Đã dùng Med-Patch hồi +70 HP cho ${save.capturedPets[injuredIdx].nickname}!`,
      );
      return;
    }

    if (itemId === 'ration_pack') {
      rpgAudioVfx.playHealChime();
      onUpdateSave((prev) => ({
        ...prev,
        capturedPets: prev.capturedPets.map((p) => ({ ...p, hp: p.maxHp })),
        inventory: {
          ...prev.inventory,
          ration_pack: Math.max(0, (prev.inventory.ration_pack ?? 1) - 1),
        },
      }));
      setStatusMessage('Đã dùng Khẩu phần Ấm hồi đầy sinh lực toàn đội!');
    }
  };

  const handleManualSave = () => {
    rpgAudioVfx.playHealChime();
    const ok = saveRpgData(save);
    setStatusMessage(
      ok
        ? 'Đã lưu tiến trình vào bộ nhớ cục bộ trình duyệt!'
        : 'Không thể lưu lúc này.',
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-40 flex justify-end bg-black/65 backdrop-blur-sm"
        >
          <motion.aside
            role="dialog"
            aria-label="Menu Thực Địa"
            initial={{ x: 380 }}
            animate={{ x: 0 }}
            exit={{ x: 380 }}
            transition={STUDY_SPRING}
            className="flex h-full w-full max-w-lg flex-col border-l border-cyan-400/25 bg-[#090D15]/96 p-5 shadow-[-24px_0_64px_rgba(0,0,0,0.8)] backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div>
                <p className="font-mono text-[10px] font-semibold tracking-widest text-cyan-300 uppercase">
                  Ashes &amp; Bond · Field Console
                </p>
                <h3 className="text-base font-bold text-slate-50">
                  Menu Thực Địa
                </h3>
              </div>
              <button
                type="button"
                aria-label="Đóng Menu"
                onClick={() => {
                  rpgAudioVfx.playUiClick();
                  onClose();
                }}
                className="rounded-xl glass-button p-2 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 3 Tabs */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'party', label: 'Tổ Đội & Bond', icon: Users },
                  { id: 'inventory', label: 'Túi Đồ', icon: Backpack },
                  { id: 'system', label: 'Hệ Thống', icon: Settings },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      rpgAudioVfx.playUiClick();
                      setActiveTab(tab.id);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-cyan-400/55 bg-cyan-400/20 text-cyan-100'
                        : 'border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {statusMessage && (
              <div className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-400/12 px-3 py-2 text-xs font-medium text-emerald-200">
                {statusMessage}
              </div>
            )}

            {/* Tab Body */}
            <div className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
              {activeTab === 'party' && (
                <>
                  {/* Player Summary Card */}
                  <div className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                    <HeroAvatarSvg avatar={save.avatar} size={64} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <p className="truncate text-sm font-bold text-slate-50">
                          {save.avatar.name}
                        </p>
                        <span className="rounded bg-cyan-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                          LV.{save.level}
                        </span>
                      </div>
                      <p className="text-[11px] text-cyan-200/80">{origin.name}</p>
                      <p className="mt-1 font-mono text-[10px] text-amber-200">
                        Scrap: {save.scrap} · Thắng trận: {save.victories}
                      </p>
                    </div>
                  </div>

                  {/* Kaelen Bond Card */}
                  <div
                    className={`rounded-2xl border p-3.5 ${
                      save.storyFlags.kael_joined
                        ? 'border-rose-400/35 bg-rose-400/[0.06]'
                        : 'border-white/[0.08] bg-white/[0.02] opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#07090F] p-1">
                        <AnimePortrait
                          character="kaelen"
                          emotion={save.bondLevel >= 2 ? 'soft_smile' : 'neutral'}
                          size={58}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold text-slate-50">
                            Kaelen &ldquo;Kael&rdquo; Vance
                          </p>
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-200">
                            <Heart className="h-3 w-3 fill-rose-400 text-rose-300" />
                            Bond Lv.{save.bondLevel}
                          </span>
                        </div>
                        {save.storyFlags.kael_joined ? (
                          <>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300"
                                style={{ width: `${bondPct}%` }}
                              />
                            </div>
                            <p className="mt-1.5 text-[11px] text-rose-200/90">
                              Perks: +
                              {Math.round(
                                getKaelenBondCritBonus(save.bondLevel) * 100,
                              )}
                              % Crit · +
                              {Math.round(
                                getKaelenBondShieldPercent(save.bondLevel) * 100,
                              )}
                              % Shield · Assist Shot khi Break
                            </p>
                          </>
                        ) : (
                          <p className="mt-1 text-[11px] text-slate-400">
                            Chưa gia nhập. Tiến lên Đại Lộ Đổ Nát phía Bắc để giải vây cho Kaelen.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Captured Bio-Mech Pets */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
                      Bio-Mech Đã Thu Phục ({save.capturedPets.length}) — Nhấn để đổi bạn đồng hành
                    </p>
                    <div className="space-y-2">
                      {save.capturedPets.map((pet, idx) => {
                        const isActive = idx === save.activePetIndex;
                        const spec = getCreatureSpeciesDef(pet.speciesId);
                        return (
                          <button
                            key={pet.id}
                            type="button"
                            onClick={() => handleSelectFollowerPet(idx)}
                            className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                              isActive
                                ? 'border-emerald-400/60 bg-emerald-400/12 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                                : 'border-white/[0.08] bg-white/[0.03] hover:border-white/[0.2]'
                            }`}
                          >
                            <PetPortraitSvg petId={pet.speciesId} size={50} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-bold text-slate-100">
                                  {pet.nickname}{' '}
                                  <span className="font-normal text-slate-400">
                                    ({spec.codename})
                                  </span>
                                </span>
                                {isActive && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                                    <Check className="h-3 w-3" />
                                    Đang đi cùng
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                                LV.{pet.level} · HP {pet.hp}/{pet.maxHp} · {spec.role}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'inventory' && (
                <div className="space-y-2.5">
                  {ITEM_ORDER.map((itemId) => {
                    const item = getItemDef(itemId)!;
                    const count = save.inventory[itemId] ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-100">
                              {item.name}
                            </span>
                            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                              x{count}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                            {item.description}
                          </p>
                        </div>

                        {item.fieldUsable && (
                          <button
                            type="button"
                            disabled={count <= 0}
                            onClick={() => handleUseFieldItem(item.id)}
                            className="shrink-0 rounded-xl bg-emerald-400/20 px-3 py-1.5 text-xs font-bold text-emerald-100 transition hover:bg-emerald-400/30 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            Dùng
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'system' && (
                <div className="space-y-4">
                  {/* Armory Quick Forge */}
                  {onUpgradeArmory && (
                    <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                          <Hammer className="h-3.5 w-3.5" />
                          Cường hóa Armory (Scrap: {save.scrap})
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { slot: 'weapon', label: 'Vũ khí', tier: save.upgrades.weaponTier },
                            { slot: 'armor', label: 'Giáp', tier: save.upgrades.armorTier },
                            { slot: 'core', label: 'Lõi Pet', tier: save.upgrades.coreTier },
                          ] as const
                        ).map((up) => {
                          const cost = getArmoryUpgradeCost(up.tier);
                          return (
                            <button
                              key={up.slot}
                              type="button"
                              disabled={save.scrap < cost}
                              onClick={() => {
                                rpgAudioVfx.playHealChime();
                                onUpgradeArmory(up.slot);
                                setStatusMessage(`Đã nâng cấp ${up.label} lên Tier ${up.tier + 1}!`);
                              }}
                              className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-2 text-center text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-400/20 disabled:opacity-40"
                            >
                              <p>{up.label} T{up.tier}</p>
                              <p className="mt-0.5 font-mono text-[10px] text-amber-200">
                                {cost} Scrap
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleManualSave}
                      className="flex w-full items-center justify-between rounded-2xl border border-cyan-400/40 bg-cyan-400/15 px-4 py-3 text-xs font-bold text-cyan-100 transition hover:bg-cyan-400/25"
                    >
                      <span className="flex items-center gap-2">
                        <Save className="h-4 w-4" />
                        Lưu Game Thủ Công
                      </span>
                      <Sparkles className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setMuted(rpgAudioVfx.toggleMute())}
                      className="flex w-full items-center justify-between rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08]"
                    >
                      <span className="flex items-center gap-2">
                        {muted ? (
                          <VolumeX className="h-4 w-4 text-slate-400" />
                        ) : (
                          <Volume2 className="h-4 w-4 text-cyan-300" />
                        )}
                        Âm thanh hiệu ứng (SFX)
                      </span>
                      <span className="font-mono text-[11px] text-cyan-200">
                        {muted ? 'Đang tắt' : 'Đang bật'}
                      </span>
                    </button>

                    {onReturnToTitle && (
                      <button
                        type="button"
                        onClick={() => {
                          rpgAudioVfx.playUiClick();
                          onClose();
                          onReturnToTitle();
                        }}
                        className="flex w-full items-center justify-between rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08]"
                      >
                        <span className="flex items-center gap-2">
                          <Home className="h-4 w-4 text-amber-300" />
                          Về Màn Hình Chính
                        </span>
                        <Shield className="h-3.5 w-3.5 text-slate-500" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        rpgAudioVfx.playUiClick();
                        onClose();
                        onResetCharacter();
                      }}
                      className="flex w-full items-center justify-between rounded-2xl border border-rose-400/30 bg-rose-500/12 px-4 py-3 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
                    >
                      <span className="flex items-center gap-2">
                        <RotateCcw className="h-4 w-4" />
                        Tạo Hành Trình Mới (Xóa Save)
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
