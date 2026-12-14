import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'>,
    ButtonStyleProps {}

export interface LinkButtonProps
  extends Omit<LinkProps, 'children' | 'className'>,
    ButtonStyleProps {}

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold leading-none whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7bff] disabled:opacity-50 disabled:cursor-not-allowed [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#0e0f12] text-white hover:bg-[#2a2c33]',
  secondary:
    'border border-black/10 bg-white text-[#0e0f12] hover:border-black/20 hover:bg-[#f8fafc]',
  danger: 'bg-[#b91c1c] text-white hover:bg-[#991b1b]',
  ghost: 'bg-transparent text-[#0e0f12]/75 hover:bg-black/[0.05] hover:text-[#0e0f12]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-xs',
  md: 'h-10 px-4.5 text-[13px]',
  lg: 'h-11 px-6 text-sm',
};

function buttonClassName(variant: ButtonVariant, size: ButtonSize, className: string) {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim();
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={buttonClassName(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

export function LinkButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link className={buttonClassName(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
