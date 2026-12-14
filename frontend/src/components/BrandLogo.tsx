interface BrandLogoProps {
  variant?: 'transparent' | 'solid';
  size?: 'sm' | 'md' | 'lg' | 'header' | 'footer';
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<Exclude<BrandLogoProps['size'], undefined | 'header' | 'footer'>, string> = {
  sm: 'h-7 w-auto',
  md: 'h-9 w-auto',
  lg: 'h-12 w-auto',
};

/**
 * Renders the unmodified official Ryder wordmark asset.
 */
export function BrandLogo({
  variant = 'transparent',
  size = 'md',
  className = '',
  alt = 'Ryder',
}: BrandLogoProps) {
  const src = variant === 'solid' ? '/assets/brand/logo_bg.png' : '/assets/brand/logo.png';
  const rounded = variant === 'solid' ? 'rounded-[var(--radius-md)]' : '';

  if (size === 'header' || size === 'footer') {
    const holder = size === 'header' ? 'h-10' : 'h-16';
    const image = size === 'header' ? 'h-40' : 'h-60';

    return (
      <span className={`inline-flex items-center overflow-hidden ${holder} ${className}`.trim()}>
        <img
          src={src}
          alt={alt}
          className={`${image} w-auto object-contain select-none ${rounded}`.trim()}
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
