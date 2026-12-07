import { render, screen } from '@testing-library/react';
import { BrandLogo } from './BrandLogo.tsx';

describe('BrandLogo', () => {
  it('renders transparent wordmark by default and solid variant when requested', () => {
    const { rerender } = render(<BrandLogo />);
    const img = screen.getByAltText('Ryder') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/assets/brand/logo.png');

    rerender(<BrandLogo variant="solid" />);
    expect((screen.getByAltText('Ryder') as HTMLImageElement).getAttribute('src')).toBe(
      '/assets/brand/logo_bg.png'
    );
  });
});
