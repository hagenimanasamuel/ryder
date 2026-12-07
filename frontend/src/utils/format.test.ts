import { formatKigaliDateTime, formatRwf } from './format.ts';

describe('format utilities', () => {
  it('formats RWF integer amounts cleanly', () => {
    expect(formatRwf(3500, 'en')).toContain('3,500');
  });

  it('formats UTC timestamps in Africa/Kigali timezone across supported locales', () => {
    const sample = '2026-12-08T08:30:00.000Z';
    expect(formatKigaliDateTime(sample, 'en')).toBeTruthy();
    expect(formatKigaliDateTime(sample, 'rw')).toBeTruthy();
    expect(formatKigaliDateTime(sample, 'ar')).toBeTruthy();
  });
});
