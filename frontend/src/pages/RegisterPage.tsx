import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiError } from '../services/apiClient.ts';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';
import type { AppLocale } from '../i18n/index.ts';

export function RegisterPage() {
  const { t, i18n } = useTranslation(['auth', 'common']);
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = z.object({
    fullName: z.string().trim().min(2, t('auth:validation.nameRequired')),
    email: z.string().trim().email(t('auth:validation.emailInvalid')),
    phone: z.string().trim().optional(),
    password: z.string().min(8, t('auth:validation.passwordMin')),
    role: z.enum(['PASSENGER', 'DRIVER']),
    preferredLocale: z.enum(['en', 'rw', 'ar']),
  });

  type FormValues = z.infer<typeof schema>;

  const initialLocale = (
    ['en', 'rw', 'ar'].includes(i18n.language) ? i18n.language : 'en'
  ) as AppLocale;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      role: 'PASSENGER',
      preferredLocale: initialLocale,
    },
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const user = await registerAccount({
        ...values,
        phone: values.phone || undefined,
      });
      navigate(user.role === 'DRIVER' ? '/driver' : '/', { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="ryder-panel p-6">
        <h1 className="text-xl font-semibold text-[var(--color-text)]">
          {t('auth:register.title')}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">{t('auth:register.subtitle')}</p>

        {serverError ? (
          <Alert tone="danger" className="mt-4">
            {serverError}
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4" noValidate>
          <FormField
            id="reg-full-name"
            label={t('auth:register.fullName')}
            error={errors.fullName?.message}
          >
            <input
              id="reg-full-name"
              type="text"
              autoComplete="name"
              className="ryder-input"
              {...register('fullName')}
            />
          </FormField>

          <FormField id="reg-email" label={t('auth:register.email')} error={errors.email?.message}>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              className="ryder-input"
              {...register('email')}
            />
          </FormField>

          <FormField id="reg-phone" label={t('auth:register.phone')} error={errors.phone?.message}>
            <input
              id="reg-phone"
              type="tel"
              placeholder="+250780000000"
              className="ryder-input"
              {...register('phone')}
            />
          </FormField>

          <FormField
            id="reg-password"
            label={t('auth:register.password')}
            error={errors.password?.message}
          >
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              className="ryder-input"
              {...register('password')}
            />
          </FormField>

          <FormField id="reg-role" label={t('auth:register.roleLabel')}>
            <select id="reg-role" className="ryder-input" {...register('role')}>
              <option value="PASSENGER">{t('auth:register.rolePassenger')}</option>
              <option value="DRIVER">{t('auth:register.roleDriver')}</option>
            </select>
          </FormField>

          <FormField id="reg-locale" label={t('auth:register.preferredLocale')}>
            <select id="reg-locale" className="ryder-input" {...register('preferredLocale')}>
              <option value="en">{t('common:language.en')}</option>
              <option value="rw">{t('common:language.rw')}</option>
              <option value="ar">{t('common:language.ar')}</option>
            </select>
          </FormField>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? t('auth:register.submitting') : t('auth:register.submit')}
          </Button>
        </form>

        <p className="mt-5 text-sm text-[var(--color-muted)]">
          {t('auth:register.hasAccount')}{' '}
          <Link to="/login" className="font-medium text-[var(--color-brand)] underline">
            {t('auth:register.loginLink')}
          </Link>
        </p>
      </div>
    </div>
  );
}
