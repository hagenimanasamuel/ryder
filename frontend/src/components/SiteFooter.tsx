import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_TEL,
  SUPPORT_WHATSAPP_URL,
} from '../config/support.ts';

// Swap these for the live Ryder store listings once the mobile apps ship.
const APP_STORE_URL = 'https://apps.apple.com/';
const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps';

export function SiteFooter() {
  const { t } = useTranslation('common');
  const year = new Date().getFullYear();

  const columns = [
    {
      title: t('footer.ride'),
      links: [
        { to: '/search', label: t('nav.discover') },
        { to: '/bookings', label: t('nav.myBookings') },
        { to: '/messages', label: t('nav.messages') },
      ],
    },
    {
      title: t('footer.account'),
      links: [
        { to: '/profile', label: t('nav.profile') },
        { to: '/login', label: t('nav.login') },
        { to: '/register', label: t('nav.register') },
      ],
    },
    {
      title: t('footer.company'),
      links: [
        { to: '/about', label: t('nav.about') },
        { to: '/help', label: t('nav.help') },
        { to: '/privacy', label: t('nav.privacy') },
        { to: '/terms', label: t('nav.terms') },
      ],
    },
  ];

  return (
    <footer className="footer-sky relative mt-auto overflow-hidden text-[var(--color-ink)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-44 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-white/60 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Link to="/" className="inline-flex items-center" aria-label="Ryder home">
              <BrandLogo variant="transparent" size="footer" alt="" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink/65">{t('footer.tagline')}</p>

            <div className="mt-6 space-y-2.5 text-sm">
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="flex items-center gap-2.5 text-ink/70 transition hover:text-ink"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white/70 text-ink/55 ring-1 ring-black/[0.05]">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {SUPPORT_EMAIL}
              </a>
              <a
                href={`tel:${SUPPORT_PHONE_TEL}`}
                className="flex items-center gap-2.5 text-ink/70 transition hover:text-ink"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white/70 text-ink/55 ring-1 ring-black/[0.05]">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {SUPPORT_PHONE_DISPLAY}
              </a>
              <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-ink/70 transition hover:text-ink"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white/70 text-[#128c4a] ring-1 ring-black/[0.05]">
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                WhatsApp
              </a>
            </div>

            <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/45">
              {t('footer.download')}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Download on the App Store"
                className="rounded-lg ring-1 ring-ink/10 transition hover:ring-ink/35"
              >
                <img
                  src="/assets/store/appstore.svg"
                  alt="Download on the App Store"
                  className="h-11 w-auto"
                  width={180}
                  height={60}
                />
              </a>
              <a
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Get it on Google Play"
                className="rounded-lg ring-1 ring-ink/10 transition hover:ring-ink/35"
              >
                <img
                  src="/assets/store/googleplay.svg"
                  alt="Get it on Google Play"
                  className="h-11 w-auto"
                  width={203}
                  height={60}
                />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/45">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className="text-sm text-ink/70 underline-offset-4 transition hover:text-ink hover:underline"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div aria-hidden="true" className="mt-16 select-none">
          <p className="text-center text-[clamp(3rem,13vw,9rem)] font-semibold leading-[0.8] tracking-[-0.06em] text-[#16284d]/[0.06]">
            Ryder<span className="text-sky-600/25">.</span>
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-4 text-xs text-ink/50 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.copyright', { year })}</p>
          <nav className="flex flex-wrap items-center gap-4" aria-label="Legal">
            <Link to="/privacy" className="transition hover:text-ink">
              {t('nav.privacy')}
            </Link>
            <Link to="/terms" className="transition hover:text-ink">
              {t('nav.terms')}
            </Link>
            <Link to="/help" className="transition hover:text-ink">
              {t('nav.help')}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
