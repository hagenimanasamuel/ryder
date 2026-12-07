import i18n from './index.ts';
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

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

function collectValues(obj: Record<string, unknown>): string[] {
  const values: string[] = [];
  for (const v of Object.values(obj)) {
    if (typeof v === 'string') {
      values.push(v);
    } else if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      values.push(...collectValues(v as Record<string, unknown>));
    }
  }
  return values;
}

const NAMESPACES = [
  ['common', enCommon, rwCommon, arCommon],
  ['auth', enAuth, rwAuth, arAuth],
  ['rides', enRides, rwRides, arRides],
  ['bookings', enBookings, rwBookings, arBookings],
  ['driver', enDriver, rwDriver, arDriver],
  ['admin', enAdmin, rwAdmin, arAdmin],
] as const;

describe('Internationalization completeness and RTL rules', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('has identical translation keys across en, rw, and ar for all namespaces', () => {
    for (const [ns, enNs, rwNs, arNs] of NAMESPACES) {
      const enKeys = collectKeys(enNs).sort();
      const rwKeys = collectKeys(rwNs).sort();
      const arKeys = collectKeys(arNs).sort();

      expect(rwKeys, `${ns} rw keys mismatch`).toEqual(enKeys);
      expect(arKeys, `${ns} ar keys mismatch`).toEqual(enKeys);
    }
  });

  it('preserves Ryder brand name and avoids em dashes in all translation strings', () => {
    expect(enCommon.brandName).toBe('Ryder');
    expect(rwCommon.brandName).toBe('Ryder');
    expect(arCommon.brandName).toBe('Ryder');

    for (const [ns, enNs, rwNs, arNs] of NAMESPACES) {
      for (const value of [...collectValues(enNs), ...collectValues(rwNs), ...collectValues(arNs)]) {
        expect(value, `Em dash found in ${ns}: ${value}`).not.toContain('—');
      }
    }
  });

  it('updates document dir and lang attributes on locale changes', async () => {
    await i18n.changeLanguage('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');

    await i18n.changeLanguage('rw');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('rw');

    await i18n.changeLanguage('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });
});
