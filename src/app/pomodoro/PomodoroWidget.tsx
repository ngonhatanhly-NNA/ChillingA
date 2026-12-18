import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import {
  POMODORO_MODE_LABELS,
  formatPomodoroTime,
  getPomodoroProgress,
  type PomodoroMode,
  type PomodoroState,
} from './pomodoroEngine';

interface PomodoroWidgetProps {
  state: PomodoroState;
  onToggleRun: () => void;
  onReset: () => void;
  onSwitchMode: (mode: PomodoroMode) => void;
}

const MODES: PomodoroMode[] = ['focus', 'shortBreak', 'longBreak'];

export function PomodoroWidget({
  state,
  onToggleRun,
  onReset,
  onSwitchMode,
}: PomodoroWidgetProps) {
  const progress = Math.round(getPomodoroProgress(state) * 100);
  const formattedTime = formatPomodoroTime(state.remainingSeconds);

  const modeAccent =
    state.mode === 'focus'
      ? 'bg-amber-400'
      : state.mode === 'shortBreak'
        ? 'bg-emerald-400'
        : 'bg-sky-400';

  return (
    <section
      aria-label="Pomodoro Timer"
      className="rounded-2xl border border-white/10 bg-[#171d27]/90 p-3.5 shadow-lg shadow-black/20"
    >
      <div className="mb-2.5 flex items-center justify-between text-xs text-slate-300">
        <span className="inline-flex items-center gap-1.5 font-medium text-amber-200">
          <Timer className="h-3.5 w-3.5 text-amber-400" />
          Pomodoro
        </span>
        <span className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-slate-400">
          Phiên: {state.completedFocusSessions}
        </span>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-[#0e1218] p-1">
        {MODES.map((mode) => {
          const active = state.mode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => onSwitchMode(mode)}
              className={`rounded-lg px-1.5 py-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-white/12 text-slate-100 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {POMODORO_MODE_LABELS[mode]}
            </button>
          );
        })}
      </div>

      <div className="mb-3 text-center">
        <div
          data-testid="pomodoro-time"
          className="font-mono text-3xl font-semibold tracking-wider text-slate-100"
        >
          {formattedTime}
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
          <div
            className={`h-full transition-all duration-300 ${modeAccent}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleRun}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500/90 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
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
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}
