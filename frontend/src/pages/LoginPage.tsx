import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiError } from '../services/apiClient.ts';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';

export function LoginPage() {
  const { t } = useTranslation(['auth', 'common']);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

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
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const user = await login(values);
      const from = (location.state as { from?: string } | null)?.from;
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'DRIVER') {
        navigate('/driver', { replace: true });
      } else if (user.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="ryder-panel p-6">
        <h1 className="text-xl font-semibold text-[var(--color-text)]">{t('auth:login.title')}</h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">{t('auth:login.subtitle')}</p>

        {serverError ? (
          <Alert tone="danger" className="mt-4">
            {serverError}
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4" noValidate>
          <FormField id="login-email" label={t('auth:login.email')} error={errors.email?.message}>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="ryder-input"
              {...register('email')}
            />
          </FormField>

          <FormField
            id="login-password"
            label={t('auth:login.password')}
            error={errors.password?.message}
          >
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className="ryder-input"
              {...register('password')}
            />
          </FormField>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? t('auth:login.submitting') : t('auth:login.submit')}
          </Button>
        </form>

        <p className="mt-5 text-sm text-[var(--color-muted)]">
          {t('auth:login.noAccount')}{' '}
          <Link to="/register" className="font-medium text-[var(--color-brand)] underline">
            {t('auth:login.registerLink')}
          </Link>
        </p>
      </div>
    </div>
  );
}
