export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

export interface PomodoroDurations {
  focus: number;
  shortBreak: number;
  longBreak: number;
}

export interface PomodoroState {
  mode: PomodoroMode;
  remainingSeconds: number;
  isRunning: boolean;
  completedFocusSessions: number;
  durations: PomodoroDurations;
}

export const DEFAULT_POMODORO_DURATIONS: PomodoroDurations = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

export const POMODORO_MODE_LABELS: Record<PomodoroMode, string> = {
  focus: 'Tập trung',
  shortBreak: 'Nghỉ ngắn',
  longBreak: 'Nghỉ dài',
};

/**
 * Create the initial Pomodoro timer state.
 */
export function createInitialPomodoroState(
  durations: PomodoroDurations = DEFAULT_POMODORO_DURATIONS,
): PomodoroState {
  return {
    mode: 'focus',
    remainingSeconds: durations.focus,
    isRunning: false,
    completedFocusSessions: 0,
    durations: { ...durations },
  };
}

/**
 * Switch the active Pomodoro mode, reset remaining seconds, and pause running timer.
 */
export function switchPomodoroMode(
  state: PomodoroState,
  mode: PomodoroMode,
): PomodoroState {
  return {
    ...state,
    mode,
    remainingSeconds: state.durations[mode],
    isRunning: false,
  };
}

/**
 * Toggle running status of the Pomodoro timer.
 */
export function togglePomodoroRunning(state: PomodoroState): PomodoroState {
  return {
    ...state,
    isRunning: !state.isRunning,
  };
}

/**
 * Reset the current mode's countdown and pause the timer.
 */
export function resetPomodoro(state: PomodoroState): PomodoroState {
  return {
    ...state,
    remainingSeconds: state.durations[state.mode],
    isRunning: false,
  };
}

/**
 * Advance the Pomodoro timer by 1 second when running, transitioning modes automatically at 0.
 */
export function tickPomodoro(state: PomodoroState): {
  state: PomodoroState;
  completedMode: PomodoroMode | null;
} {
  if (!state.isRunning) {
    return { state, completedMode: null };
  }

  if (state.remainingSeconds > 1) {
    return {
      state: {
        ...state,
        remainingSeconds: state.remainingSeconds - 1,
      },
      completedMode: null,
    };
  }

  const finishedMode = state.mode;
  if (finishedMode === 'focus') {
    const nextCompleted = state.completedFocusSessions + 1;
    const nextMode: PomodoroMode =
      nextCompleted % 4 === 0 ? 'longBreak' : 'shortBreak';
    return {
      state: {
        ...state,
        mode: nextMode,
        remainingSeconds: state.durations[nextMode],
        isRunning: false,
        completedFocusSessions: nextCompleted,
      },
      completedMode: finishedMode,
    };
  }

  return {
    state: {
      ...state,
      mode: 'focus',
      remainingSeconds: state.durations.focus,
      isRunning: false,
    },
    completedMode: finishedMode,
  };
}

/**
 * Compute completion progress ratio (0 to 1) for the current mode.
 */
export function getPomodoroProgress(state: PomodoroState): number {
  const total = state.durations[state.mode];
  if (total <= 0) {
    return 0;
  }
  const elapsed = Math.max(0, total - state.remainingSeconds);
  return Math.min(1, elapsed / total);
}

/**
 * Format seconds as MM:SS for display.
 */
export function formatPomodoroTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
