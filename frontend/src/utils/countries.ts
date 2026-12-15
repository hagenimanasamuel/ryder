import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';
import type { SelectOption } from '../components/ui/Select.tsx';

const displayNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

function getCountryName(code: CountryCode): string {
  try {
    return displayNames?.of(code) || code;
  } catch {
    return code;
  }
}

export const ALL_COUNTRY_OPTIONS: SelectOption[] = (() => {
  const countries = getCountries();
  const mapped = countries.map((code) => {
    const callingCode = getCountryCallingCode(code);
    const name = getCountryName(code);
    return {
      value: code,
      label: `${code} +${callingCode}`,
      description: name,
      keywords: `${name} ${code} +${callingCode}`,
    };
  });

  // Put Rwanda first, then sort the rest alphabetically by country name
  return mapped.sort((a, b) => {
    if (a.value === 'RW') return -1;
    if (b.value === 'RW') return 1;
    return (a.description || '').localeCompare(b.description || '');
  });
})();

export function isValidPhoneNumberForCountry(rawPhone: string, country: CountryCode): boolean {
  const trimmed = rawPhone.trim();
  if (!trimmed) return true; // optional field when empty
  const parsed = parsePhoneNumberFromString(trimmed, country);
  return Boolean(parsed && parsed.isValid());
}

export function formatPhoneToE164(rawPhone: string, country: CountryCode): string | undefined {
  const trimmed = rawPhone.trim();
  if (!trimmed) return undefined;
  const parsed = parsePhoneNumberFromString(trimmed, country);
  if (parsed && parsed.isValid()) {
    return parsed.number;
  }
  const callingCode = getCountryCallingCode(country);
  return `+${callingCode} ${trimmed}`;
}
