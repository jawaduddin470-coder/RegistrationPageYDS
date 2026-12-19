import React from 'react';
import type { ConfirmationStatus } from '../../data/summitConfig';
import { cn } from '../../lib/cn';

export type BadgeTone =
  | ConfirmationStatus
  | 'loksabha'
  | 'rajyasabha'
  | 'sengol'
  | 'navy'
  | 'neutral';

export interface StatusBadgeProps {
  tone?: BadgeTone;
  onDark?: boolean;
  children: React.ReactNode;
  className?: string;
  showDot?: boolean;
}

const LIGHT_TONE_CLASSES: Record<BadgeTone, string> = {
  confirmed: 'bg-loksabha/12 text-loksabha-dark border-loksabha/35',
  provisional: 'bg-sengol/18 text-sengol-dark border-sengol/45',
  pending: 'bg-rajyasabha/12 text-rajyasabha-dark border-rajyasabha/35',
  loksabha: 'bg-loksabha text-ivory border-loksabha-dark/40',
  rajyasabha: 'bg-rajyasabha text-ivory border-rajyasabha-dark/40',
  sengol: 'bg-sengol/25 text-chamber-midnight border-sengol/55',
  navy: 'bg-chamber-navy text-ivory border-sengol/35',
  neutral: 'bg-chamber-navy/8 text-chamber-ink border-chamber-navy/20',
};

const DARK_TONE_CLASSES: Record<BadgeTone, string> = {
  confirmed: 'bg-loksabha/35 text-emerald-200 border-emerald-400/40',
  provisional: 'bg-sengol/20 text-sengol-light border-sengol/45',
  pending: 'bg-rajyasabha/40 text-rose-200 border-rose-400/40',
  loksabha: 'bg-loksabha text-ivory border-emerald-300/35',
  rajyasabha: 'bg-rajyasabha text-ivory border-rose-300/35',
  sengol: 'bg-sengol/20 text-sengol-light border-sengol/50',
  navy: 'bg-chamber-slate text-ivory border-sengol/35',
  neutral: 'bg-white/10 text-ivory border-ivory/25',
};

const LIGHT_DOT_CLASSES: Record<BadgeTone, string> = {
  confirmed: 'bg-loksabha',
  provisional: 'bg-sengol-dark',
  pending: 'bg-rajyasabha',
  loksabha: 'bg-ivory',
  rajyasabha: 'bg-ivory',
  sengol: 'bg-sengol-dark',
  navy: 'bg-sengol',
  neutral: 'bg-chamber-muted',
};

const DARK_DOT_CLASSES: Record<BadgeTone, string> = {
  confirmed: 'bg-emerald-300',
  provisional: 'bg-sengol-light',
  pending: 'bg-rose-300',
  loksabha: 'bg-ivory',
  rajyasabha: 'bg-ivory',
  sengol: 'bg-sengol-light',
  navy: 'bg-sengol-light',
  neutral: 'bg-ivory/80',
};

/**
 * Semantic status, chamber, and confirmation badge primitive with high-contrast
 * variants for both Parchment Ivory and Deep Chamber Navy surfaces.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = 'neutral',
  onDark = false,
  children,
  className,
  showDot = false,
}) => {
  const toneClasses = onDark ? DARK_TONE_CLASSES[tone] : LIGHT_TONE_CLASSES[tone];
  const dotClasses = onDark ? DARK_DOT_CLASSES[tone] : LIGHT_DOT_CLASSES[tone];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider leading-none',
        toneClasses,
        className,
      )}
    >
      {showDot && (
        <span
          className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotClasses)}
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </span>
  );
};
