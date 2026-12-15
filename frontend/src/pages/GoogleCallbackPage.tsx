import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.tsx';
import { setStoredAuthToken } from '../services/apiClient.ts';
import { AuthShell } from '../components/auth/AuthShell.tsx';
import { Loader } from '../components/ui/Loader.tsx';

export function GoogleCallbackPage() {
  const { t } = useTranslation('auth');
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    let active = true;

    const complete = async () => {
      const error = searchParams.get('error');
      if (error) {
        navigate(`/login?error=${encodeURIComponent(error)}`, { replace: true });
        return;
      }

      if (typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const hashToken = hashParams.get('token');
        if (hashToken) {
          setStoredAuthToken(hashToken);
          window.history.replaceState(
            null,
            '',
            `${window.location.pathname}${window.location.search}`
          );
        }
      }

      const user = await refreshUser();
      if (!active) return;

      if (!user) {
        navigate('/login?error=google_failed', { replace: true });
        return;
      }

      if (user.preferredLocale) {
        // Keep locale synced after Google login
      }

      if (user.role === 'DRIVER') {
        navigate('/driver', { replace: true });
      } else if (user.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/search', { replace: true });
      }
    };

    void complete();
    return () => {
      active = false;
    };
  }, [navigate, refreshUser, searchParams]);

  return (
    <AuthShell title={t('login.title')} subtitle={t('shared.googleCompleting')}>
      <div className="flex flex-col items-center justify-center py-10">
        <Loader label={t('shared.googleCompleting')} />
      </div>
    </AuthShell>
  );
}
