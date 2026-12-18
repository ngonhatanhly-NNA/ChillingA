import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AudioWaveform,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STUDY_SPRING } from '../../modules/study/components/studyTheme';
import {
  AMBIENT_SOUND_LABELS,
  ProceduralAmbientAudio,
  type AmbientSoundMode,
} from './ambientAudioEngine';
import {
  POMODORO_MODE_LABELS,
  formatPomodoroTime,
  getPomodoroProgress,
  type PomodoroDurations,
  type PomodoroMode,
  type PomodoroState,
} from './pomodoroEngine';

interface PomodoroWidgetProps {
  state: PomodoroState;
  onToggleRun: () => void;
  onReset: () => void;
  onSwitchMode: (mode: PomodoroMode) => void;
  onApplyDurations?: (durations: PomodoroDurations) => void;
  defaultExpanded?: boolean;
  floating?: boolean;
}

const MODES: PomodoroMode[] = ['focus', 'shortBreak', 'longBreak'];

const FOCUS_PRESETS: Array<{
  id: string;
  label: string;
  durations: PomodoroDurations;
}> = [
  {
    id: 'classic',
    label: '25 / 5m',
    durations: { focus: 25 * 60, shortBreak: 5 * 60, longBreak: 15 * 60 },
  },
  {
    id: 'deep',
    label: '45 / 10m',
    durations: { focus: 45 * 60, shortBreak: 10 * 60, longBreak: 20 * 60 },
  },
  {
    id: 'flow',
    label: '50 / 15m',
    durations: { focus: 50 * 60, shortBreak: 15 * 60, longBreak: 25 * 60 },
  },
];

const SOUND_MODES: Array<{
  mode: AmbientSoundMode;
  icon: typeof VolumeX;
}> = [
  { mode: 'off', icon: VolumeX },
  { mode: 'rain', icon: CloudRain },
  { mode: 'brown', icon: AudioWaveform },
];

export function PomodoroWidget({
  state,
  onToggleRun,
  onReset,
  onSwitchMode,
  onApplyDurations,
  defaultExpanded = false,
  floating = true,
}: PomodoroWidgetProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [soundMode, setSoundMode] = useState<AmbientSoundMode>('off');
  const [soundVolume, setSoundVolume] = useState(0.35);
  const audioRef = useRef<ProceduralAmbientAudio | null>(null);
  const gradientId = useId();

  useEffect(() => {
    const engine = new ProceduralAmbientAudio();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  const handleSelectSound = (mode: AmbientSoundMode) => {
    setSoundMode(mode);
    audioRef.current?.setMode(mode);
  };

  const handleVolumeChange = (nextVolume: number) => {
    setSoundVolume(nextVolume);
    audioRef.current?.setVolume(nextVolume);
  };

  const progress = getPomodoroProgress(state);
  const formattedTime = formatPomodoroTime(state.remainingSeconds);
  const isFocus = state.mode === 'focus';
  const isShortBreak = state.mode === 'shortBreak';

  // Ring geometry for mini capsule & expanded centerpiece
  const miniRadius = 13;
  const miniCircumference = 2 * Math.PI * miniRadius;
  const miniDashOffset = miniCircumference * (1 - progress);

  const largeRadius = 56;
  const largeCircumference = 2 * Math.PI * largeRadius;
  const largeDashOffset = largeCircumference * (1 - progress);

  const glowTheme = isFocus
    ? {
        capsuleShadow: state.isRunning
          ? 'border-cyan-400/35 shadow-[0_14px_44px_rgba(6,182,212,0.28),0_0_32px_rgba(79,70,229,0.24)]'
          : 'border-cyan-400/20 shadow-[0_10px_34px_rgba(6,182,212,0.14)]',
        ringStart: '#06B6D4',
        ringEnd: '#6366F1',
        dotClass: state.isRunning
          ? 'bg-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.95)] animate-pulse'
          : 'bg-cyan-400/75',
        pillTint: 'text-cyan-200',
        primaryBtn:
          'bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_8px_24px_rgba(6,182,212,0.28)] hover:brightness-110',
      }
    : isShortBreak
      ? {
          capsuleShadow: state.isRunning
            ? 'border-emerald-400/40 shadow-[0_14px_44px_rgba(16,185,129,0.28)]'
            : 'border-emerald-400/25 shadow-[0_10px_34px_rgba(16,185,129,0.15)]',
          ringStart: '#10B981',
          ringEnd: '#2DD4BF',
          dotClass: state.isRunning
            ? 'bg-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.95)] animate-pulse'
            : 'bg-emerald-400/75',
          pillTint: 'text-emerald-200',
          primaryBtn:
            'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.28)] hover:brightness-110',
        }
      : {
          capsuleShadow: state.isRunning
            ? 'border-amber-400/40 shadow-[0_14px_44px_rgba(245,158,11,0.26)]'
            : 'border-amber-400/25 shadow-[0_10px_34px_rgba(245,158,11,0.15)]',
          ringStart: '#F59E0B',
          ringEnd: '#34D399',
          dotClass: state.isRunning
            ? 'bg-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.95)] animate-pulse'
            : 'bg-amber-400/75',
          pillTint: 'text-amber-200',
          primaryBtn:
            'bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 shadow-[0_8px_24px_rgba(245,158,11,0.26)] hover:brightness-110',
        };

  return (
    <section
      aria-label="Pomodoro Focus Capsule"
      className={
        floating
          ? 'fixed right-4 bottom-4 z-40 flex flex-col items-end sm:right-6 sm:bottom-6'
          : 'flex flex-col items-end'
      }
    >
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            key="pomodoro-popover"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96, transition: { duration: 0.14 } }}
            transition={STUDY_SPRING}
            className={`mb-3 w-[336px] max-w-[calc(100vw-2rem)] rounded-3xl glass-panel p-5 transition-shadow duration-300 ${glowTheme.capsuleShadow}`}
          >
            {/* Header */}
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${glowTheme.dotClass}`} />
                <span className="text-xs font-semibold tracking-wide text-slate-100">
                  Focus Capsule
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                  Phiên {state.completedFocusSessions}
                </span>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  aria-label="Thu gọn Focus Capsule"
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-white/[0.08] bg-[#07090F]/70 p-1">
              {MODES.map((mode) => {
                const active = state.mode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSwitchMode(mode)}
                    className={`relative rounded-xl px-2 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? 'text-slate-50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="focus-capsule-mode-bg"
                        transition={STUDY_SPRING}
                        className="absolute inset-0 rounded-xl border border-white/[0.14] bg-white/[0.1] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">
                      {POMODORO_MODE_LABELS[mode]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Circular SVG Progress Ring */}
            <div className="relative mx-auto mb-4 flex h-36 w-36 items-center justify-center">
              <svg
                viewBox="0 0 132 132"
                className="h-full w-full -rotate-90 drop-shadow-[0_0_16px_rgba(6,182,212,0.18)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id={`${gradientId}-ring`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={glowTheme.ringStart} />
                    <stop offset="100%" stopColor={glowTheme.ringEnd} />
                  </linearGradient>
                </defs>
                <circle
                  cx="66"
                  cy="66"
                  r={largeRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="6"
                />
                <motion.circle
                  cx="66"
                  cy="66"
                  r={largeRadius}
                  fill="none"
                  stroke={`url(#${gradientId}-ring)`}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={largeCircumference}
                  animate={{ strokeDashoffset: largeDashOffset }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-3xl font-bold tracking-tight text-slate-50">
                  {formattedTime}
                </span>
                <span className={`mt-0.5 text-[11px] font-medium ${glowTheme.pillTint}`}>
                  {POMODORO_MODE_LABELS[state.mode]}
                </span>
              </div>
            </div>

            {/* Focus Rhythm Presets */}
            {onApplyDurations && (
              <div className="mb-4 flex items-center justify-between gap-1.5">
                <span className="text-[11px] text-slate-400">Nhịp:</span>
                <div className="flex items-center gap-1.5">
                  {FOCUS_PRESETS.map((preset) => {
                    const isCurrent =
                      state.durations.focus === preset.durations.focus &&
                      state.durations.shortBreak === preset.durations.shortBreak;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onApplyDurations(preset.durations)}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium transition ${
                          isCurrent
                            ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-100'
                            : 'border-white/[0.08] bg-white/[0.03] text-slate-400 hover:border-white/[0.16] hover:text-slate-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Primary Timer Controls */}
            <div className="mb-4 flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleRun}
                className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${glowTheme.primaryBtn}`}
              >
                {state.isRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Tạm dừng
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Bắt đầu
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onReset}
                aria-label="Đặt lại Pomodoro"
                title="Đặt lại"
                className="flex h-10 w-10 items-center justify-center rounded-2xl glass-button text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Procedural Web Audio Soundscape */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#07090F]/55 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <Sparkles className="h-3 w-3 text-cyan-300" />
                  Ambient Soundscape
                </span>
                {soundMode !== 'off' && (
                  <span className="font-mono text-[10px] text-cyan-200">
                    {Math.round(soundVolume * 100)}%
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {SOUND_MODES.map(({ mode, icon: Icon }) => {
                  const active = soundMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectSound(mode)}
                      className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition ${
                        active
                          ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-100 shadow-[0_0_14px_rgba(6,182,212,0.18)]'
                          : 'border-white/[0.07] bg-white/[0.03] text-slate-400 hover:border-white/[0.15] hover:text-slate-200'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{AMBIENT_SOUND_LABELS[mode]}</span>
                    </button>
                  );
                })}
              </div>

              {soundMode !== 'off' && (
                <div className="mt-2.5 flex items-center gap-2">
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={soundVolume}
                    aria-label="Âm lượng nền"
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-cyan-400"
                  />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Floating Pill Mode */}
      <div
        className={`flex items-center gap-2.5 rounded-full glass-panel px-3 py-2 transition-all duration-300 ${glowTheme.capsuleShadow}`}
      >
        {/* Mini Circular SVG Ring */}
        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 34 34"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="17"
              cy="17"
              r={miniRadius}
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="2.5"
            />
            <circle
              cx="17"
              cy="17"
              r={miniRadius}
              fill="none"
              stroke={glowTheme.ringStart}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={miniCircumference}
              strokeDashoffset={miniDashOffset}
              className="transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <span className={`absolute h-2 w-2 rounded-full ${glowTheme.dotClass}`} />
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-label={
            isExpanded
              ? 'Thu gọn bảng điều khiển Pomodoro'
              : 'Mở bảng điều khiển Pomodoro'
          }
          className="flex items-center gap-2 pr-1 text-left transition hover:opacity-90"
        >
          <div className="leading-tight">
            <div className="text-[10px] font-medium tracking-wide text-slate-400">
              {POMODORO_MODE_LABELS[state.mode]}
              {soundMode !== 'off' ? ` · ${AMBIENT_SOUND_LABELS[soundMode]}` : ''}
            </div>
            <div
              data-testid="pomodoro-time"
              className="font-mono text-sm font-bold tracking-wider text-slate-50"
            >
              {formattedTime}
            </div>
          </div>
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleRun}
          aria-label={state.isRunning ? 'Tạm dừng nhanh' : 'Bắt đầu nhanh'}
          title={state.isRunning ? 'Tạm dừng' : 'Bắt đầu'}
          className={`flex h-8 w-8 items-center justify-center rounded-full transition ${glowTheme.primaryBtn}`}
        >
          {state.isRunning ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </section>
  );
}
