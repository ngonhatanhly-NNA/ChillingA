import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import type { WorkspaceZone } from '../shared/types/navigation';
import { readFromStorage, writeToStorage } from '../shared/storage/localStorage';
import { Sidebar } from './Sidebar';
import {
  POMODORO_MODE_LABELS,
  createInitialPomodoroState,
  formatPomodoroTime,
  resetPomodoro,
  switchPomodoroMode,
  tickPomodoro,
  togglePomodoroRunning,
  type PomodoroMode,
  type PomodoroState,
} from './pomodoro/pomodoroEngine';
import { StudyHubShell } from '../modules/study/components/StudyHubShell';
import { ArcadeLoungeShell } from '../modules/games/components/ArcadeLoungeShell';

const STORAGE_KEYS = {
  activeZone: 'chillinga:active_zone',
  pomodoroSessions: 'chillinga:pomodoro_sessions',
} as const;

export function App() {
  const [activeZone, setActiveZone] = useState<WorkspaceZone>(() =>
    readFromStorage<WorkspaceZone>(STORAGE_KEYS.activeZone, 'study'),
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
    writeToStorage(STORAGE_KEYS.activeZone, activeZone);
  }, [activeZone]);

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

  return (
    <div className="flex min-h-screen bg-[#0e1116] text-slate-100">
      <Sidebar
        activeZone={activeZone}
        onSelectZone={setActiveZone}
        pomodoroState={pomodoroState}
        onTogglePomodoro={handleTogglePomodoro}
        onResetPomodoro={handleResetPomodoro}
        onSwitchPomodoroMode={handleSwitchPomodoroMode}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/8 bg-[#0e1116]/85 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Mở thanh điều hướng"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="text-xs text-slate-400">Đang ở phân khu</p>
              <p className="text-sm font-semibold text-slate-100">
                {activeZone === 'study' ? 'Study Hub' : 'Arcade Lounge'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#151a24] px-3 py-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                pomodoroState.isRunning
                  ? 'animate-pulse bg-amber-400'
                  : 'bg-slate-500'
              }`}
            />
            <span className="text-slate-300">
              {POMODORO_MODE_LABELS[pomodoroState.mode]}
            </span>
            <span className="font-mono font-semibold text-amber-200">
              {formatPomodoroTime(pomodoroState.remainingSeconds)}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">
          {activeZone === 'study' ? <StudyHubShell /> : <ArcadeLoungeShell />}
        </main>
      </div>
    </div>
  );
}

export default App;
