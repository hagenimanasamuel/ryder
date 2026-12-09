interface BrandLogoProps {
  variant?: 'transparent' | 'solid';
  size?: 'sm' | 'md' | 'lg' | 'header';
  className?: string;
}

const SIZE_CLASSES: Record<Exclude<BrandLogoProps['size'], undefined | 'header'>, string> = {
  sm: 'h-7 w-auto',
  md: 'h-9 w-auto',
  lg: 'h-12 w-auto',
};

/**
 * Renders the unmodified official Ryder wordmark asset.
 */
export function BrandLogo({ variant = 'transparent', size = 'md', className = '' }: BrandLogoProps) {
  const src = variant === 'solid' ? '/assets/brand/logo_bg.png' : '/assets/brand/logo.png';
  const rounded = variant === 'solid' ? 'rounded-[var(--radius-md)]' : '';

  if (size === 'header') {
    return (
      <span className={`inline-flex items-center h-11 overflow-hidden ${className}`.trim()}>
        <img
          src={src}
          alt="Ryder"
          className={`h-40 w-auto object-contain select-none ${rounded}`.trim()}
        />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt="Ryder"
      className={`${SIZE_CLASSES[size]} object-contain select-none ${rounded} ${className}`.trim()}
    />
  );
}
