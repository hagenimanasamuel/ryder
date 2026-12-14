import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from './locales/en/common.json';
import enAuth from './locales/en/auth.json';
import enRides from './locales/en/rides.json';
import enBookings from './locales/en/bookings.json';
import enDriver from './locales/en/driver.json';
import enAdmin from './locales/en/admin.json';

export const SUPPORTED_LOCALES = ['en'] as const;
export type AppLocale = 'en' | 'rw' | 'ar';

export function isSupportedLocale(value: string | null | undefined): value is AppLocale {
  return value === 'en';
}

export function getInitialLocale(): AppLocale {
  return 'en';
}

export function applyDocumentDirection(_locale: AppLocale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  }
}

const initialLocale: AppLocale = 'en';

void i18n.use(initReactI18next).init({
  lng: initialLocale,
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'auth', 'rides', 'bookings', 'driver', 'admin'],
  resources: {
    en: {
      common: enCommon,
      auth: enAuth,
      rides: enRides,
      bookings: enBookings,
      driver: enDriver,
      admin: enAdmin,
    },
  },
  interpolation: {
    escapeValue: false,
  },
});

applyDocumentDirection(initialLocale);

export default i18n;
