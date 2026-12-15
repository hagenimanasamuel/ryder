import type { AppLocale } from '../i18n/index.ts';

const LOCALE_TO_INTL: Record<AppLocale, string> = {
  en: 'en-RW',
  rw: 'rw-RW',
  ar: 'ar-EG',
};

export function formatRwf(amount: number, locale: AppLocale): string {
  const intlLocale = LOCALE_TO_INTL[locale] ?? 'en-RW';
  try {
    return new Intl.NumberFormat(intlLocale, {
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return String(amount);
  }
}

export function formatKigaliDateTime(isoDate: string | Date, locale: AppLocale): string {
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  const intlLocale = LOCALE_TO_INTL[locale] ?? 'en-RW';
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      timeZone: 'Africa/Kigali',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function formatKigaliDate(isoDate: string | Date, locale: AppLocale): string {
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  const intlLocale = LOCALE_TO_INTL[locale] ?? 'en-RW';
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      timeZone: 'Africa/Kigali',
      dateStyle: 'medium',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function firstNameOnly(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return '';
  return trimmed.split(/\s+/)[0] || trimmed;
}

export function sanitizePhoneInput(value: string): string {
  const hasLeadingPlus = value.startsWith('+');
  const cleaned = value.replace(/[^\d\s]/g, '');
  return hasLeadingPlus ? `+${cleaned}` : cleaned;
}
