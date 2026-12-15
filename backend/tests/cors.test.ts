import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { buildAllowedOriginRules, isOriginAllowed } from '../src/config/cors.js';

describe('CORS origin matching and preflight headers', () => {
  const app = createApp();

  it('normalizes trailing slashes, bare hostnames, and wildcard subdomain rules', () => {
    const rules = buildAllowedOriginRules(
      'https://ryder-rw.onrender.com/, *.onrender.com, ryder.rw',
      'https://ryder-rw.onrender.com'
    );

    expect(isOriginAllowed('https://ryder-rw.onrender.com', rules, 'production')).toBe(true);
    expect(isOriginAllowed('https://ryder-rw-pr-12.onrender.com', rules, 'production')).toBe(true);
    expect(isOriginAllowed('https://ryder.rw', rules, 'production')).toBe(true);
    expect(isOriginAllowed('https://evil.example.com', rules, 'production')).toBe(false);
    expect(isOriginAllowed(undefined, rules, 'production')).toBe(true);
  });

  it('responds 204 to OPTIONS preflight with credentials and requested headers reflected', async () => {
    const res = await request(app)
      .options('/api/journeys')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set(
        'Access-Control-Request-Headers',
        'Content-Type, Authorization, Cache-Control, X-Requested-With'
      );

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-allow-headers']).toContain('Authorization');
    expect(res.headers['access-control-allow-headers']).toContain('Cache-Control');
  });
});
