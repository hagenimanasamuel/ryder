import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo.tsx';

interface AppLayoutProps {
  navSlot?: ReactNode;
  rightSlot?: ReactNode;
  footerTagline?: string;
  footerPaymentNotice?: string;
  footerLinks?: Array<{ to: string; label: string }>;
  children: ReactNode;
}

export function AppLayout({
  navSlot,
  rightSlot,
  footerTagline = 'Musanze, Kigali, and Rubavu ride sharing',
  footerPaymentNotice = 'Direct passenger-driver arrangements in RWF',
  footerLinks = [],
  children,
}: AppLayoutProps) {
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
          {rightSlot ? <div className="flex items-center gap-2 sm:gap-3">{rightSlot}</div> : null}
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
            <span className="font-medium text-[var(--color-text)]">Ryder</span>
            <span>{footerTagline}</span>
            <span>{footerPaymentNotice}</span>
          </div>
          {footerLinks.length > 0 ? (
            <div className="flex flex-wrap items-center gap-4">
              {footerLinks.map((link) => (
                <Link key={link.to} to={link.to} className="hover:text-[var(--color-text)] underline-offset-4 hover:underline">
                  {link.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
