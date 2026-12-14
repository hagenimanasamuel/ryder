import type { Request } from 'express';
import type { AccountStatus, UserRole } from '@prisma/client';
import type { Action } from 'routing-controllers';
import { env } from '../config/env.js';
import { prisma } from '../config/database.js';
import { AppError } from '../utils/appError.js';
import { verifyAuthToken } from '../utils/jwt.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
    requestId?: string;
  }
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) return bearer;
  }
  const cookieToken = req.cookies?.[env.COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  // Browser EventSource cannot attach custom Authorization headers when Safari blocks third-party cookies.
  if (req.method === 'GET' && req.originalUrl.startsWith('/api/events')) {
    const queryToken = req.query?.token;
    if (typeof queryToken === 'string' && queryToken.trim().length > 0) {
      return queryToken.trim();
    }
  }
  return null;
}

/**
 * Resolves the caller from the session cookie or Bearer token.
 *
 * Throws `AppError` for a bad token so the client keeps the specific error
 * codes it had before (INVALID_TOKEN / UNAUTHORIZED / ACCOUNT_INACTIVE).
 */
export async function resolveRequestUser(req: Request): Promise<AuthenticatedUser> {
  const token = extractToken(req);
  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Session has expired or is invalid');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, role: true, status: true },
  });

  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'User account not found');
  }

  if (user.status !== 'ACTIVE') {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is suspended or deactivated');
  }

  return user;
}

/**
 * `@Authorized()` calls this. With no roles it only requires a valid session;
 * with roles it also checks the account role.
 */
export function createAuthorizationChecker() {
  return async (action: Action, roles: string[]): Promise<boolean> => {
    const user = await resolveRequestUser(action.request as Request);

    if (roles.length > 0 && !roles.includes(user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action');
    }

    (action.request as Request).user = user;
    return true;
  };
}

/** `@CurrentUser()` calls this; the checker above already loaded the user. */
export function createCurrentUserChecker() {
  return async (action: Action): Promise<AuthenticatedUser> => {
    const req = action.request as Request;
    if (req.user) return req.user;
    const user = await resolveRequestUser(req);
    req.user = user;
    return user;
  };
}
