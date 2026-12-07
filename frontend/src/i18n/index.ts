import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from './locales/en/common.json';
import enAuth from './locales/en/auth.json';
import enRides from './locales/en/rides.json';
import enBookings from './locales/en/bookings.json';
import enDriver from './locales/en/driver.json';
import enAdmin from './locales/en/admin.json';

import rwCommon from './locales/rw/common.json';
import rwAuth from './locales/rw/auth.json';
import rwRides from './locales/rw/rides.json';
import rwBookings from './locales/rw/bookings.json';
import rwDriver from './locales/rw/driver.json';
import rwAdmin from './locales/rw/admin.json';

import arCommon from './locales/ar/common.json';
import arAuth from './locales/ar/auth.json';
import arRides from './locales/ar/rides.json';
import arBookings from './locales/ar/bookings.json';
import arDriver from './locales/ar/driver.json';
import arAdmin from './locales/ar/admin.json';

export const SUPPORTED_LOCALES = ['en', 'rw', 'ar'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

const LOCALE_STORAGE_KEY = 'ryder_locale';

export function isSupportedLocale(value: string | null | undefined): value is AppLocale {
  return value === 'en' || value === 'rw' || value === 'ar';
}

export function getInitialLocale(): AppLocale {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(saved)) {
      return saved;
    }
  }
  return 'en';
}

export function applyDocumentDirection(locale: AppLocale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }
}

const initialLocale = getInitialLocale();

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
    rw: {
      common: rwCommon,
      auth: rwAuth,
      rides: rwRides,
      bookings: rwBookings,
      driver: rwDriver,
      admin: rwAdmin,
    },
    ar: {
      common: arCommon,
      auth: arAuth,
      rides: arRides,
      bookings: arBookings,
      driver: arDriver,
      admin: arAdmin,
    },
  },
  interpolation: {
    escapeValue: false,
  },
});

applyDocumentDirection(initialLocale);

i18n.on('languageChanged', (lng) => {
  if (isSupportedLocale(lng)) {
    applyDocumentDirection(lng);
  }
});

export default i18n;
