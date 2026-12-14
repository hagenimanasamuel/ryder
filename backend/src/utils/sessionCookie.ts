import type { CookieOptions } from 'express';
import { env } from '../config/env.js';

export function sessionCookieOptions(): CookieOptions {
  const isProduction = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    // Use 'none' for cross-origin cookies (required when frontend/backend are on different domains)
    // Use 'lax' for same-origin (local development)
    sameSite: isProduction ? 'none' : 'lax',
    secure: isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}
