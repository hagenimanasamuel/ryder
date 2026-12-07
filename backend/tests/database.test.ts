import { describe, expect, it } from 'vitest';
import { RWANDA_REFERENCE_LOCATIONS } from '../prisma/seed.js';
import { initializeDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';

describe('Database configuration and reference seed data', () => {
  it('defines INES-Ruhengeri as the default reference location with valid Rwanda coordinates', () => {
    const defaults = RWANDA_REFERENCE_LOCATIONS.filter((loc) => loc.isDefaultReference);
    expect(defaults).toHaveLength(1);
    expect(defaults[0].slug).toBe('ines-ruhengeri');
    expect(defaults[0].latitude).toBeCloseTo(-1.4998, 4);
    expect(defaults[0].longitude).toBeCloseTo(29.6088, 4);

    const slugs = new Set(RWANDA_REFERENCE_LOCATIONS.map((l) => l.slug));
    expect(slugs.size).toBe(RWANDA_REFERENCE_LOCATIONS.length);

    for (const loc of RWANDA_REFERENCE_LOCATIONS) {
      expect(loc.latitude).toBeGreaterThan(-3.0);
      expect(loc.latitude).toBeLessThan(-1.0);
      expect(loc.longitude).toBeGreaterThan(28.8);
      expect(loc.longitude).toBeLessThan(31.0);
    }
  });

  it('throws a clear error when DATABASE_URL is missing during initialization', async () => {
    const original = env.DATABASE_URL;
    env.DATABASE_URL = undefined;
    try {
      await expect(initializeDatabase()).rejects.toThrow(/DATABASE_URL is not configured/);
    } finally {
      env.DATABASE_URL = original;
    }
  });
});
