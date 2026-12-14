import type { CorsOptions } from 'cors';
import { env } from './env.js';

function normalizeOriginRule(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '*') return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed.toLowerCase();
  return `https://${trimmed.toLowerCase()}`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
}

function matchesRule(origin: string, rule: string): boolean {
  if (rule === '*') return true;
  if (!rule.includes('*')) return origin === rule;
  const pattern = `^${rule.split('*').map(escapeRegex).join('[^/]+')}$`;
  return new RegExp(pattern, 'i').test(origin);
}

export function buildAllowedOriginRules(
  corsOriginRaw: string = env.CORS_ORIGIN,
  frontendUrlRaw: string | undefined = env.FRONTEND_URL
): string[] {
  const entries = [
    ...corsOriginRaw.split(','),
    ...(frontendUrlRaw ? frontendUrlRaw.split(',') : []),
  ]
    .map(normalizeOriginRule)
    .filter(Boolean);

  return Array.from(new Set(entries));
}

export function isOriginAllowed(
  origin: string | undefined,
  rules: string[] = buildAllowedOriginRules(),
  nodeEnv: string = env.NODE_ENV
): boolean {
  // Non-browser callers (mobile app, webhooks, server-to-server health checks) omit Origin.
  if (!origin) return true;

  const normalized = origin.trim().replace(/\/+$/, '').toLowerCase();
  if (rules.some((rule) => matchesRule(normalized, rule))) {
    return true;
  }

  if (nodeEnv !== 'production') {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
      return true;
    }
  }

  return false;
}

export function createCorsOptions(): CorsOptions {
  const rules = buildAllowedOriginRules();

  return {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin, rules)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    exposedHeaders: ['X-Request-Id'],
    optionsSuccessStatus: 204,
    maxAge: 86_400,
  };
}
