import type { SubjectAccent } from '../models/studyTypes';
import { SUBJECT_ACCENT_STYLES } from './studyTheme';

interface ProgressBarProps {
  percent: number;
  label?: string;
  accent?: SubjectAccent;
  size?: 'sm' | 'md';
}

export function ProgressBar({
  percent,
  label,
  accent = 'amber',
  size = 'md',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const barClass = SUBJECT_ACCENT_STYLES[accent].bar;
  const heightClass = size === 'sm' ? 'h-1.5' : 'h-2';

  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-400">{label}</span>
          <span className="font-mono font-semibold text-slate-200">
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
        className={`w-full overflow-hidden rounded-full bg-white/8 ${heightClass}`}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barClass}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
