import type { SubjectAccent, TopicStatus } from '../models/studyTypes';

export const STUDY_SPRING = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 30,
};

export const ELEVATION_SHADOWS = {
  panel: 'shadow-[0_8px_32px_rgba(0,0,0,0.45)]',
  card: 'shadow-[0_10px_30px_rgba(0,0,0,0.38)]',
  floating: 'shadow-[0_20px_56px_rgba(0,0,0,0.6)]',
  glowCyan: 'shadow-[0_0_28px_rgba(6,182,212,0.18)]',
  glowIndigo: 'shadow-[0_0_28px_rgba(79,70,229,0.22)]',
  glowAmber: 'shadow-[0_0_28px_rgba(245,158,11,0.18)]',
} as const;

export const GLASS_SURFACE_TOKENS = {
  panel:
    'bg-white/[0.04] backdrop-blur-2xl border border-white/[0.08] border-t-white/[0.14] shadow-[0_8px_32px_rgba(0,0,0,0.45)]',
  card:
    'bg-white/[0.035] backdrop-blur-xl border border-white/[0.08] border-t-white/[0.12] shadow-[0_8px_28px_rgba(0,0,0,0.36)]',
  subPanel:
    'bg-[#090d16]/75 backdrop-blur-xl border border-white/[0.08] border-t-white/[0.12]',
  button:
    'bg-white/[0.05] backdrop-blur-lg border border-white/[0.1] border-t-white/[0.18] hover:bg-white/[0.1] hover:border-white/[0.2]',
  input: 'glass-input',
} as const;

export interface SubjectAccentTheme {
  bar: string;
  gradient: string;
  badge: string;
  borderActive: string;
  dot: string;
  textAccent: string;
  cardGlow: string;
  softGlowBg: string;
  ringStrokeHex: string;
  glowHex: string;
}

export const SUBJECT_ACCENT_STYLES: Record<SubjectAccent, SubjectAccentTheme> = {
  amber: {
    bar: 'bg-gradient-to-r from-amber-400 via-orange-400 to-amber-300',
    gradient: 'from-amber-400/20 via-orange-500/10 to-transparent',
    badge:
      'border-amber-400/30 bg-amber-400/12 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.12)]',
    borderActive:
      'border-amber-400/45 border-t-amber-300/60 bg-gradient-to-br from-amber-400/[0.11] via-white/[0.04] to-transparent shadow-[0_12px_36px_rgba(245,158,11,0.14)]',
    dot: 'bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.75)]',
    textAccent: 'text-amber-200',
    cardGlow: 'hover:shadow-[0_14px_34px_rgba(245,158,11,0.12)]',
    softGlowBg: 'rgba(245, 158, 11, 0.14)',
    ringStrokeHex: '#F59E0B',
    glowHex: 'rgba(245, 158, 11, 0.45)',
  },
  emerald: {
    bar: 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-300',
    gradient: 'from-emerald-400/20 via-teal-500/10 to-transparent',
    badge:
      'border-emerald-400/30 bg-emerald-400/12 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.12)]',
    borderActive:
      'border-emerald-400/45 border-t-emerald-300/60 bg-gradient-to-br from-emerald-400/[0.11] via-white/[0.04] to-transparent shadow-[0_12px_36px_rgba(16,185,129,0.14)]',
    dot: 'bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.75)]',
    textAccent: 'text-emerald-200',
    cardGlow: 'hover:shadow-[0_14px_34px_rgba(16,185,129,0.12)]',
    softGlowBg: 'rgba(16, 185, 129, 0.14)',
    ringStrokeHex: '#10B981',
    glowHex: 'rgba(16, 185, 129, 0.45)',
  },
  sky: {
    bar: 'bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400',
    gradient: 'from-cyan-400/20 via-sky-500/10 to-transparent',
    badge:
      'border-cyan-400/30 bg-cyan-400/12 text-cyan-200 shadow-[0_0_16px_rgba(6,182,212,0.14)]',
    borderActive:
      'border-cyan-400/45 border-t-cyan-300/60 bg-gradient-to-br from-cyan-400/[0.11] via-white/[0.04] to-transparent shadow-[0_12px_36px_rgba(6,182,212,0.16)]',
    dot: 'bg-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.75)]',
    textAccent: 'text-cyan-200',
    cardGlow: 'hover:shadow-[0_14px_34px_rgba(6,182,212,0.14)]',
    softGlowBg: 'rgba(6, 182, 212, 0.15)',
    ringStrokeHex: '#06B6D4',
    glowHex: 'rgba(6, 182, 212, 0.45)',
  },
  violet: {
    bar: 'bg-gradient-to-r from-indigo-400 via-violet-400 to-fuchsia-400',
    gradient: 'from-indigo-500/20 via-violet-500/10 to-transparent',
    badge:
      'border-violet-400/30 bg-violet-400/12 text-violet-200 shadow-[0_0_16px_rgba(139,92,246,0.14)]',
    borderActive:
      'border-violet-400/45 border-t-violet-300/60 bg-gradient-to-br from-indigo-500/[0.12] via-white/[0.04] to-transparent shadow-[0_12px_36px_rgba(139,92,246,0.16)]',
    dot: 'bg-violet-400 shadow-[0_0_10px_rgba(139,92,246,0.75)]',
    textAccent: 'text-violet-200',
    cardGlow: 'hover:shadow-[0_14px_34px_rgba(139,92,246,0.14)]',
    softGlowBg: 'rgba(139, 92, 246, 0.15)',
    ringStrokeHex: '#8B5CF6',
    glowHex: 'rgba(139, 92, 246, 0.45)',
  },
  rose: {
    bar: 'bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300',
    gradient: 'from-rose-400/20 via-pink-500/10 to-transparent',
    badge:
      'border-rose-400/30 bg-rose-400/12 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.14)]',
    borderActive:
      'border-rose-400/45 border-t-rose-300/60 bg-gradient-to-br from-rose-400/[0.11] via-white/[0.04] to-transparent shadow-[0_12px_36px_rgba(244,63,94,0.15)]',
    dot: 'bg-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.75)]',
    textAccent: 'text-rose-200',
    cardGlow: 'hover:shadow-[0_14px_34px_rgba(244,63,94,0.13)]',
    softGlowBg: 'rgba(244, 63, 94, 0.14)',
    ringStrokeHex: '#F43F5E',
    glowHex: 'rgba(244, 63, 94, 0.45)',
  },
};

export interface TopicStatusTheme {
  activePill: string;
  idlePill: string;
  dot: string;
  glow: string;
}

export const TOPIC_STATUS_STYLES: Record<TopicStatus, TopicStatusTheme> = {
  not_started: {
    activePill:
      'border-slate-300/35 border-t-slate-200/45 bg-slate-400/20 text-slate-100 shadow-[0_0_16px_rgba(148,163,184,0.14)]',
    idlePill:
      'border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-white/[0.16] hover:bg-white/[0.05] hover:text-slate-200',
    dot: 'bg-slate-400',
    glow: 'shadow-[0_0_14px_rgba(148,163,184,0.2)]',
  },
  reviewing: {
    activePill:
      'border-amber-400/50 border-t-amber-300/65 bg-amber-400/20 text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.2)]',
    idlePill:
      'border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-amber-400/25 hover:bg-amber-400/[0.06] hover:text-amber-200',
    dot: 'bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.75)]',
    glow: 'shadow-[0_0_16px_rgba(245,158,11,0.25)]',
  },
  mastered: {
    activePill:
      'border-emerald-400/50 border-t-emerald-300/65 bg-emerald-400/20 text-emerald-100 shadow-[0_0_18px_rgba(16,185,129,0.22)]',
    idlePill:
      'border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-emerald-400/25 hover:bg-emerald-400/[0.06] hover:text-emerald-200',
    dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    glow: 'shadow-[0_0_16px_rgba(16,185,129,0.28)]',
  },
};
