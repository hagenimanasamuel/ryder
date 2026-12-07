import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button.tsx';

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
          <Link to="/">
            <Button>{t('errors.backHome')}</Button>
          </Link>
        </div>
      </div>
    );
  }

  const titleKey = `static.${kind}Title` as const;
  const bodyKey = `static.${kind}Body` as const;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="ryder-panel p-6 sm:p-8">
        <h1 className="text-xl font-semibold text-[var(--color-text)]">{t(titleKey)}</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">{t(bodyKey)}</p>
        <div className="mt-6">
          <Link to="/" className="text-sm font-medium text-[var(--color-brand)] underline">
            {t('errors.backHome')}
          </Link>
        </div>
      </div>
    </div>
  );
}
