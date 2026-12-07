import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut, User } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.tsx';
import { LanguageSelector } from '../components/LanguageSelector.tsx';
import { useAuth } from '../context/AuthContext.tsx';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { t } = useTranslation('common');
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap transition-opacity ${isActive ? 'font-semibold text-white underline underline-offset-4' : 'text-white/85 hover:text-white'}`;

  const footerLinks = [
    { to: '/about', label: t('nav.about') },
    { to: '/help', label: t('nav.help') },
    { to: '/privacy', label: t('nav.privacy') },
    { to: '/terms', label: t('nav.terms') },
  ];

  const navLinks = (
    <>
      <NavLink to="/" end className={navLinkClass}>
        {t('nav.discover')}
      </NavLink>
      {user ? (
        <NavLink to="/bookings" className={navLinkClass}>
          {t('nav.myBookings')}
        </NavLink>
      ) : null}
      {user?.role === 'DRIVER' || user?.role === 'ADMIN' ? (
        <NavLink to="/driver" className={navLinkClass}>
          {t('nav.driverPortal')}
        </NavLink>
      ) : null}
      {user?.role === 'ADMIN' ? (
        <NavLink to="/admin" className={navLinkClass}>
          {t('nav.adminPanel')}
        </NavLink>
      ) : null}
    </>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-background)] text-[var(--color-text)]">
      <header
        className="sticky top-0 z-40 border-b border-white/10"
        style={{ backgroundColor: 'var(--color-brand)', color: 'var(--color-brand-foreground)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-[var(--header-height)] flex flex-wrap items-center justify-between gap-3 py-2">
          <div className="flex items-center gap-6">
            <Link to="/" className="inline-flex items-center focus-visible:outline-none">
              <BrandLogo variant="transparent" size="md" />
            </Link>
            <nav className="hidden md:flex items-center gap-5 text-sm">{navLinks}</nav>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSelector variant="dark" />
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs text-white hover:bg-white/20"
                >
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="max-w-[120px] truncate">{user.fullName}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label={t('nav.logout')}
                  className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-white/25 px-2.5 py-1.5 text-xs text-white hover:bg-white/15 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('nav.logout')}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <Link
                  to="/login"
                  className="rounded-[var(--radius-md)] border border-white/25 px-2.5 py-1.5 text-white hover:bg-white/15"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="rounded-[var(--radius-md)] bg-white px-2.5 py-1.5 font-medium text-[var(--color-brand)] hover:bg-white/90"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        </div>
        <nav className="md:hidden border-t border-white/10 px-4 py-2 flex flex-wrap items-center gap-4 text-xs">
          {navLinks}
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--color-muted)]">
          <div className="flex flex-col gap-1">
            <span className="font-medium text-[var(--color-text)]">{t('brandName')}</span>
            <span>{t('footer.tagline')}</span>
            <span>{t('footer.paymentNotice')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {footerLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="hover:text-[var(--color-text)] underline-offset-4 hover:underline"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
