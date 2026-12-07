import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../components/BrandLogo.tsx';
import { LanguageSelector } from '../components/LanguageSelector.tsx';

interface AppLayoutProps {
  navSlot?: ReactNode;
  rightSlot?: ReactNode;
  children: ReactNode;
}

export function AppLayout({ navSlot, rightSlot, children }: AppLayoutProps) {
  const { t } = useTranslation('common');

  const footerLinks = [
    { to: '/about', label: t('nav.about') },
    { to: '/help', label: t('nav.help') },
    { to: '/privacy', label: t('nav.privacy') },
    { to: '/terms', label: t('nav.terms') },
  ];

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
            {navSlot ? <nav className="hidden md:flex items-center gap-4 text-sm">{navSlot}</nav> : null}
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSelector variant="dark" />
            {rightSlot}
          </div>
        </div>
        {navSlot ? (
          <nav className="md:hidden border-t border-white/10 px-4 py-2 flex flex-wrap items-center gap-3 text-xs">
            {navSlot}
          </nav>
        ) : null}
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
              <Link key={link.to} to={link.to} className="hover:text-[var(--color-text)] underline-offset-4 hover:underline">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
