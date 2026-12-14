import type { Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { TIME } from '../constants/auth.js';
import { errorResponse } from '../utils/apiResponse.js';

const isTest = env.NODE_ENV === 'test';

function clientIp(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? 'unknown';
}

/** Key = IP + phone/email when the body has one, so one NAT does not lock everyone out. */
function identityKeyGenerator(req: Request): string {
  const ip = clientIp(req);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const identity = String(body.phone ?? body.email ?? '')
    .trim()
    .toLowerCase();
  return identity ? `${ip}:${identity}` : ip;
}

function limitReached(_req: Request, res: Response): void {
  res
    .status(429)
    .json(errorResponse('Too many requests. Please try again later.', 'RATE_LIMIT_EXCEEDED'));
}

const base = {
  standardHeaders: true as const,
  legacyHeaders: false as const,
  handler: limitReached,
};

/** Login: 10 attempts per 15 minutes per IP + email. */
export const authLoginRateLimit = rateLimit({
  ...base,
  windowMs: 15 * TIME.MINUTE,
  max: isTest ? 10_000 : 10,
  keyGenerator: identityKeyGenerator,
});

/** Registration: 6 accounts per hour per IP. */
export const authRegisterRateLimit = rateLimit({
  ...base,
  windowMs: TIME.HOUR,
  max: isTest ? 10_000 : 6,
  keyGenerator: (req) => clientIp(req),
});

/** Password reset request: 6 per 15 minutes per IP + email. */
export const passwordResetRateLimit = rateLimit({
  ...base,
  windowMs: 15 * TIME.MINUTE,
  max: isTest ? 10_000 : 6,
  keyGenerator: identityKeyGenerator,
});

/** Guest booking and other public writes: 30 per 10 minutes per IP. */
export const guestWriteRateLimit = rateLimit({
  ...base,
  windowMs: 10 * TIME.MINUTE,
  max: isTest ? 10_000 : 30,
  keyGenerator: (req) => clientIp(req),
});

/** Any authenticated write: 120 per minute per IP. */
export const writeRateLimit = rateLimit({
  ...base,
  windowMs: TIME.MINUTE,
  max: isTest ? 10_000 : 120,
  keyGenerator: (req) => clientIp(req),
});

/** Payment webhooks: 300 per minute per IP (the provider may burst). */
export const webhookRateLimit = rateLimit({
  ...base,
  windowMs: TIME.MINUTE,
  max: isTest ? 10_000 : 300,
  keyGenerator: (req) => clientIp(req),
});

function skipGlobalLimit(req: Request): boolean {
  const pathname = (req.originalUrl ?? req.url ?? '').split('?')[0] ?? '';
  return (
    pathname === '/api/health' ||
    pathname === '/api/health/ready' ||
    pathname.startsWith('/api/webhooks/')
  );
}

/** Blanket API ceiling: 300 requests per minute per IP. */
export const globalApiRateLimit = rateLimit({
  ...base,
  windowMs: TIME.MINUTE,
  max: isTest ? 10_000 : 300,
  keyGenerator: (req) => clientIp(req),
  skip: skipGlobalLimit,
});
