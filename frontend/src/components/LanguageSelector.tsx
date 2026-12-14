import type { AppLocale } from '../i18n/index.ts';

interface LanguageSelectorProps {
  onLocaleChange?: (locale: AppLocale) => void;
  variant?: 'dark' | 'light';
}

export function LanguageSelector(_props: LanguageSelectorProps) {
  return null;
}
