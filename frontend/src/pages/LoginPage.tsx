import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiError } from '../services/apiClient.ts';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';
import { AuthShell } from '../components/auth/AuthShell.tsx';
import { GoogleAuthButton } from '../components/auth/GoogleAuthButton.tsx';

export function LoginPage() {
  const { t } = useTranslation(['auth', 'common']);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const state = location.state as { from?: string; notice?: string } | null;

  const oauthErrorCode = searchParams.get('error');
  const oauthErrorMessage =
    oauthErrorCode === 'google_not_configured'
      ? t('auth:shared.googleNotConfigured')
      : oauthErrorCode === 'google_cancelled'
        ? t('auth:shared.googleCancelled')
        : oauthErrorCode
          ? t('auth:shared.googleFailed')
          : null;

  const schema = z.object({
    email: z.string().trim().email(t('auth:validation.emailInvalid')),
    password: z.string().min(1, t('auth:validation.passwordMin')),
  });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const user = await login(values);
      const from = state?.from;
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'DRIVER') {
        navigate('/driver', { replace: true });
      } else if (user.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/search', { replace: true });
      }
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  const activeError = serverError || oauthErrorMessage;

  return (
    <AuthShell
      title={t('auth:login.title')}
      subtitle={t('auth:login.subtitle')}
      footer={
        <>
          {t('auth:login.noAccount')}{' '}
          <Link
            to="/register"
            className="font-semibold text-ink underline decoration-ink/20 underline-offset-4 transition hover:decoration-ink"
          >
            {t('auth:login.registerLink')}
          </Link>
        </>
      }
    >
      {state?.notice ? (
        <Alert tone="success" className="mb-5">
          {state.notice}
        </Alert>
      ) : null}

      {activeError ? (
        <Alert tone="danger" className="mb-5">
          {activeError}
        </Alert>
      ) : null}

      <div className="mb-5">
        <GoogleAuthButton from="login" />
      </div>

      <div className="relative mb-5 flex items-center justify-center">
        <div className="h-px w-full bg-black/[0.08]" aria-hidden="true" />
        <span className="bg-[#fafafa] px-3 text-xs font-medium uppercase tracking-wider text-ink/40">
          {t('auth:shared.orContinueWith')}
        </span>
        <div className="h-px w-full bg-black/[0.08]" aria-hidden="true" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <FormField
          id="login-email"
          label={t('auth:login.email')}
          required
          error={errors.email?.message}
        >
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            className="auth-input"
            {...register('email')}
          />
        </FormField>

        <FormField
          id="login-password"
          label={t('auth:login.password')}
          required
          error={errors.password?.message}
        >
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              aria-invalid={Boolean(errors.password)}
              className="auth-input auth-input--trailing"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={
                showPassword ? t('auth:shared.hidePassword') : t('auth:shared.showPassword')
              }
              className="auth-password-toggle"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </FormField>

        <div className="-mt-1 flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-ink/55 underline-offset-4 transition hover:text-ink hover:underline"
          >
            {t('auth:login.forgot')}
          </Link>
        </div>

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1 w-full">
          {isSubmitting ? t('auth:login.submitting') : t('auth:login.submit')}
        </Button>
      </form>
    </AuthShell>
  );
}
