import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Locale, UserRole } from '@prisma/client';
import { env } from '../../config/env.js';
import { userRepository } from '../users/users.repository.js';
import { AppError } from '../../utils/appError.js';
import { signAuthToken } from '../../utils/jwt.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { passwordFingerprint, signPasswordResetToken, verifyPasswordResetToken } from '../../utils/passwordReset.js';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from './auth.dto.js';

interface GoogleStatePayload {
  role: 'PASSENGER' | 'DRIVER';
  preferredLocale: Locale;
  from: 'login' | 'register';
  nonce: string;
}

export function getPrimaryFrontendUrl(): string {
  const raw = env.FRONTEND_URL || env.CORS_ORIGIN.split(',')[0]?.trim() || 'http://localhost:5173';
  return raw.replace(/\/+$/, '');
}

export function resolveGoogleRedirectUri(protocol?: string, host?: string): string {
  if (env.GOOGLE_REDIRECT_URI) {
    return env.GOOGLE_REDIRECT_URI;
  }
  if (host) {
    return `${protocol || 'http'}://${host}/api/auth/google/callback`;
  }
  return `http://localhost:${env.PORT}/api/auth/google/callback`;
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await userRepository.findByEmailForAuth(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await userRepository.createUser({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phone: input.phone || null,
      role: input.role,
      preferredLocale: input.preferredLocale,
    });

    const token = signAuthToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    return { user, token };
  },

  async login(input: LoginInput) {
    const record = await userRepository.findByEmailForAuth(input.email);
    if (!record) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const passwordMatches = await verifyPassword(input.password, record.passwordHash);
    if (!passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    if (record.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is suspended or deactivated');
    }

    const { passwordHash: _ignored, ...safeUser } = record;
    const token = signAuthToken({
      sub: safeUser.id,
      role: safeUser.role,
      email: safeUser.email,
    });

    return { user: safeUser, token };
  },

  async getCurrentUser(userId: string) {
    const user = await userRepository.findSafeById(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found');
    }
    return user;
  },

  async updateProfile(userId: string, input: UpdateProfileInput) {
    return userRepository.updateProfile(userId, input);
  },

  /** Always resolves without revealing whether the email exists. */
  async requestPasswordReset(input: ForgotPasswordInput) {
    const record = await userRepository.findByEmailForAuth(input.email);
    if (!record) return null;

    if (record.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is suspended or deactivated');
    }

    return signPasswordResetToken(record);
  },

  async resetPassword(input: ResetPasswordInput) {
    const payload = verifyPasswordResetToken(input.token);
    const record = await userRepository.findByIdForAuth(payload.userId);

    if (!record || passwordFingerprint(record.passwordHash) !== payload.fingerprint) {
      throw new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');
    }

    if (record.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is suspended or deactivated');
    }

    const passwordHash = await hashPassword(input.password);
    await userRepository.updatePassword(record.id, passwordHash);

    return { reset: true };
  },

  getGoogleAuthUrl(params: {
    role?: UserRole;
    preferredLocale?: Locale;
    from?: 'login' | 'register';
    redirectUri: string;
  }): string | null {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      return null;
    }

    const safeRole: 'PASSENGER' | 'DRIVER' =
      params.role === 'DRIVER' ? 'DRIVER' : 'PASSENGER';
    const safeLocale: Locale =
      params.preferredLocale && ['en', 'rw', 'ar'].includes(params.preferredLocale)
        ? params.preferredLocale
        : 'en';
    const safeFrom: 'login' | 'register' = params.from === 'register' ? 'register' : 'login';

    const state = jwt.sign(
      {
        role: safeRole,
        preferredLocale: safeLocale,
        from: safeFrom,
        nonce: crypto.randomUUID(),
      } satisfies GoogleStatePayload,
      env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
    url.searchParams.set('redirect_uri', params.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('access_type', 'online');
    url.searchParams.set('prompt', 'select_account');
    url.searchParams.set('state', state);
    return url.toString();
  },

  async handleGoogleCallback(params: {
    code: string;
    state?: string;
    redirectUri: string;
  }) {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      throw new AppError(503, 'GOOGLE_NOT_CONFIGURED', 'Google sign-in is not configured');
    }

    let role: 'PASSENGER' | 'DRIVER' = 'PASSENGER';
    let preferredLocale: Locale = 'en';

    if (params.state) {
      try {
        const decoded = jwt.verify(params.state, env.JWT_SECRET) as Partial<GoogleStatePayload>;
        if (decoded.role === 'DRIVER' || decoded.role === 'PASSENGER') {
          role = decoded.role;
        }
        if (decoded.preferredLocale && ['en', 'rw', 'ar'].includes(decoded.preferredLocale)) {
          preferredLocale = decoded.preferredLocale;
        }
      } catch {
        throw new AppError(400, 'INVALID_OAUTH_STATE', 'Invalid or expired Google sign-in state');
      }
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: params.code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: params.redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      throw new AppError(401, 'GOOGLE_TOKEN_EXCHANGE_FAILED', 'Failed to verify Google sign-in');
    }

    const tokenData = (await tokenResponse.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new AppError(401, 'GOOGLE_TOKEN_MISSING', 'Google access token missing');
    }

    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userInfoResponse.ok) {
      throw new AppError(401, 'GOOGLE_PROFILE_FAILED', 'Failed to fetch Google profile');
    }

    const profile = (await userInfoResponse.json()) as {
      email?: string;
      verified_email?: boolean;
      name?: string;
      given_name?: string;
      family_name?: string;
      picture?: string;
    };

    const email = profile.email?.trim().toLowerCase();
    if (!email) {
      throw new AppError(400, 'GOOGLE_EMAIL_MISSING', 'Google account has no email address');
    }

    const fallbackName = [profile.given_name, profile.family_name].filter(Boolean).join(' ').trim();
    const googleName = (profile.name || fallbackName || email.split('@')[0] || 'Ryder User').trim();
    const googlePicture = profile.picture?.trim() || null;

    const existing = await userRepository.findByEmailForAuth(email);
    if (existing) {
      if (existing.status !== 'ACTIVE') {
        throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is suspended or deactivated');
      }
      const { passwordHash: _ignored, ...safeUser } = existing;
      const needsAvatar = Boolean(googlePicture && safeUser.avatarUrl !== googlePicture);
      const needsName = Boolean(googleName && !safeUser.fullName);
      const updatedUser =
        needsAvatar || needsName
          ? await userRepository.updateGoogleProfile(safeUser.id, {
              ...(needsName ? { fullName: googleName } : {}),
              ...(needsAvatar ? { avatarUrl: googlePicture } : {}),
            })
          : safeUser;

      const token = signAuthToken({
        sub: updatedUser.id,
        role: updatedUser.role,
        email: updatedUser.email,
      });
      return { user: updatedUser, token };
    }

    const randomPasswordHash = await hashPassword(crypto.randomBytes(32).toString('hex'));

    const user = await userRepository.createUser({
      email,
      passwordHash: randomPasswordHash,
      fullName: googleName,
      avatarUrl: googlePicture,
      phone: null,
      role,
      preferredLocale,
    });

    const token = signAuthToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    return { user, token };
  },
};
