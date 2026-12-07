interface BrandLogoProps {
  variant?: 'transparent' | 'solid';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-7 w-auto',
  md: 'h-9 w-auto',
  lg: 'h-12 w-auto',
};

/**
 * Renders the unmodified official Ryder wordmark asset.
 * Use "transparent" on dark/brand backgrounds and "solid" on light backgrounds.
 */
export function BrandLogo({ variant = 'transparent', size = 'md', className = '' }: BrandLogoProps) {
  const src = variant === 'solid' ? '/assets/brand/logo_bg.png' : '/assets/brand/logo.png';
  const rounded = variant === 'solid' ? 'rounded-[var(--radius-md)]' : '';

  return (
    <img
      src={src}
      alt="Ryder"
      className={`${SIZE_CLASSES[size]} object-contain select-none ${rounded} ${className}`.trim()}
    />
  );
}
