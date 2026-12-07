import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

interface AlertProps {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  children: ReactNode;
  className?: string;
}

const TONE_MAP = {
  info: {
    classes: 'bg-[var(--color-info-bg)] text-[var(--color-info)] border-blue-200',
    Icon: Info,
  },
  success: {
    classes: 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-green-200',
    Icon: CheckCircle2,
  },
  warning: {
    classes: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-amber-200',
    Icon: AlertCircle,
  },
  danger: {
    classes: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-red-200',
    Icon: AlertCircle,
  },
};

export function Alert({ tone = 'info', children, className = '' }: AlertProps) {
  const { classes, Icon } = TONE_MAP[tone];
  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 px-3.5 py-2.5 text-sm border rounded-[var(--radius-md)] ${classes} ${className}`.trim()}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
