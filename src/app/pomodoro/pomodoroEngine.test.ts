import { describe, expect, it } from 'vitest';
import {
  DEFAULT_POMODORO_DURATIONS,
  createInitialPomodoroState,
  formatPomodoroTime,
  getPomodoroProgress,
  resetPomodoro,
  switchPomodoroMode,
  tickPomodoro,
  togglePomodoroRunning,
} from './pomodoroEngine';

describe('pomodoroEngine', () => {
  it('initializes in focus mode with default 25-minute countdown paused', () => {
    const state = createInitialPomodoroState();

    expect(state.mode).toBe('focus');
    expect(state.remainingSeconds).toBe(DEFAULT_POMODORO_DURATIONS.focus);
    expect(state.isRunning).toBe(false);
    expect(state.completedFocusSessions).toBe(0);
    expect(formatPomodoroTime(state.remainingSeconds)).toBe('25:00');
  });

  it('does not decrement when paused', () => {
    const initial = createInitialPomodoroState();
    const { state, completedMode } = tickPomodoro(initial);

    expect(state.remainingSeconds).toBe(initial.remainingSeconds);
    expect(completedMode).toBeNull();
  });

  it('decrements by 1 second when running and computes progress', () => {
    const durations = { focus: 10, shortBreak: 5, longBreak: 15 };
    const running = togglePomodoroRunning(createInitialPomodoroState(durations));

    const { state, completedMode } = tickPomodoro(running);

    expect(state.remainingSeconds).toBe(9);
    expect(completedMode).toBeNull();
    expect(getPomodoroProgress(state)).toBeCloseTo(0.1);
  });

  it('transitions from focus to shortBreak and increments completed sessions', () => {
    const durations = { focus: 2, shortBreak: 3, longBreak: 6 };
    let state = togglePomodoroRunning(createInitialPomodoroState(durations));

    state = tickPomodoro(state).state; // 2 -> 1
    const finished = tickPomodoro(state); // 1 -> 0 -> shortBreak

    expect(finished.completedMode).toBe('focus');
    expect(finished.state.mode).toBe('shortBreak');
    expect(finished.state.remainingSeconds).toBe(3);
    expect(finished.state.isRunning).toBe(false);
    expect(finished.state.completedFocusSessions).toBe(1);
  });

  it('transitions to longBreak on every 4th completed focus session', () => {
    const durations = { focus: 1, shortBreak: 2, longBreak: 5 };
    let state = {
      ...createInitialPomodoroState(durations),
      completedFocusSessions: 3,
      isRunning: true,
    };

    const finished = tickPomodoro(state);

    expect(finished.completedMode).toBe('focus');
    expect(finished.state.completedFocusSessions).toBe(4);
    expect(finished.state.mode).toBe('longBreak');
    expect(finished.state.remainingSeconds).toBe(5);
  });

  it('returns to focus mode after a break finishes', () => {
    const durations = { focus: 4, shortBreak: 1, longBreak: 5 };
    const breakState = togglePomodoroRunning(
      switchPomodoroMode(createInitialPomodoroState(durations), 'shortBreak'),
    );

    const finished = tickPomodoro(breakState);

    expect(finished.completedMode).toBe('shortBreak');
    expect(finished.state.mode).toBe('focus');
    expect(finished.state.remainingSeconds).toBe(4);
    expect(finished.state.isRunning).toBe(false);
  });

  it('supports switching modes and resetting countdown', () => {
    let state = createInitialPomodoroState();
    state = togglePomodoroRunning(state);
    state = tickPomodoro(state).state;
    expect(state.remainingSeconds).toBe(25 * 60 - 1);

    state = resetPomodoro(state);
    expect(state.remainingSeconds).toBe(25 * 60);
    expect(state.isRunning).toBe(false);

    state = switchPomodoroMode(state, 'longBreak');
    expect(state.mode).toBe('longBreak');
    expect(state.remainingSeconds).toBe(15 * 60);
  });

  it('formats edge-case seconds safely as MM:SS', () => {
    expect(formatPomodoroTime(0)).toBe('00:00');
    expect(formatPomodoroTime(-5)).toBe('00:00');
    expect(formatPomodoroTime(65)).toBe('01:05');
  });
});
