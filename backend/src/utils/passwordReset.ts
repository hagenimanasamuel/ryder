import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './appError.js';

const RESET_PURPOSE = 'password-reset';
const RESET_TTL = '30m';

/** Short fingerprint so a reset link stops working once the password changes. */
export function passwordFingerprint(passwordHash: string) {
  return createHash('sha256').update(passwordHash).digest('hex').slice(0, 24);
}

export function signPasswordResetToken(user: { id: string; passwordHash: string }) {
  return jwt.sign(
    {
      sub: user.id,
      purpose: RESET_PURPOSE,
      pwf: passwordFingerprint(user.passwordHash),
    },
    env.JWT_SECRET,
    { expiresIn: RESET_TTL }
  );
}

export function verifyPasswordResetToken(token: string) {
  let decoded: string | jwt.JwtPayload;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');
  }

  if (
    typeof decoded === 'string' ||
    decoded.purpose !== RESET_PURPOSE ||
    !decoded.sub ||
    !decoded.pwf
  ) {
    throw new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');
  }

  return {
    userId: String(decoded.sub),
    fingerprint: String(decoded.pwf),
  };
}

export function buildPasswordResetUrl(token: string) {
  const origin = env.CORS_ORIGIN.split(',')[0]?.trim() || 'http://localhost:5173';
  return `${origin.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`;
}
