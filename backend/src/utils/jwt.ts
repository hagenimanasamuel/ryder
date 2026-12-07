import jwt, { type SignOptions } from 'jsonwebtoken';
import type { UserRole } from '@prisma/client';
import { env } from '../config/env.js';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === 'string' || !decoded.sub || !decoded.role || !decoded.email) {
    throw new Error('Invalid token payload');
  }
  return {
    sub: String(decoded.sub),
    role: decoded.role as UserRole,
    email: String(decoded.email),
  };
}
