import type { SubjectAccent, TopicStatus } from '../models/studyTypes';

export const SUBJECT_ACCENT_STYLES: Record<
  SubjectAccent,
  {
    bar: string;
    badge: string;
    borderActive: string;
    dot: string;
  }
> = {
  amber: {
    bar: 'bg-amber-400',
    badge: 'border-amber-400/30 bg-amber-400/12 text-amber-300',
    borderActive: 'border-amber-400/45 bg-amber-400/[0.06]',
    dot: 'bg-amber-400',
  },
  emerald: {
    bar: 'bg-emerald-400',
    badge: 'border-emerald-400/30 bg-emerald-400/12 text-emerald-300',
    borderActive: 'border-emerald-400/45 bg-emerald-400/[0.06]',
    dot: 'bg-emerald-400',
  },
  sky: {
    bar: 'bg-sky-400',
    badge: 'border-sky-400/30 bg-sky-400/12 text-sky-300',
    borderActive: 'border-sky-400/45 bg-sky-400/[0.06]',
    dot: 'bg-sky-400',
  },
  violet: {
    bar: 'bg-violet-400',
    badge: 'border-violet-400/30 bg-violet-400/12 text-violet-300',
    borderActive: 'border-violet-400/45 bg-violet-400/[0.06]',
    dot: 'bg-violet-400',
  },
  rose: {
    bar: 'bg-rose-400',
    badge: 'border-rose-400/30 bg-rose-400/12 text-rose-300',
    borderActive: 'border-rose-400/45 bg-rose-400/[0.06]',
    dot: 'bg-rose-400',
  },
};

export const TOPIC_STATUS_STYLES: Record<
  TopicStatus,
  {
    activePill: string;
    idlePill: string;
    dot: string;
  }
> = {
  not_started: {
    activePill: 'border-slate-400/40 bg-slate-500/25 text-slate-100',
    idlePill: 'border-white/8 bg-white/[0.02] text-slate-400 hover:text-slate-200',
    dot: 'bg-slate-400',
  },
  reviewing: {
    activePill: 'border-amber-400/45 bg-amber-400/20 text-amber-200',
    idlePill: 'border-white/8 bg-white/[0.02] text-slate-400 hover:text-amber-200',
    dot: 'bg-amber-400',
  },
  mastered: {
    activePill: 'border-emerald-400/45 bg-emerald-400/20 text-emerald-200',
    idlePill:
      'border-white/8 bg-white/[0.02] text-slate-400 hover:text-emerald-200',
    dot: 'bg-emerald-400',
  },
};
