import type { CookieOptions } from 'express';
import { env } from '../config/env.js';

export function sessionCookieOptions(): CookieOptions {
  const isProduction = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    // Use 'none' + CHIPS partitioned cookies for cross-origin frontend/backend deployments
    sameSite: isProduction ? 'none' : 'lax',
    secure: isProduction,
    partitioned: isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}
