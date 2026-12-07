import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

interface StatusBadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--color-surface)] text-[var(--color-muted)] border-[var(--color-border)]',
  brand: 'bg-[var(--color-brand)] text-[var(--color-brand-foreground)] border-[var(--color-brand)]',
  success: 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-transparent',
  warning: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-transparent',
  danger: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-transparent',
  info: 'bg-[var(--color-info-bg)] text-[var(--color-info)] border-transparent',
};

export function StatusBadge({ tone = 'neutral', children, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border rounded-[var(--radius-sm)] ${TONE_STYLES[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
