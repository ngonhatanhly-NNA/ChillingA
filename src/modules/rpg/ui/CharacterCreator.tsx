import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Cpu,
  Dices,
  Play,
  Shield,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import {
  ARMOR_PALETTE_OPTIONS,
  HAIR_STYLE_OPTIONS,
  ORIGINS,
  ORIGIN_LIST,
  SKIN_TONE_OPTIONS,
  VISOR_STYLE_OPTIONS,
  createDefaultAvatar,
} from '../data/customization';
import { PET_LIST } from '../data/pets';
import { ELEMENT_META, getSkillById } from '../data/skills';
import type { CustomAvatar, PetId } from '../data/types';
import { STUDY_SPRING } from '../../study/components/studyTheme';
import { HeroAvatarSvg, PetPortraitSvg } from './SquadAvatar';

interface CharacterCreatorProps {
  onConfirm: (avatar: CustomAvatar, petId: PetId) => void;
  onBack?: () => void;
}

const STAT_CAP = {
  maxHp: 170,
  atk: 36,
  def: 24,
  spd: 26,
};

export function CharacterCreator({ onConfirm, onBack }: CharacterCreatorProps) {
  const [avatar, setAvatar] = useState<CustomAvatar>(() => createDefaultAvatar());
  const [petId, setPetId] = useState<PetId>('volt_fox');

  const activeOrigin = ORIGINS[avatar.originId];
  const activePet = PET_LIST.find((p) => p.id === petId) ?? PET_LIST[0];

  const handleRandomize = () => {
    const names = ['Kaelen', 'Lyra-09', 'Vex', 'Sora', 'Nyx', 'Orion'];
    const pick = <T,>(arr: readonly T[]): T =>
      arr[Math.floor(Math.random() * arr.length)];

    setAvatar({
      name: pick(names),
      originId: pick(ORIGIN_LIST).id,
      hairStyle: pick(HAIR_STYLE_OPTIONS).id,
      visorStyle: pick(VISOR_STYLE_OPTIONS).id,
      armorPalette: pick(ARMOR_PALETTE_OPTIONS).id,
      skinTone: pick(SKIN_TONE_OPTIONS).hex,
    });
    setPetId(pick(PET_LIST).id);
  };

  return (
    <section
      aria-label="Tạo nhân vật Ashes of Aether"
      className="mx-auto max-w-6xl space-y-6"
    >
      <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        {/* Left: Live Hologram Pedestal & Origin Stats */}
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={STUDY_SPRING}
          className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-cyan-400/25 border-t-cyan-300/45 bg-[#0A0D12]/90 p-6 backdrop-blur-2xl shadow-[0_18px_56px_rgba(0,0,0,0.65)]"
        >
          {/* Neon Ruins Ambient Pedestal Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-cyan-500/12 blur-3xl"
          />

          <div className="relative z-10 space-y-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-400/12 px-3 py-1 text-[11px] font-semibold tracking-wider text-cyan-200 uppercase">
                <Cpu className="h-3.5 w-3.5" />
                Cryo-Vault Identity
              </span>
              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex items-center gap-1.5 rounded-xl glass-button px-3 py-1.5 text-xs font-medium text-slate-200"
              >
                <Dices className="h-3.5 w-3.5 text-amber-300" />
                Ngẫu nhiên
              </button>
            </div>

            {/* Live Pedestal */}
            <div className="relative flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0E1420] to-[#07090F] px-4 py-6">
              <div className="flex items-end justify-center gap-2">
                <motion.div
                  key={`${avatar.originId}-${avatar.hairStyle}-${avatar.visorStyle}-${avatar.armorPalette}-${avatar.skinTone}`}
                  initial={{ scale: 0.96, opacity: 0.85 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={STUDY_SPRING}
                >
                  <HeroAvatarSvg avatar={avatar} size={172} />
                </motion.div>
                <motion.div
                  key={petId}
                  initial={{ scale: 0.9, y: 6 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={STUDY_SPRING}
                  className="-ml-6 mb-1"
                >
                  <PetPortraitSvg petId={petId} size={96} />
                </motion.div>
              </div>

              {/* Hologram Pedestal Ring */}
              <div className="mt-1 h-2.5 w-56 rounded-full bg-gradient-to-r from-transparent via-cyan-400/45 to-transparent blur-[1px]" />
              <div className="mt-2 text-center">
                <h3 className="text-lg font-bold tracking-tight text-slate-50">
                  {avatar.name.trim() || 'Kaelen'}
                </h3>
                <p className="text-xs font-medium text-cyan-200/85">
                  {activeOrigin.name} · Đồng hành: {activePet.name}
                </p>
              </div>
            </div>

            {/* Origin Stat Bars */}
            <div className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Chỉ số khởi đầu ({activeOrigin.name})
                </span>
                <span className="text-[11px] text-emerald-300">
                  {activeOrigin.bonusTag}
                </span>
              </div>

              {(
                [
                  { label: 'HP', value: activeOrigin.startingStats.maxHp, cap: STAT_CAP.maxHp, bar: 'bg-emerald-400' },
                  { label: 'ATK', value: activeOrigin.startingStats.atk, cap: STAT_CAP.atk, bar: 'bg-amber-400' },
                  { label: 'DEF', value: activeOrigin.startingStats.def, cap: STAT_CAP.def, bar: 'bg-cyan-400' },
                  { label: 'SPD', value: activeOrigin.startingStats.spd, cap: STAT_CAP.spd, bar: 'bg-indigo-400' },
                ] as const
              ).map((stat) => (
                <div key={stat.label} className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-400">{stat.label}</span>
                    <span className="font-semibold text-slate-100">
                      {stat.value}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${stat.bar}`}
                      style={{
                        width: `${Math.min(100, Math.round((stat.value / stat.cap) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Starting Skills Preview */}
            <div className="space-y-2">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Kỹ năng khởi đầu
              </span>
              <div className="flex flex-wrap gap-1.5">
                {activeOrigin.startingSkillIds.map((skillId) => {
                  const skill = getSkillById(skillId);
                  return (
                    <span
                      key={skill.id}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium ${
                        ELEMENT_META[skill.element].badgeClass
                      }`}
                    >
                      {skill.name}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="mt-5 w-full rounded-xl glass-button py-2 text-xs font-medium text-slate-300"
            >
              Quay lại màn hình chính
            </button>
          )}
        </motion.div>

        {/* Right: Chamfered Console Controls */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={STUDY_SPRING}
          className="space-y-6 rounded-3xl border border-white/[0.1] border-t-white/[0.18] bg-[#0A0D12]/85 p-6 backdrop-blur-2xl shadow-[0_18px_56px_rgba(0,0,0,0.65)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-50 sm:text-2xl">
                Kiến tạo Lữ khách Aether
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Tùy chỉnh ngoại hình, xuất thân và chọn đồng đội Bio-Mech trước khi bước vào Day 01.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
              <UserCheck className="h-3.5 w-3.5" />
              Sẵn sàng đồng bộ
            </span>
          </div>

          {/* Callsign Name */}
          <div>
            <label
              htmlFor="rpg-avatar-name"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-300 uppercase"
            >
              Tên hiệu (Callsign)
            </label>
            <input
              id="rpg-avatar-name"
              type="text"
              maxLength={24}
              value={avatar.name}
              onChange={(e) =>
                setAvatar((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Nhập tên nhân vật..."
              className="glass-input w-full px-4 py-2.5 text-sm font-medium"
            />
          </div>

          {/* Origin Selection */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
              Xuất thân (Origin)
            </span>
            <div className="grid gap-3 md:grid-cols-3">
              {ORIGIN_LIST.map((origin) => {
                const selected = avatar.originId === origin.id;
                return (
                  <button
                    key={origin.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setAvatar((prev) => ({ ...prev, originId: origin.id }))
                    }
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-cyan-400/55 bg-cyan-400/[0.12] shadow-[0_0_24px_rgba(6,182,212,0.18)]'
                        : 'border-white/[0.08] bg-white/[0.03] hover:border-white/[0.18]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-100">
                          {origin.name}
                        </span>
                        {selected && (
                          <Check className="h-4 w-4 text-cyan-300" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-cyan-200/80">
                        {origin.title}
                      </p>
                      <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                        {origin.lore}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hair, Visor, Skin & Armor Palette */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
                Kiểu tóc
              </span>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={avatar.hairStyle === opt.id}
                    onClick={() =>
                      setAvatar((prev) => ({ ...prev, hairStyle: opt.id }))
                    }
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                      avatar.hairStyle === opt.id
                        ? 'border-cyan-400/45 bg-cyan-400/15 text-cyan-100'
                        : 'border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
                Kính &amp; Quang học
              </span>
              <div className="flex flex-wrap gap-1.5">
                {VISOR_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={avatar.visorStyle === opt.id}
                    onClick={() =>
                      setAvatar((prev) => ({ ...prev, visorStyle: opt.id }))
                    }
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                      avatar.visorStyle === opt.id
                        ? 'border-amber-400/45 bg-amber-400/15 text-amber-100'
                        : 'border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
                Tông da
              </span>
              <div className="flex items-center gap-2.5">
                {SKIN_TONE_OPTIONS.map((tone) => (
                  <button
                    key={tone.hex}
                    type="button"
                    title={tone.label}
                    aria-label={`Chọn tông da ${tone.label}`}
                    onClick={() =>
                      setAvatar((prev) => ({ ...prev, skinTone: tone.hex }))
                    }
                    className={`h-7 w-7 rounded-full border transition ${
                      avatar.skinTone === tone.hex
                        ? 'scale-110 border-white ring-2 ring-cyan-400'
                        : 'border-white/25 opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: tone.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
                Sơn Giáp Neon Ruins
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {ARMOR_PALETTE_OPTIONS.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    title={pal.label}
                    aria-label={`Chọn màu giáp ${pal.label}`}
                    onClick={() =>
                      setAvatar((prev) => ({ ...prev, armorPalette: pal.id }))
                    }
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      avatar.armorPalette === pal.id
                        ? 'border-white/60 bg-white/12 text-white'
                        : 'border-white/[0.1] bg-white/[0.03] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: pal.trimHex }}
                    />
                    {pal.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Starter Bio-Mech Pet Selection */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
              Đồng đội Bio-Mech Khởi đầu
            </span>
            <div className="grid gap-3 md:grid-cols-3">
              {PET_LIST.map((pet) => {
                const selected = petId === pet.id;
                const elem = ELEMENT_META[pet.element];
                const RoleIcon =
                  pet.element === 'volt'
                    ? Zap
                    : pet.element === 'bio'
                      ? Shield
                      : Sparkles;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPetId(pet.id)}
                    className={`flex flex-col rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-emerald-400/55 bg-emerald-400/[0.1] shadow-[0_0_24px_rgba(16,185,129,0.18)]'
                        : 'border-white/[0.08] bg-white/[0.03] hover:border-white/[0.18]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PetPortraitSvg petId={pet.id} size={58} />
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${elem.badgeClass}`}
                      >
                        <RoleIcon className="h-3 w-3" />
                        {elem.label}
                      </span>
                    </div>
                    <h4 className="mt-2 text-sm font-bold text-slate-100">
                      {pet.name}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({pet.codename})
                      </span>
                    </h4>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-300">
                      {pet.role}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                      <strong>{pet.passiveName}:</strong> {pet.passiveDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() =>
                onConfirm(
                  { ...avatar, name: avatar.name.trim() || 'Kaelen' },
                  petId,
                )
              }
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 px-6 py-3 text-sm font-bold text-slate-950 shadow-[0_10px_30px_rgba(6,182,212,0.3)] transition hover:brightness-110"
            >
              <Play className="h-4 w-4" />
              Khởi động Hành trình · Day 01
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
