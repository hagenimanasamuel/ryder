import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { authService, type ForgotPasswordResult } from '../services/authService.ts';
import { ApiError } from '../services/apiClient.ts';
import { SUPPORT_EMAIL } from '../config/support.ts';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';
import { AuthShell } from '../components/auth/AuthShell.tsx';

export function ForgotPasswordPage() {
  const { t } = useTranslation(['auth', 'common']);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [result, setResult] = useState<ForgotPasswordResult | null>(null);

  const schema = z.object({
    email: z.string().trim().email(t('auth:validation.emailInvalid')),
  });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const response = await authService.requestPasswordReset(values);
      setResult(response);
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  const resetPath = (() => {
    if (!result?.resetUrl) return null;
    try {
      const url = new URL(result.resetUrl);
      return `${url.pathname}${url.search}`;
    } catch {
      return null;
    }
  })();

  const backToLogin = (
    <Link
      to="/login"
      className="inline-flex items-center gap-1.5 font-semibold text-ink underline decoration-ink/20 underline-offset-4 transition hover:decoration-ink"
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
      {t('auth:forgot.backToLogin')}
    </Link>
  );

  if (result) {
    return (
      <AuthShell
        title={t('auth:forgot.sentTitle')}
        subtitle={t('auth:forgot.sentBody', { email: getValues('email') })}
        footer={backToLogin}
      >
        {resetPath ? (
          <>
            <Alert tone="info" className="mb-4">
              <span className="font-semibold">{t('auth:forgot.devTitle')}</span>
              <p className="mt-1 text-xs leading-relaxed opacity-90">
                {t('auth:forgot.devBody')}
              </p>
            </Alert>
            <Button
              size="lg"
              className="w-full"
              onClick={() => navigate(resetPath, { replace: true })}
            >
              {t('auth:forgot.continue')}
            </Button>
          </>
        ) : (
          <p className="text-sm leading-relaxed text-ink/55">{t('auth:forgot.support')}</p>
        )}
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t('auth:forgot.title')}
      subtitle={t('auth:forgot.subtitle')}
      footer={
        <>
          {t('auth:forgot.support')}{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold text-ink underline decoration-ink/20 underline-offset-4 transition hover:decoration-ink"
          >
            {SUPPORT_EMAIL}
          </a>
        </>
      }
    >
      {serverError ? (
        <Alert tone="danger" className="mb-5">
          {serverError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <FormField
          id="forgot-email"
          label={t('auth:forgot.email')}
          required
          error={errors.email?.message}
        >
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            className="auth-input"
            {...register('email')}
          />
        </FormField>

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1 w-full">
          {isSubmitting ? t('auth:forgot.submitting') : t('auth:forgot.submit')}
        </Button>

        <div className="text-center">{backToLogin}</div>
      </form>
    </AuthShell>
  );
}
