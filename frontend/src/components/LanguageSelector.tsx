import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LOCALES, type AppLocale } from '../i18n/index.ts';

interface LanguageSelectorProps {
  onLocaleChange?: (locale: AppLocale) => void;
  variant?: 'dark' | 'light';
}

export function LanguageSelector({ onLocaleChange, variant = 'dark' }: LanguageSelectorProps) {
  const { i18n, t } = useTranslation('common');
  const current = (SUPPORTED_LOCALES.includes(i18n.language as AppLocale)
    ? i18n.language
    : 'en') as AppLocale;

  const handleChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextLocale = event.target.value as AppLocale;
    await i18n.changeLanguage(nextLocale);
    onLocaleChange?.(nextLocale);
  };

  const wrapperClass =
    variant === 'dark'
      ? 'inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs text-white'
      : 'inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-background)] px-2.5 py-1.5 text-xs text-[var(--color-text)]';

  return (
    <label className={wrapperClass}>
      <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="sr-only">{t('language.label')}</span>
      <select
        aria-label={t('language.label')}
        value={current}
        onChange={handleChange}
        className="bg-transparent text-inherit focus:outline-none cursor-pointer"
      >
        {SUPPORTED_LOCALES.map((loc) => (
          <option key={loc} value={loc} className="text-[var(--color-text)] bg-[var(--color-background)]">
            {t(`language.${loc}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
