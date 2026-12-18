import { useId } from 'react';
import { motion } from 'framer-motion';
import type { SubjectAccent } from '../models/studyTypes';
import { SUBJECT_ACCENT_STYLES } from './studyTheme';

interface ProgressBarProps {
  percent: number;
  label?: string;
  accent?: SubjectAccent;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'bar' | 'arc';
  showCenterValue?: boolean;
}

export function ProgressBar({
  percent,
  label,
  accent = 'amber',
  size = 'md',
  variant = 'bar',
  showCenterValue = true,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const accentTheme = SUBJECT_ACCENT_STYLES[accent];
  const gradientId = useId();

  if (variant === 'arc') {
    const dim = size === 'sm' ? 42 : size === 'lg' ? 88 : 56;
    const strokeWidth = size === 'sm' ? 3.5 : size === 'lg' ? 6 : 4.5;
    const center = dim / 2;
    const radius = center - strokeWidth;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - clamped / 100);

    return (
      <div
        role="progressbar"
        aria-label={label ?? 'Tiến độ'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="relative inline-flex shrink-0 items-center justify-center"
        style={{ width: dim, height: dim }}
      >
        <svg
          viewBox={`0 0 ${dim} ${dim}`}
          className="h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`${gradientId}-arc`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={accentTheme.ringStrokeHex} />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={`url(#${gradientId}-arc)`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={false}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{
              filter: `drop-shadow(0 0 6px ${accentTheme.glowHex})`,
            }}
          />
        </svg>
        {showCenterValue && (
          <span
            className={`absolute font-mono font-bold text-slate-100 ${
              size === 'sm'
                ? 'text-[10px]'
                : size === 'lg'
                  ? 'text-lg'
                  : 'text-xs'
            }`}
          >
            {clamped}%
          </span>
        )}
      </div>
    );
  }

  const heightClass = size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-2.5' : 'h-2';

  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-400">{label}</span>
          <span className="font-mono font-semibold text-slate-100">
            {clamped}%
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? 'Tiến độ'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className={`w-full overflow-hidden rounded-full border border-white/[0.06] bg-white/[0.06] ${heightClass}`}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${accentTheme.bar}`}
          style={{
            width: `${clamped}%`,
            boxShadow: clamped > 0 ? `0 0 12px ${accentTheme.glowHex}` : undefined,
          }}
        />
      </div>
    </div>
  );
}
