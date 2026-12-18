import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronRight,
  Heart,
  MapPin,
  SkipForward,
  Sparkles,
  Swords,
} from 'lucide-react';
import { PET_LIST } from '../data/pets';
import { ELEMENT_META } from '../data/skills';
import type {
  CustomAvatar,
  PetId,
  PortraitCharacter,
  PortraitEmotion,
  StoryChoice,
  StoryNode,
} from '../data/types';
import { rpgAudioVfx } from '../engine/audioVfx';
import { STUDY_SPRING } from '../../study/components/studyTheme';
import { AnimePortrait } from './AnimePortrait';
import { PetPortraitSvg } from './SquadAvatar';

interface DialogueOverlayProps {
  node: StoryNode;
  avatar: CustomAvatar;
  petId: PetId;
  onSelectPet?: (nextPetId: PetId) => void;
  onCompleteNode: (choice?: StoryChoice) => void;
  onSkipToWorld?: () => void;
}

function getBackdropClasses(backdrop?: StoryNode['backdrop']): string {
  switch (backdrop) {
    case 'greenhouse_campfire':
      return 'from-[#2A1810]/90 via-[#11191D]/95 to-[#07090F]';
    case 'ruined_highway':
      return 'from-[#241B29]/90 via-[#0E1320]/95 to-[#07090F]';
    case 'rain_bus_stop':
      return 'from-[#101C33]/92 via-[#0A0F1A]/95 to-[#07090F]';
    case 'cryo_vault':
    default:
      return 'from-[#0E1522]/92 via-[#0A0D12]/95 to-[#07090F]';
  }
}

function resolveLineCharacter(
  portraitType: StoryNode['lines'][number]['portraitType'],
  explicit?: PortraitCharacter,
): PortraitCharacter {
  if (explicit) {
    return explicit;
  }
  switch (portraitType) {
    case 'hero':
      return 'player';
    case 'npc':
      return 'kaelen';
    case 'pet':
      return 'pet';
    case 'boss':
      return 'enemy';
    case 'system':
    default:
      return 'system';
  }
}

export function DialogueOverlay({
  node,
  avatar,
  petId,
  onSelectPet,
  onCompleteNode,
  onSkipToWorld,
}: DialogueOverlayProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);
  const [bondToast, setBondToast] = useState<number | null>(null);
  const [previewKaelenEmotion, setPreviewKaelenEmotion] =
    useState<PortraitEmotion | null>(null);

  const currentLine = node.lines[lineIndex] ?? node.lines[node.lines.length - 1];
  const fullText = currentLine?.text ?? '';
  const isTyping = visibleChars < fullText.length;
  const isLastLine = lineIndex >= node.lines.length - 1;

  useEffect(() => {
    setLineIndex(0);
    setVisibleChars(0);
    setBondToast(null);
    setPreviewKaelenEmotion(null);
  }, [node.id]);

  useEffect(() => {
    setVisibleChars(0);
  }, [lineIndex, node.id]);

  useEffect(() => {
    if (!fullText || visibleChars >= fullText.length) {
      return;
    }
    const timer = window.setTimeout(() => {
      setVisibleChars((prev) => Math.min(fullText.length, prev + 3));
    }, 14);
    return () => window.clearTimeout(timer);
  }, [visibleChars, fullText]);

  const handleAdvance = useCallback(() => {
    rpgAudioVfx.playUiClick();
    if (isTyping) {
      setVisibleChars(fullText.length);
      return;
    }
    if (!isLastLine) {
      setLineIndex((prev) => prev + 1);
      return;
    }
    if (node.type !== 'choice') {
      onCompleteNode();
    }
  }, [fullText.length, isLastLine, isTyping, node.type, onCompleteNode]);

  // Press Space or Enter to skip typing or advance dialogue smoothly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        if (node.type === 'choice' && isLastLine && !isTyping) {
          return;
        }
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvance, isLastLine, isTyping, node.type]);

  const activeChar = currentLine
    ? resolveLineCharacter(currentLine.portraitType, currentLine.character)
    : 'system';
  const activeSide: 'left' | 'right' =
    currentLine?.side ?? (activeChar === 'player' ? 'left' : 'right');

  // Determine right-stage character & emotion across lines
  const lastRightLine = [...node.lines]
    .slice(0, lineIndex + 1)
    .reverse()
    .find((l) => {
      const ch = resolveLineCharacter(l.portraitType, l.character);
      const sd = l.side ?? (ch === 'player' ? 'left' : 'right');
      return sd === 'right';
    });
  const rightChar: PortraitCharacter = lastRightLine
    ? resolveLineCharacter(lastRightLine.portraitType, lastRightLine.character)
    : 'system';
  const rightEmotion: PortraitEmotion =
    rightChar === 'kaelen' && previewKaelenEmotion
      ? previewKaelenEmotion
      : lastRightLine?.emotion ?? 'neutral';

  const lastLeftLine = [...node.lines]
    .slice(0, lineIndex + 1)
    .reverse()
    .find((l) => {
      const ch = resolveLineCharacter(l.portraitType, l.character);
      const sd = l.side ?? (ch === 'player' ? 'left' : 'right');
      return sd === 'left';
    });
  const leftEmotion: PortraitEmotion = lastLeftLine?.emotion ?? 'neutral';

  const handleSelectChoice = (choice: StoryChoice) => {
    rpgAudioVfx.playUiClick();
    if (choice.bondGain && choice.bondGain > 0) {
      rpgAudioVfx.playHealChime();
      setBondToast(choice.bondGain);
      if (choice.kaelenEmotion) {
        setPreviewKaelenEmotion(choice.kaelenEmotion);
      }
      window.setTimeout(() => {
        onCompleteNode(choice);
      }, 650);
      return;
    }
    onCompleteNode(choice);
  };

  return (
    <motion.section
      key={node.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={STUDY_SPRING}
      aria-label={`Cốt truyện: ${node.title}`}
      className="mx-auto max-w-5xl space-y-4"
    >
      {/* Location & Episode Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/25 bg-[#0A0D12]/85 px-5 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
            DAY {String(node.day).padStart(2, '0')}
          </span>
          <h2 className="text-base font-bold text-slate-50">{node.title}</h2>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-cyan-200/85">
            <MapPin className="h-3.5 w-3.5" />
            {node.location}
          </span>
          {onSkipToWorld && node.id.startsWith('d01_') && (
            <button
              type="button"
              onClick={() => {
                rpgAudioVfx.playUiClick();
                onSkipToWorld();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.12]"
            >
              <SkipForward className="h-3 w-3" />
              Ra Bản đồ
            </button>
          )}
        </div>
      </div>

      {/* Shinkai Visual Novel Stage */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-white/[0.12] border-t-cyan-300/30 bg-gradient-to-b ${getBackdropClasses(node.backdrop)} px-5 pt-6 pb-5 shadow-[0_24px_64px_rgba(0,0,0,0.75)]`}
      >
        {/* Atmospheric Radial Light Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/4 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-1/4 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl"
        />

        {/* Floating +♥ Bond Notification */}
        <AnimatePresence>
          {bondToast && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: -6, scale: 1 }}
              exit={{ opacity: 0, y: -24 }}
              transition={STUDY_SPRING}
              className="pointer-events-none absolute top-5 right-6 z-30 inline-flex items-center gap-2 rounded-full border border-rose-300/60 bg-rose-500/25 px-4 py-1.5 text-xs font-extrabold text-rose-100 backdrop-blur-xl shadow-[0_0_24px_rgba(244,63,94,0.45)]"
            >
              <Heart className="h-4 w-4 fill-rose-400 text-rose-200" />
              +{bondToast} ♥ Bond với Kaelen!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dual Left / Right VN Portrait Stage */}
        <div className="relative z-10 grid min-h-[220px] grid-cols-2 items-end gap-4 px-2 sm:min-h-[250px] sm:px-8">
          {/* Left Portrait Slot (Player) */}
          <motion.div
            animate={{
              scale: activeSide === 'left' ? 1 : 0.94,
              opacity: activeSide === 'left' ? 1 : 0.55,
              filter: activeSide === 'left' ? 'brightness(1)' : 'brightness(0.78)',
            }}
            transition={STUDY_SPRING}
            className="flex justify-start sm:justify-center"
          >
            <AnimePortrait
              character="player"
              emotion={leftEmotion}
              avatar={avatar}
              size={185}
            />
          </motion.div>

          {/* Right Portrait Slot (Kaelen / Pet / ARIA / Boss) */}
          <motion.div
            animate={{
              scale: activeSide === 'right' ? 1 : 0.94,
              opacity: activeSide === 'right' ? 1 : 0.55,
              filter: activeSide === 'right' ? 'brightness(1)' : 'brightness(0.78)',
            }}
            transition={STUDY_SPRING}
            className="flex justify-end sm:justify-center"
          >
            <AnimePortrait
              character={rightChar}
              emotion={rightEmotion}
              petId={petId}
              enemyArchetype={
                node.battleEnemyIds?.includes('sector_sentinel')
                  ? 'sentinel'
                  : 'drone'
              }
              size={185}
            />
          </motion.div>
        </div>

        {/* Pet Selection Strip on pet_select node */}
        {node.type === 'pet_select' && isLastLine && onSelectPet && (
          <div className="relative z-20 mb-4 space-y-2 rounded-2xl border border-white/10 bg-[#07090F]/80 p-3.5 backdrop-blur-xl">
            <p className="text-xs font-semibold tracking-wider text-emerald-300 uppercase">
              Xác nhận hoặc đổi đồng đội Bio-Mech đồng hành:
            </p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {PET_LIST.map((pet) => {
                const selected = pet.id === petId;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      rpgAudioVfx.playUiClick();
                      onSelectPet(pet.id);
                    }}
                    className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-emerald-400/55 bg-emerald-400/12 shadow-[0_0_24px_rgba(16,185,129,0.2)]'
                        : 'border-white/[0.08] bg-white/[0.03] hover:border-white/[0.2]'
                    }`}
                  >
                    <PetPortraitSvg petId={pet.id} size={48} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-100">
                        {pet.name}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] ${
                          ELEMENT_META[pet.element].badgeClass
                        }`}
                      >
                        {ELEMENT_META[pet.element].label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Glass Visual Novel Textbox */}
        <div className="relative z-20 -mt-2 rounded-2xl border border-white/[0.14] border-t-white/[0.24] bg-[#07090F]/88 p-5 backdrop-blur-2xl shadow-[0_14px_40px_rgba(0,0,0,0.7)]">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-lg border px-3 py-0.5 text-xs font-bold ${
                  activeChar === 'kaelen'
                    ? 'border-rose-400/45 bg-rose-400/15 text-rose-100'
                    : activeChar === 'pet'
                      ? 'border-emerald-400/45 bg-emerald-400/15 text-emerald-100'
                      : 'border-cyan-400/35 bg-cyan-400/12 text-cyan-100'
                }`}
              >
                {currentLine?.speaker === 'Bạn'
                  ? avatar.name
                  : currentLine?.speaker}
              </span>
              {currentLine?.speakerTitle && (
                <span className="text-[11px] text-slate-400">
                  {currentLine.speakerTitle}
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              {lineIndex + 1}/{node.lines.length}
            </span>
          </div>

          <p
            onClick={handleAdvance}
            className="min-h-[76px] cursor-pointer text-sm leading-relaxed text-slate-100 sm:text-[15px]"
          >
            {fullText.slice(0, visibleChars)}
            {isTyping && (
              <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-cyan-300 align-middle" />
            )}
          </p>

          {/* Action Footer: Branching Choices or Continue */}
          <div className="mt-4 border-t border-white/[0.08] pt-3.5">
            {node.type === 'choice' && isLastLine && !isTyping && node.choices ? (
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
                  Lựa chọn của bạn:
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {node.choices.map((choice) => (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={Boolean(bondToast)}
                      onClick={() => handleSelectChoice(choice)}
                      className="group rounded-2xl border border-cyan-400/30 bg-cyan-400/[0.08] p-3.5 text-left transition hover:border-cyan-300/60 hover:bg-cyan-400/[0.15] disabled:opacity-60"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-cyan-100">
                        <span>{choice.label}</span>
                        <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </div>
                      {choice.hint && (
                        <p className="mt-1 text-[11px] text-slate-400">
                          {choice.hint}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500">
                  {isTyping
                    ? 'Nhấn Space hoặc click để hiện toàn bộ lời thoại'
                    : node.type === 'battle' && isLastLine
                      ? 'Chuẩn bị bước vào trận chiến phối hợp'
                      : 'Space / Enter để tiếp tục'}
                </span>
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-[0_8px_24px_rgba(6,182,212,0.28)] transition hover:brightness-110"
                >
                  {isTyping ? (
                    'Hiện nhanh'
                  ) : !isLastLine ? (
                    <>
                      Tiếp tục
                      <ChevronRight className="h-4 w-4" />
                    </>
                  ) : node.type === 'battle' ? (
                    <>
                      <Swords className="h-4 w-4" />
                      Vào chiến đấu
                    </>
                  ) : node.type === 'unlock' ? (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Mở khóa Haven Spire
                    </>
                  ) : (
                    <>
                      Tiếp theo
                      <ChevronRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
