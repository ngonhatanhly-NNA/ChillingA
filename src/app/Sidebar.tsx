import { BookOpen, Gamepad2, Sparkles, X } from 'lucide-react';
import type { WorkspaceZone } from '../shared/types/navigation';
import { PomodoroWidget } from './pomodoro/PomodoroWidget';
import type { PomodoroMode, PomodoroState } from './pomodoro/pomodoroEngine';

interface SidebarProps {
  activeZone: WorkspaceZone;
  onSelectZone: (zone: WorkspaceZone) => void;
  pomodoroState: PomodoroState;
  onTogglePomodoro: () => void;
  onResetPomodoro: () => void;
  onSwitchPomodoroMode: (mode: PomodoroMode) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  zone: WorkspaceZone;
  title: string;
  subtitle: string;
  icon: typeof BookOpen;
  accentClass: string;
}> = [
  {
    zone: 'study',
    title: 'Study Hub',
    subtitle: 'Môn học · Tài liệu · AI',
    icon: BookOpen,
    accentClass: 'text-amber-300 bg-amber-400/15 border-amber-400/30',
  },
  {
    zone: 'arcade',
    title: 'Arcade Lounge',
    subtitle: 'Cozy Farm · Pocket · Buffet',
    icon: Gamepad2,
    accentClass: 'text-emerald-300 bg-emerald-400/15 border-emerald-400/30',
  },
];

export function Sidebar({
  activeZone,
  onSelectZone,
  pomodoroState,
  onTogglePomodoro,
  onResetPomodoro,
  onSwitchPomodoroMode,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col justify-between border-r border-white/8 bg-[#12161f] p-4 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="mb-6 flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/90 to-orange-500/80 text-slate-950 shadow-md shadow-amber-500/20">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-slate-100">
                  ChillingA
                </h1>
                <p className="text-[11px] text-slate-400">
                  Focus &amp; Chill Workspace
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng thanh điều hướng"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/8 hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav aria-label="Chuyển phân khu" className="space-y-2">
            <p className="px-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Phân khu
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeZone === item.zone;
              return (
                <button
                  key={item.zone}
                  type="button"
                  onClick={() => {
                    onSelectZone(item.zone);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition ${
                    isActive
                      ? `${item.accentClass} shadow-sm`
                      : 'border-transparent bg-white/[0.02] text-slate-300 hover:border-white/8 hover:bg-white/[0.05]'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isActive ? 'bg-black/25' : 'bg-white/6 text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{item.title}</div>
                    <div className="truncate text-xs text-slate-400">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 space-y-3">
          <PomodoroWidget
            state={pomodoroState}
            onToggleRun={onTogglePomodoro}
            onReset={onResetPomodoro}
            onSwitchMode={onSwitchPomodoroMode}
          />
          <p className="px-1 text-center text-[11px] text-slate-500">
            Local-first · Tách biệt Study &amp; Arcade
          </p>
        </div>
      </aside>
    </>
  );
}
