import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService.ts';
import { ApiError } from '../services/apiClient.ts';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';
import { AuthShell } from '../components/auth/AuthShell.tsx';

export function ResetPasswordPage() {
  const { t } = useTranslation(['auth', 'common']);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const [serverError, setServerError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(!token);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const schema = z
    .object({
      password: z.string().min(8, t('auth:validation.passwordMin')),
      confirm: z.string().min(1, t('auth:validation.confirmRequired')),
    })
    .refine((values) => values.password === values.confirm, {
      message: t('auth:validation.passwordMismatch'),
      path: ['confirm'],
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
      await authService.resetPassword({ token, password: values.password });
      navigate('/login', { replace: true, state: { notice: t('auth:reset.success') } });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_RESET_TOKEN') {
        setInvalid(true);
        return;
      }
      setServerError(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  const backToLogin = (
    <Link
      to="/login"
      className="text-xs font-semibold text-ink/55 transition hover:text-ink"
    >
      {t('auth:forgot.backToLogin')}
    </Link>
  );

  if (invalid) {
    return (
      <AuthShell
        title={t('auth:reset.invalidTitle')}
        subtitle={t('auth:reset.invalidBody')}
        footer={backToLogin}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-100">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <Button
          size="lg"
          className="mt-6 w-full"
          onClick={() => navigate('/forgot-password', { replace: true })}
        >
          {t('auth:reset.requestNew')}
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t('auth:reset.title')}
      subtitle={t('auth:reset.subtitle')}
      footer={backToLogin}
    >
      {serverError ? (
        <Alert tone="danger" className="mb-5">
          {serverError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <FormField
          id="reset-password"
          label={t('auth:reset.password')}
          required
          error={errors.password?.message}
        >
          <div className="relative">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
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

        <FormField
          id="reset-confirm"
          label={t('auth:reset.confirm')}
          required
          error={errors.confirm?.message}
        >
          <div className="relative">
            <input
              id="reset-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              aria-invalid={Boolean(errors.confirm)}
              className="auth-input auth-input--trailing"
              {...register('confirm')}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((visible) => !visible)}
              aria-label={
                showConfirm ? t('auth:shared.hidePassword') : t('auth:shared.showPassword')
              }
              className="auth-password-toggle"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </FormField>

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1 w-full">
          {isSubmitting ? t('auth:reset.submitting') : t('auth:reset.submit')}
        </Button>
      </form>
    </AuthShell>
  );
}
