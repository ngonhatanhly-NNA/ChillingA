import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Gamepad2,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Swords,
  Timer,
  X,
} from 'lucide-react';
import type { WorkspaceZone } from '../shared/types/navigation';
import { STUDY_SPRING } from '../modules/study/components/studyTheme';

interface SidebarProps {
  activeZone: WorkspaceZone;
  onSelectZone: (zone: WorkspaceZone) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  completedFocusSessions: number;
  isFocusRunning: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeZone,
  onSelectZone,
  collapsed,
  onToggleCollapse,
  completedFocusSessions,
  isFocusRunning,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const isRpgActive = activeZone === 'rpg';
  const isStudyActive = activeZone === 'study';
  const isBreakActive = activeZone === 'arcade';

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm lg:hidden"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <aside
        aria-label="Thanh điều hướng chính"
        className={`fixed inset-y-3 left-3 z-40 flex flex-col justify-between rounded-3xl glass-panel transition-[width,transform] duration-300 ease-out lg:sticky lg:top-4 lg:my-4 lg:ml-4 lg:h-[calc(100vh-2rem)] lg:translate-x-0 ${
          collapsed ? 'w-[84px] p-3' : 'w-[264px] p-4'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-[120%]'}`}
      >
        <div className="space-y-6">
          {/* Brand & Rail Toggle */}
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between px-1'
            }`}
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-gradient-to-br from-cyan-500/80 via-emerald-500/70 to-amber-400/70 text-slate-950 shadow-[0_0_24px_rgba(6,182,212,0.3)]">
                <Sparkles className="h-5 w-5" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <h1 className="truncate text-base font-bold tracking-tight text-slate-50">
                    ChillingA
                  </h1>
                  <p className="truncate text-[11px] font-medium text-cyan-200/75">
                    Ashes of Aether · Workspace
                  </p>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Thu gọn thanh điều hướng"
                title="Thu gọn thanh điều hướng"
                className="hidden h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/[0.08] hover:text-slate-100 lg:inline-flex"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng thanh điều hướng"
              className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {collapsed && (
            <div className="hidden justify-center lg:flex">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Mở rộng thanh điều hướng"
                title="Mở rộng thanh điều hướng"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Primary Navigation */}
          <nav aria-label="Không gian chính" className="space-y-2">
            {!collapsed && (
              <p className="px-2 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                Trải nghiệm chính
              </p>
            )}

            {/* Featured RPG Zone */}
            <button
              type="button"
              onClick={() => {
                onSelectZone('rpg');
                onCloseMobile();
              }}
              aria-current={isRpgActive ? 'page' : undefined}
              aria-label="Ashes of Aether"
              title="Ashes of Aether — Sci-Fi Turn-Based RPG"
              className={`group relative flex w-full items-center rounded-2xl border transition ${
                collapsed
                  ? 'justify-center p-2.5'
                  : 'gap-3 px-3.5 py-3 text-left'
              } ${
                isRpgActive
                  ? 'border-cyan-400/40 border-t-cyan-300/60 bg-gradient-to-r from-cyan-500/20 via-emerald-500/12 to-transparent text-slate-50 shadow-[0_8px_28px_rgba(6,182,212,0.18)]'
                  : 'border-transparent bg-white/[0.02] text-slate-300 hover:border-white/[0.08] hover:bg-white/[0.06]'
              }`}
            >
              {isRpgActive && (
                <motion.span
                  layoutId="workspace-active-indicator"
                  transition={STUDY_SPRING}
                  className="absolute inset-y-2 left-1 w-1 rounded-full bg-gradient-to-b from-cyan-300 to-emerald-400 shadow-[0_0_12px_rgba(6,182,212,0.85)]"
                />
              )}
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                  isRpgActive
                    ? 'bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-300/35'
                    : 'bg-white/[0.06] text-slate-400 group-hover:text-slate-200'
                }`}
              >
                <Swords className="h-4 w-4" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Ashes of Aether</div>
                  <div className="truncate text-[11px] text-slate-400">
                    Sci-Fi RPG · Day 01
                  </div>
                </div>
              )}
            </button>

            {/* Study Hub Zone */}
            <button
              type="button"
              onClick={() => {
                onSelectZone('study');
                onCloseMobile();
              }}
              aria-current={isStudyActive ? 'page' : undefined}
              aria-label="Study Hub"
              title="Study Hub — Môn học, Tài liệu & AI"
              className={`group relative flex w-full items-center rounded-2xl border transition ${
                collapsed
                  ? 'justify-center p-2.5'
                  : 'gap-3 px-3.5 py-3 text-left'
              } ${
                isStudyActive
                  ? 'border-indigo-400/40 border-t-indigo-300/55 bg-gradient-to-r from-indigo-500/20 via-cyan-500/12 to-transparent text-slate-50 shadow-[0_8px_28px_rgba(79,70,229,0.18)]'
                  : 'border-transparent bg-white/[0.02] text-slate-300 hover:border-white/[0.08] hover:bg-white/[0.06]'
              }`}
            >
              {isStudyActive && (
                <motion.span
                  layoutId="workspace-active-indicator"
                  transition={STUDY_SPRING}
                  className="absolute inset-y-2 left-1 w-1 rounded-full bg-gradient-to-b from-indigo-300 to-cyan-400 shadow-[0_0_12px_rgba(99,102,241,0.85)]"
                />
              )}
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                  isStudyActive
                    ? 'bg-indigo-400/20 text-indigo-200 ring-1 ring-indigo-300/30'
                    : 'bg-white/[0.06] text-slate-400 group-hover:text-slate-200'
                }`}
              >
                <BookOpen className="h-4 w-4" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Study Hub</div>
                  <div className="truncate text-[11px] text-slate-400">
                    Môn học · Tài liệu · AI
                  </div>
                </div>
              )}
            </button>
          </nav>

          {/* Calm Focus Rhythm Summary */}
          {!collapsed && (
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                  <Timer className="h-3.5 w-3.5 text-cyan-300" />
                  Nhịp tập trung
                </span>
                <span className="font-mono text-xs font-semibold text-cyan-200">
                  {completedFocusSessions} phiên
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                {isFocusRunning
                  ? 'Đang trong phiên tập trung sâu. Giữ nhịp thở đều nhé.'
                  : 'Mở Focus Capsule ở góc dưới để bật Pomodoro & âm thanh nền.'}
              </p>
            </div>
          )}
        </div>

        {/* Discreet Bottom Break Lounge */}
        <div className="mt-4 border-t border-white/[0.07] pt-3">
          <button
            type="button"
            onClick={() => {
              onSelectZone(isBreakActive ? 'rpg' : 'arcade');
              onCloseMobile();
            }}
            aria-current={isBreakActive ? 'page' : undefined}
            aria-label="Break Lounge"
            title="Break Lounge — Góc thư giãn mini-games"
            className={`group flex w-full items-center rounded-2xl border transition ${
              collapsed
                ? 'justify-center p-2.5'
                : 'justify-between gap-2.5 px-3 py-2.5 text-left'
            } ${
              isBreakActive
                ? 'border-emerald-400/35 bg-emerald-400/[0.12] text-emerald-100 shadow-[0_8px_24px_rgba(16,185,129,0.14)]'
                : 'border-white/[0.05] bg-white/[0.02] text-slate-400 hover:border-emerald-400/25 hover:bg-white/[0.05] hover:text-emerald-200'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                  isBreakActive
                    ? 'bg-emerald-400/20 text-emerald-200'
                    : 'bg-white/[0.04] text-slate-400 group-hover:text-emerald-300'
                }`}
              >
                <Gamepad2 className="h-4 w-4" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">
                    Break Lounge
                  </div>
                  <div className="truncate text-[10px] text-slate-500">
                    {isBreakActive
                      ? 'Nhấn để về Ashes of Aether'
                      : '3 mini-games thư giãn'}
                  </div>
                </div>
              )}
            </div>
            {!collapsed && (
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  isBreakActive
                    ? 'bg-emerald-400/20 text-emerald-200'
                    : 'bg-white/[0.05] text-slate-500 group-hover:text-slate-300'
                }`}
              >
                {isBreakActive ? 'Đang mở' : 'Nghỉ ngơi'}
              </span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
