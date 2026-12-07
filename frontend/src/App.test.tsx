import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import i18n from './i18n/index.ts';
import App from './App';

describe('App foundation and i18n switching', () => {
  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage('en');
  });

  it('renders the Ryder wordmark and allows switching to Arabic RTL', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByAltText('Ryder')).toBeInTheDocument();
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
});
