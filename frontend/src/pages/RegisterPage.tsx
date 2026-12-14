import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from 'lucide-react';
import type { CountryCode } from 'libphonenumber-js';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiError } from '../services/apiClient.ts';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';
import { Select } from '../components/ui/Select.tsx';
import { AuthShell } from '../components/auth/AuthShell.tsx';
import { GoogleAuthButton } from '../components/auth/GoogleAuthButton.tsx';
import {
  ALL_COUNTRY_OPTIONS,
  formatPhoneToE164,
  isValidPhoneNumberForCountry,
} from '../utils/countries.ts';
import { sanitizePhoneInput } from '../utils/format.ts';
import type { AppLocale } from '../i18n/index.ts';

function PassengerIllustration({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 88 64"
      fill="none"
      className="h-14 w-20"
      aria-hidden="true"
    >
      <rect
        x="8"
        y="46"
        width="72"
        height="4"
        rx="2"
        fill={active ? '#16284d' : '#cbd5e1'}
        fillOpacity={active ? 0.16 : 0.6}
      />
      <path
        d="M22 46C22 38.268 28.268 32 36 32C43.732 32 50 38.268 50 46"
        fill={active ? '#0e0f12' : '#94a3b8'}
        fillOpacity={active ? 0.12 : 0.2}
        stroke={active ? '#0e0f12' : '#64748b'}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle
        cx="36"
        cy="21"
        r="7"
        fill={active ? '#ffffff' : '#f8fafc'}
        stroke={active ? '#0e0f12' : '#64748b'}
        strokeWidth="2"
      />
      <path
        d="M62 14C56.477 14 52 18.477 52 24C52 31.2 62 42 62 42C62 42 72 31.2 72 24C72 18.477 67.523 14 62 14Z"
        fill={active ? '#0e0f12' : '#e2e8f0'}
        stroke={active ? '#0e0f12' : '#64748b'}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="62" cy="24" r="3" fill={active ? '#ffffff' : '#64748b'} />
    </svg>
  );
}

function DriverIllustration({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 88 64"
      fill="none"
      className="h-14 w-20"
      aria-hidden="true"
    >
      <rect
        x="8"
        y="46"
        width="72"
        height="4"
        rx="2"
        fill={active ? '#16284d' : '#cbd5e1'}
        fillOpacity={active ? 0.16 : 0.6}
      />
      <path
        d="M17 37L23 23C24.1 20.5 26.5 19 29.2 19H56.8C59.5 19 61.9 20.5 63 23L69 37"
        fill={active ? '#0e0f12' : '#94a3b8'}
        fillOpacity={active ? 0.12 : 0.2}
        stroke={active ? '#0e0f12' : '#64748b'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="13"
        y="33"
        width="62"
        height="13"
        rx="5"
        fill={active ? '#ffffff' : '#f8fafc'}
        stroke={active ? '#0e0f12' : '#64748b'}
        strokeWidth="2"
      />
      <circle
        cx="26"
        cy="46"
        r="5.5"
        fill={active ? '#0e0f12' : '#64748b'}
        stroke="#ffffff"
        strokeWidth="2"
      />
      <circle
        cx="62"
        cy="46"
        r="5.5"
        fill={active ? '#0e0f12' : '#64748b'}
        stroke="#ffffff"
        strokeWidth="2"
      />
      <path
        d="M27 28H59"
        stroke={active ? '#0e0f12' : '#64748b'}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function RegisterPage() {
  const { t, i18n } = useTranslation(['auth', 'common']);
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState<1 | 2>(1);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const oauthErrorCode = searchParams.get('error');
  const oauthErrorMessage =
    oauthErrorCode === 'google_not_configured'
      ? t('auth:shared.googleNotConfigured')
      : oauthErrorCode === 'google_cancelled'
        ? t('auth:shared.googleCancelled')
        : oauthErrorCode
          ? t('auth:shared.googleFailed')
          : null;

  const schema = z
    .object({
      firstName: z.string().trim().min(1, t('auth:validation.firstNameRequired')),
      lastName: z.string().trim().min(1, t('auth:validation.lastNameRequired')),
      email: z.string().trim().email(t('auth:validation.emailInvalid')),
      countryCode: z.string().min(1),
      phone: z.string().trim().optional(),
      password: z.string().min(8, t('auth:validation.passwordMin')),
      confirmPassword: z.string().min(1, t('auth:validation.confirmRequired')),
      role: z.enum(['PASSENGER', 'DRIVER']),
      preferredLocale: z.enum(['en', 'rw', 'ar']),
    })
    .refine(
      (data) =>
        !data.phone || isValidPhoneNumberForCountry(data.phone, data.countryCode as CountryCode),
      {
        path: ['phone'],
        message: t('auth:validation.phoneInvalid'),
      }
    )
    .refine((data) => data.password === data.confirmPassword, {
      path: ['confirmPassword'],
      message: t('auth:validation.passwordMismatch'),
    });

  type FormValues = z.infer<typeof schema>;

  const initialLocale = (
    ['en', 'rw', 'ar'].includes(i18n.language) ? i18n.language : 'en'
  ) as AppLocale;

  const {
    register,
    control,
    handleSubmit,
    trigger,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      countryCode: 'RW',
      phone: '',
      password: '',
      confirmPassword: '',
      role: 'PASSENGER',
      preferredLocale: initialLocale,
    },
  });

  const role = watch('role');

  const handleNextStep = async () => {
    setServerError(null);
    const valid = await trigger(['firstName', 'lastName', 'email', 'phone']);
    if (valid) {
      setStep(2);
    }
  };

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const fullPhone = values.phone
        ? formatPhoneToE164(values.phone, values.countryCode as CountryCode)
        : undefined;
      const user = await registerAccount({
        fullName: `${values.firstName.trim()} ${values.lastName.trim()}`,
        email: values.email.trim(),
        phone: fullPhone,
        password: values.password,
        role: values.role,
        preferredLocale: values.preferredLocale,
      });
      navigate(user.role === 'DRIVER' ? '/driver' : '/', { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  const activeError = serverError || oauthErrorMessage;

  return (
    <AuthShell
      title={t('auth:register.title')}
      subtitle={t('auth:register.subtitle')}
      footer={
        <>
          {t('auth:register.hasAccount')}{' '}
          <Link
            to="/login"
            className="font-semibold text-ink underline decoration-ink/20 underline-offset-4 transition hover:decoration-ink"
          >
            {t('auth:register.loginLink')}
          </Link>
        </>
      }
    >
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-semibold text-ink/60">
          <span>{step === 1 ? t('auth:register.step1Title') : t('auth:register.step2Title')}</span>
          <span>{t('auth:register.stepLabel', { current: step, total: 2 })}</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="h-1 rounded-full bg-[#0e0f12]" />
          <div
            className={`h-1 rounded-full transition-colors ${
              step === 2 ? 'bg-[#0e0f12]' : 'bg-black/10'
            }`}
          />
        </div>
      </div>

      {activeError ? (
        <Alert tone="danger" className="mb-5">
          {activeError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <input type="hidden" {...register('preferredLocale')} />

        {step === 1 ? (
          <>
            <div className="mb-1">
              <GoogleAuthButton from="register" role={role} />
            </div>

            <div className="relative my-1 flex items-center justify-center">
              <div className="h-px w-full bg-black/[0.08]" aria-hidden="true" />
              <span className="bg-[#fafafa] px-3 text-xs font-medium uppercase tracking-wider text-ink/40">
                {t('auth:shared.orContinueWith')}
              </span>
              <div className="h-px w-full bg-black/[0.08]" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="reg-first-name"
                label={t('auth:register.firstName')}
                required
                error={errors.firstName?.message}
              >
                <input
                  id="reg-first-name"
                  type="text"
                  autoComplete="given-name"
                  placeholder="Aline"
                  aria-invalid={Boolean(errors.firstName)}
                  className="auth-input"
                  {...register('firstName')}
                />
              </FormField>

              <FormField
                id="reg-last-name"
                label={t('auth:register.lastName')}
                required
                error={errors.lastName?.message}
              >
                <input
                  id="reg-last-name"
                  type="text"
                  autoComplete="family-name"
                  placeholder="Mugisha"
                  aria-invalid={Boolean(errors.lastName)}
                  className="auth-input"
                  {...register('lastName')}
                />
              </FormField>
            </div>

            <FormField
              id="reg-email"
              label={t('auth:register.email')}
              required
              error={errors.email?.message}
            >
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                className="auth-input"
                {...register('email')}
              />
            </FormField>

            <FormField
              id="reg-phone"
              label={t('auth:register.phoneNumber')}
              error={errors.phone?.message}
            >
              <div className="grid grid-cols-[7.5rem_1fr] items-end gap-3">
                <Controller
                  name="countryCode"
                  control={control}
                  render={({ field }) => (
                    <Select
                      id="reg-country-code"
                      variant="underline"
                      searchable
                      searchPlaceholder="Search country..."
                      value={field.value}
                      onChange={(val) => {
                        field.onChange(val);
                        void trigger('phone');
                      }}
                      options={ALL_COUNTRY_OPTIONS}
                      ariaLabel={t('auth:register.countryCode')}
                    />
                  )}
                />
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder={t('auth:register.phonePlaceholder')}
                  aria-invalid={Boolean(errors.phone)}
                  className="auth-input"
                  {...register('phone', {
                    onChange: (e) => {
                      e.target.value = sanitizePhoneInput(e.target.value);
                    },
                  })}
                />
              </div>
            </FormField>

            <Button type="button" size="lg" onClick={handleNextStep} className="mt-2 w-full">
              <span>{t('auth:register.nextStep')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <FormField
              id="reg-password"
              label={t('auth:register.password')}
              required
              error={errors.password?.message}
            >
              <div className="relative">
                <input
                  id="reg-password"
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
              id="reg-confirm-password"
              label={t('auth:register.confirmPassword')}
              required
              error={errors.confirmPassword?.message}
            >
              <div className="relative">
                <input
                  id="reg-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  className="auth-input auth-input--trailing"
                  {...register('confirmPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  aria-label={
                    showConfirmPassword
                      ? t('auth:shared.hidePassword')
                      : t('auth:shared.showPassword')
                  }
                  className="auth-password-toggle"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </FormField>

            <fieldset className="mt-1 flex flex-col gap-2">
              <legend className="text-sm font-medium text-[var(--color-text)]">
                {t('auth:register.roleLabel')}
                <span aria-hidden="true" className="ms-0.5 text-[#b91c1c]">
                  *
                </span>
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      value: 'PASSENGER',
                      label: t('auth:register.rolePassenger'),
                      hint: t('auth:register.rolePassengerHint'),
                      illustration: <PassengerIllustration active={role === 'PASSENGER'} />,
                    },
                    {
                      value: 'DRIVER',
                      label: t('auth:register.roleDriver'),
                      hint: t('auth:register.roleDriverHint'),
                      illustration: <DriverIllustration active={role === 'DRIVER'} />,
                    },
                  ] as const
                ).map((item) => {
                  const isSelected = role === item.value;
                  return (
                    <label
                      key={item.value}
                      className={`relative flex cursor-pointer flex-col items-center rounded-2xl border p-4 text-center transition ${
                        isSelected
                          ? 'border-[#0e0f12] bg-white shadow-[0_10px_24px_-16px_rgba(14,15,18,0.45)]'
                          : 'border-black/10 bg-white/70 hover:border-black/25 hover:bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        value={item.value}
                        className="sr-only"
                        {...register('role')}
                      />
                      {isSelected ? (
                        <span className="absolute end-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#0e0f12] text-white">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                      ) : null}
                      {item.illustration}
                      <span className="mt-2 text-sm font-semibold text-[#0e0f12]">
                        {item.label}
                      </span>
                      <span className="mt-0.5 text-xs leading-snug text-ink/55">{item.hint}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-2 grid grid-cols-[auto_1fr] gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => {
                  setServerError(null);
                  setStep(1);
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t('auth:register.backStep')}</span>
              </Button>
              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
                {isSubmitting ? t('auth:register.submitting') : t('auth:register.submit')}
              </Button>
            </div>
          </>
        )}
      </form>
    </AuthShell>
  );
}
