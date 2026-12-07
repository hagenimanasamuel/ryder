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

  it('renders the Ryder wordmark and switches between en, ar (RTL), and rw', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByAltText('Ryder')).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('ltr');

    const select = screen.getByLabelText('Language');
    await user.selectOptions(select, 'ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByText('الرحلات المتاحة')).toBeInTheDocument();

    await user.selectOptions(select, 'rw');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('rw');
    expect(screen.getByText('Ingendo ziboneka')).toBeInTheDocument();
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
