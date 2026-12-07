import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.tsx';
import { authService } from '../services/authService.ts';
import { ApiError } from '../services/apiClient.ts';
import type { AppLocale } from '../i18n/index.ts';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';

interface ProfileFormValues {
  fullName: string;
  phone: string;
  preferredLocale: AppLocale;
  universityOrOrg: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  notes: string;
}

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { t, i18n } = useTranslation(['auth', 'common']);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ProfileFormValues>({
    values: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      preferredLocale: user?.preferredLocale ?? 'en',
      universityOrOrg: user?.passengerProfile?.universityOrOrg ?? '',
      emergencyContactName: user?.passengerProfile?.emergencyContactName ?? '',
      emergencyContactPhone: user?.passengerProfile?.emergencyContactPhone ?? '',
      notes: user?.passengerProfile?.notes ?? '',
    },
  });

  const onSubmit = async (values: ProfileFormValues) => {
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const updated = await authService.updateProfile({
        fullName: values.fullName,
        phone: values.phone || null,
        preferredLocale: values.preferredLocale,
        universityOrOrg: values.universityOrOrg || null,
        emergencyContactName: values.emergencyContactName || null,
        emergencyContactPhone: values.emergencyContactPhone || null,
        notes: values.notes || null,
      });
      setUser(updated);
      await i18n.changeLanguage(updated.preferredLocale);
      setStatusMsg(t('auth:profile.saveSuccess'));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <div className="ryder-panel p-6">
        <h1 className="text-xl font-semibold">{t('auth:profile.title')}</h1>
        <p className="text-sm text-[var(--color-muted)] mt-1">{user?.email}</p>

        {statusMsg ? (
          <Alert tone="success" className="mt-4">
            {statusMsg}
          </Alert>
        ) : null}
        {errorMsg ? (
          <Alert tone="danger" className="mt-4">
            {errorMsg}
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="profile-name" label={t('auth:profile.fullName')}>
            <input id="profile-name" className="ryder-input" {...register('fullName')} />
          </FormField>

          <FormField
            id="profile-phone"
            label={t('auth:profile.phone')}
            hint={t('auth:profile.phoneReadyNote')}
          >
            <input id="profile-phone" type="tel" className="ryder-input" {...register('phone')} />
          </FormField>

          <FormField id="profile-locale" label={t('auth:profile.preferredLocale')}>
            <select id="profile-locale" className="ryder-input" {...register('preferredLocale')}>
              <option value="en">{t('common:language.en')}</option>
              <option value="rw">{t('common:language.rw')}</option>
              <option value="ar">{t('common:language.ar')}</option>
            </select>
          </FormField>

          <FormField id="profile-org" label={t('auth:profile.universityOrOrg')}>
            <input id="profile-org" className="ryder-input" {...register('universityOrOrg')} />
          </FormField>

          <FormField id="profile-ec-name" label={t('auth:profile.emergencyContactName')}>
            <input id="profile-ec-name" className="ryder-input" {...register('emergencyContactName')} />
          </FormField>

          <FormField id="profile-ec-phone" label={t('auth:profile.emergencyContactPhone')}>
            <input
              id="profile-ec-phone"
              type="tel"
              className="ryder-input"
              {...register('emergencyContactPhone')}
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField id="profile-notes" label={t('auth:profile.notes')}>
              <textarea id="profile-notes" rows={3} className="ryder-input" {...register('notes')} />
            </FormField>
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {t('common:actions.save')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
