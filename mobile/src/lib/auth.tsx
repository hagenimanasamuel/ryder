import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthUser } from '../types';
import { apiRequest, setAuthToken } from './api';
import { tokenStorage } from './storage';

interface AuthState {
  user: AuthUser | null;
  ready: boolean;
  busy: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const { data } = await apiRequest<{ user: AuthUser }>('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const token = await tokenStorage.get();
      if (token) {
        setAuthToken(token);
        await refresh();
      }
      setReady(true);
    })();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await apiRequest<{ user: AuthUser; token: string }>('/auth/mobile/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      });
      setAuthToken(data.token);
      await tokenStorage.set(data.token);
      setUser(data.user);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you in.');
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setBusy(true);
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      /* the local session is cleared anyway */
    }
    setAuthToken(null);
    await tokenStorage.set(null);
    setUser(null);
    setBusy(false);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      ready,
      busy,
      error,
      login,
      logout,
      refresh,
      clearError: () => setError(null),
    }),
    [user, ready, busy, error, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
