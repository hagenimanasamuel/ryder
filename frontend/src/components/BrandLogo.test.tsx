import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BrandLogo } from './BrandLogo.tsx';
import { AppLayout } from '../layouts/AppLayout.tsx';

describe('BrandLogo and AppLayout', () => {
  it('renders transparent wordmark by default and solid variant when requested', () => {
    const { rerender } = render(<BrandLogo />);
    const img = screen.getByAltText('Ryder') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/assets/brand/logo.png');

    rerender(<BrandLogo variant="solid" />);
    expect((screen.getByAltText('Ryder') as HTMLImageElement).getAttribute('src')).toBe(
      '/assets/brand/logo_bg.png'
    );
  });

  it('renders AppLayout header and footer cleanly', () => {
    render(
      <MemoryRouter>
        <AppLayout>
          <div>Content</div>
        </AppLayout>
      </MemoryRouter>
    );
    expect(screen.getByText('Content')).toBeInTheDocument();
    expect(screen.getByText('Musanze, Kigali, and Rubavu ride sharing')).toBeInTheDocument();
  });
});
