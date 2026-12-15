import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { Button } from '../components/ui/Button.tsx';
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_TEL,
  SUPPORT_WHATSAPP_URL,
} from '../config/support.ts';

type StaticKind = 'about' | 'help' | 'privacy' | 'terms' | 'notFound';

export function StaticPage({ kind }: { kind: StaticKind }) {
  const { t } = useTranslation('common');

  if (kind === 'notFound') {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">
          {t('errors.notFoundTitle')}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">{t('errors.notFoundMessage')}</p>
        <div className="mt-6">
          <Link to="/search">
            <Button>{t('errors.backHome')}</Button>
          </Link>
        </div>
      </div>
    );
  }

  const titleKey = `static.${kind}Title` as const;
  const bodyKey = `static.${kind}Body` as const;

  const contactLinks = [
    {
      href: `mailto:${SUPPORT_EMAIL}`,
      icon: Mail,
      label: 'Email',
      value: SUPPORT_EMAIL,
      external: false,
    },
    {
      href: `tel:${SUPPORT_PHONE_TEL}`,
      icon: Phone,
      label: 'Call',
      value: SUPPORT_PHONE_DISPLAY,
      external: false,
    },
    {
      href: SUPPORT_WHATSAPP_URL,
      icon: MessageCircle,
      label: 'WhatsApp',
      value: 'Chat with us',
      external: true,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="ryder-panel p-6 sm:p-8">
        <h1 className="text-xl font-semibold text-[var(--color-text)]">{t(titleKey)}</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">{t(bodyKey)}</p>

        {kind === 'help' ? (
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {contactLinks.map(({ href, icon: Icon, label, value, external }) => (
              <a
                key={label}
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="rounded-2xl border border-black/[0.06] bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-soft"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-sky-50 text-sky-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="mt-3 block text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/40">
                  {label}
                </span>
                <span className="mt-1 block text-sm font-medium text-[var(--color-text)]">
                  {value}
                </span>
              </a>
            ))}
          </div>
        ) : null}

        <div className="mt-6">
          <Link to="/search" className="text-sm font-medium text-[var(--color-brand)] underline">
            {t('errors.backHome')}
          </Link>
        </div>
      </div>
    </div>
  );
}
