import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { authService } from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/auth.validator.js';

function sessionCookieOptions(): CookieOptions {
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

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const input = registerSchema.parse(req.body);
      const result = await authService.register(input);
      res.cookie(env.COOKIE_NAME, result.token, sessionCookieOptions());
      sendSuccess(res, { user: result.user }, 201);
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const input = loginSchema.parse(req.body);
      const result = await authService.login(input);
      res.cookie(env.COOKIE_NAME, result.token, sessionCookieOptions());
      sendSuccess(res, { user: result.user });
    } catch (err) {
      next(err);
    }
  },

  async logout(_req: Request, res: Response) {
    const isProduction = env.NODE_ENV === 'production';
    res.clearCookie(env.COOKIE_NAME, {
      httpOnly: true,
      sameSite: isProduction ? 'none' : 'lax',
      secure: isProduction,
      path: '/',
    });
    sendSuccess(res, { loggedOut: true });
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.getCurrentUser(req.user!.id);
      sendSuccess(res, { user });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const input = updateProfileSchema.parse(req.body);
      const user = await authService.updateProfile(req.user!.id, input);
      sendSuccess(res, { user });
    } catch (err) {
      next(err);
    }
  },
};
