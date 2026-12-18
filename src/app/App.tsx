import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Menu, Sparkles } from 'lucide-react';
import type { WorkspaceZone } from '../shared/types/navigation';
import { readFromStorage, writeToStorage } from '../shared/storage/localStorage';
import { Sidebar } from './Sidebar';
import { PomodoroWidget } from './pomodoro/PomodoroWidget';
import {
  POMODORO_MODE_LABELS,
  createInitialPomodoroState,
  resetPomodoro,
  switchPomodoroMode,
  tickPomodoro,
  togglePomodoroRunning,
  type PomodoroDurations,
  type PomodoroMode,
  type PomodoroState,
} from './pomodoro/pomodoroEngine';
import { STUDY_SPRING } from '../modules/study/components/studyTheme';
import { RpgShell } from '../modules/rpg/ui/RpgShell';

const StudyHubShell = lazy(() =>
  import('../modules/study/components/StudyHubShell').then((mod) => ({
    default: mod.StudyHubShell,
  })),
);

const ArcadeLoungeShell = lazy(() =>
  import('../modules/games/components/ArcadeLoungeShell').then((mod) => ({
    default: mod.ArcadeLoungeShell,
  })),
);

const STORAGE_KEYS = {
  pomodoroSessions: 'chillinga:pomodoro_sessions',
  sidebarCollapsed: 'chillinga:sidebar_collapsed',
} as const;

const ZONE_TITLES: Record<WorkspaceZone, string> = {
  rpg: 'Ashes of Aether',
  study: 'Study Hub',
  arcade: 'Break Lounge',
};

export function App() {
  // Featured launch experience: Ashes of Aether RPG
  const [activeZone, setActiveZone] = useState<WorkspaceZone>('rpg');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    readFromStorage<boolean>(STORAGE_KEYS.sidebarCollapsed, false),
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [pomodoroState, setPomodoroState] = useState<PomodoroState>(() => {
    const savedSessions = readFromStorage<number>(
      STORAGE_KEYS.pomodoroSessions,
      0,
    );
    const initial = createInitialPomodoroState();
    return {
      ...initial,
      completedFocusSessions:
        typeof savedSessions === 'number' && savedSessions >= 0
          ? savedSessions
          : 0,
    };
  });

  useEffect(() => {
    writeToStorage(STORAGE_KEYS.sidebarCollapsed, sidebarCollapsed);
  }, [sidebarCollapsed]);

  useEffect(() => {
    writeToStorage(
      STORAGE_KEYS.pomodoroSessions,
      pomodoroState.completedFocusSessions,
    );
  }, [pomodoroState.completedFocusSessions]);

  useEffect(() => {
    if (!pomodoroState.isRunning) {
      return;
    }

    const timerId = window.setInterval(() => {
      setPomodoroState((prev) => tickPomodoro(prev).state);
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [pomodoroState.isRunning]);

  const handleTogglePomodoro = () => {
    setPomodoroState((prev) => togglePomodoroRunning(prev));
  };

  const handleResetPomodoro = () => {
    setPomodoroState((prev) => resetPomodoro(prev));
  };

  const handleSwitchPomodoroMode = (mode: PomodoroMode) => {
    setPomodoroState((prev) => switchPomodoroMode(prev, mode));
  };

  const handleApplyPomodoroDurations = (durations: PomodoroDurations) => {
    setPomodoroState((prev) => ({
      ...prev,
      durations: { ...durations },
      remainingSeconds: durations[prev.mode],
      isRunning: false,
    }));
  };

  return (
    <div
      data-pomodoro-active={pomodoroState.isRunning ? 'true' : 'false'}
      className="ambient-obsidian-bg flex min-h-screen text-slate-100"
    >
      <Sidebar
        activeZone={activeZone}
        onSelectZone={setActiveZone}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        completedFocusSessions={pomodoroState.completedFocusSessions}
        isFocusRunning={pomodoroState.isRunning}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 px-4 pt-4 lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl glass-panel px-4 py-2.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Mở thanh điều hướng"
                className="rounded-xl glass-button p-2 text-slate-200 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.85)]" />
                <div>
                  <p className="text-[10px] font-medium tracking-[0.14em] text-slate-400 uppercase">
                    Không gian hiện tại
                  </p>
                  <p className="text-sm font-semibold text-slate-100">
                    {ZONE_TITLES[activeZone]}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {activeZone === 'arcade' && (
                <button
                  type="button"
                  onClick={() => setActiveZone('rpg')}
                  className="inline-flex items-center gap-1.5 rounded-full glass-button px-3 py-1.5 text-xs font-medium text-cyan-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Về Ashes of Aether
                </button>
              )}

              <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 sm:flex">
                <Sparkles className="h-3.5 w-3.5 text-cyan-300/80" />
                <span>{POMODORO_MODE_LABELS[pomodoroState.mode]}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-[11px] text-slate-400">
                  {pomodoroState.completedFocusSessions} phiên
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pt-6 pb-24 lg:px-8 lg:pt-8 lg:pb-28">
          <AnimatePresence initial={false} mode="sync">
            {activeZone === 'rpg' ? (
              <motion.div
                key="rpg-workspace"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }}
                transition={STUDY_SPRING}
              >
                <RpgShell />
              </motion.div>
            ) : activeZone === 'study' ? (
              <motion.div
                key="study-workspace"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }}
                transition={STUDY_SPRING}
              >
                <Suspense
                  fallback={
                    <div className="mx-auto max-w-6xl rounded-3xl glass-panel p-10 text-center text-sm text-slate-300">
                      Đang mở Study Hub...
                    </div>
                  }
                >
                  <StudyHubShell />
                </Suspense>
              </motion.div>
            ) : (
              <motion.div
                key="break-lounge"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }}
                transition={STUDY_SPRING}
              >
                <Suspense
                  fallback={
                    <div className="mx-auto max-w-6xl rounded-3xl glass-panel p-10 text-center text-sm text-slate-300">
                      Đang mở Break Lounge...
                    </div>
                  }
                >
                  <ArcadeLoungeShell />
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Floating Focus Capsule (Pomodoro + Procedural Ambient Soundscape) */}
      <PomodoroWidget
        state={pomodoroState}
        onToggleRun={handleTogglePomodoro}
        onReset={handleResetPomodoro}
        onSwitchMode={handleSwitchPomodoroMode}
        onApplyDurations={handleApplyPomodoroDurations}
      />
    </div>
  );
}

export default App;
