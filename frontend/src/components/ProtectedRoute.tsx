import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.tsx';
import type { UserRole } from '../types/api.ts';
import { Alert } from './ui/Alert.tsx';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const { t } = useTranslation('common');

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-sm text-[var(--color-muted)]">
        {t('actions.loading')}
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <Alert tone="danger">{t('errors.forbidden')}</Alert>
      </div>
    );
  }

  return <>{children}</>;
}
