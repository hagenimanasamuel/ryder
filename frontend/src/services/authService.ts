import type { AppLocale } from '../i18n/index.ts';
import type { AuthUser } from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: 'PASSENGER' | 'DRIVER';
  preferredLocale: AppLocale;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResult {
  requested: boolean;
  resetToken?: string;
  resetUrl?: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  phone?: string | null;
  preferredLocale?: AppLocale;
  universityOrOrg?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  notes?: string | null;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthUser> {
    const { data } = await apiRequest<{ user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.user;
  },

  async login(payload: LoginPayload): Promise<AuthUser> {
    const { data } = await apiRequest<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.user;
  },

  async logout(): Promise<void> {
    await apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
    });
  },

  async requestPasswordReset(payload: ForgotPasswordPayload): Promise<ForgotPasswordResult> {
    const { data } = await apiRequest<ForgotPasswordResult>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<void> {
    await apiRequest<{ reset: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMe(): Promise<AuthUser> {
    const { data } = await apiRequest<{ user: AuthUser }>('/auth/me');
    return data.user;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<AuthUser> {
    const { data } = await apiRequest<{ user: AuthUser }>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data.user;
  },

  getGoogleAuthUrl(options?: {
    role?: 'PASSENGER' | 'DRIVER';
    locale?: AppLocale;
    from?: 'login' | 'register';
  }): string {
    const base =
      (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:4000/api';
    const url = new URL(`${base.replace(/\/+$/, '')}/auth/google`);
    if (options?.role) url.searchParams.set('role', options.role);
    if (options?.locale) url.searchParams.set('locale', options.locale);
    if (options?.from) url.searchParams.set('from', options.from);
    return url.toString();
  },
};
