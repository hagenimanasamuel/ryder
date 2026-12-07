import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  children: ReactNode;
}

const SIZE_STYLES = {
  sm: 'px-3 py-1.5 text-xs min-h-[2rem]',
  md: 'px-4 py-2 text-sm min-h-[2.5rem]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  let variantClass = 'ryder-btn-primary';
  if (variant === 'secondary') {
    variantClass = 'ryder-btn-secondary';
  } else if (variant === 'danger') {
    variantClass =
      'bg-[var(--color-danger)] text-white border border-[var(--color-danger)] rounded-[var(--radius-md)] font-medium hover:opacity-90 disabled:opacity-60';
  } else if (variant === 'ghost') {
    variantClass =
      'bg-transparent text-[var(--color-text)] border border-transparent rounded-[var(--radius-md)] font-medium hover:bg-[var(--color-surface)]';
  }

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 cursor-pointer ${SIZE_STYLES[size]} ${variantClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
