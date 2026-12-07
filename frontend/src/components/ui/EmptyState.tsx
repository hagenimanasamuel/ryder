import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="ryder-surface px-6 py-8 text-center">
      <h3 className="text-base font-semibold text-[var(--color-text)]">{title}</h3>
      <p className="mt-1.5 text-sm text-[var(--color-muted)] max-w-md mx-auto">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
