import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import i18n from './i18n/index.ts';
import App from './App';
import { BrandLogo } from './components/BrandLogo.tsx';

describe('App routes, auth navigation, and i18n switching', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Auth required' } }),
      })
    );
  });

  afterEach(async () => {
    cleanup();
    vi.unstubAllGlobals();
    await i18n.changeLanguage('en');
  });

  it('renders the Ryder wordmark and search page with English LTR layout', async () => {
    render(
      <MemoryRouter initialEntries={['/search']}>
        <App />
      </MemoryRouter>
    );

    const logos = await screen.findAllByAltText('Ryder');
    expect(logos.length).toBeGreaterThan(0);
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });

  it('validates login form inputs on submit', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    await user.click(await screen.findByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
  });

  it('uses transparent and solid BrandLogo assets cleanly', () => {
    const { rerender } = render(<BrandLogo />);
    expect((screen.getByAltText('Ryder') as HTMLImageElement).getAttribute('src')).toBe(
      '/assets/brand/logo.png'
    );
    rerender(<BrandLogo variant="solid" />);
    expect((screen.getByAltText('Ryder') as HTMLImageElement).getAttribute('src')).toBe(
      '/assets/brand/logo_bg.png'
    );
  });
});
