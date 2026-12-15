import { useMemo, useState } from 'react';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { useAuth } from '../context/AuthContext.tsx';
import { authService } from '../services/authService.ts';
import { sanitizePhoneInput } from '../utils/format.ts';
import { ApiError } from '../services/apiClient.ts';
import { VerificationBadge } from '../components/VerificationBadge.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';

function validateRwandaPhoneOptional(raw: string): {
  valid: boolean;
  operator: 'MTN MoMo' | 'Airtel Money' | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, operator: null, error: null };
  }
  const parsed = parsePhoneNumberFromString(trimmed, 'RW');
  if (!parsed || !parsed.isValid()) {
    return { valid: false, operator: null, error: 'Enter a valid phone number.' };
  }
  if (parsed.country === 'RW') {
    const national = parsed.nationalNumber;
    if (/^7[89]\d{7}$/.test(national)) {
      return { valid: true, operator: 'MTN MoMo', error: null };
    }
    if (/^7[23]\d{7}$/.test(national)) {
      return { valid: true, operator: 'Airtel Money', error: null };
    }
  }
  return { valid: true, operator: null, error: null };
}

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [fullNameTouched, setFullNameTouched] = useState(false);
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [universityOrOrg, setUniversityOrOrg] = useState(
    user?.passengerProfile?.universityOrOrg ?? ''
  );
  const [emergencyContactName, setEmergencyContactName] = useState(
    user?.passengerProfile?.emergencyContactName ?? ''
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    user?.passengerProfile?.emergencyContactPhone ?? ''
  );
  const [notes, setNotes] = useState(user?.passengerProfile?.notes ?? '');

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fullNameError = useMemo(() => {
    const trimmed = fullName.trim();
    if (!trimmed) return 'Full name is required.';
    if (trimmed.length < 2) return 'Enter at least 2 characters.';
    return null;
  }, [fullName]);

  const phoneValidation = useMemo(() => validateRwandaPhoneOptional(phone), [phone]);
  const ecPhoneValidation = useMemo(
    () => validateRwandaPhoneOptional(emergencyContactPhone),
    [emergencyContactPhone]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFullNameTouched(true);
    setPhoneTouched(true);
    if (fullNameError || !phoneValidation.valid || !ecPhoneValidation.valid) {
      return;
    }

    setStatusMsg(null);
    setErrorMsg(null);
    setSaving(true);
    try {
      const updated = await authService.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        preferredLocale: 'en',
        universityOrOrg: universityOrOrg.trim() || null,
        emergencyContactName: emergencyContactName.trim() || null,
        emergencyContactPhone: emergencyContactPhone.trim() || null,
        notes: notes.trim() || null,
      });
      setUser(updated);
      setStatusMsg('Profile updated.');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.fullName || 'R')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const roleLabel =
    user?.role === 'ADMIN' ? 'Admin' : user?.role === 'DRIVER' ? 'Driver' : 'Passenger';

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-12 flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Account Card & Quick Links */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          <section className="rounded-2xl border border-black/[0.08] bg-white p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col items-center text-center">
            <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-[#eef5ff] text-2xl font-bold text-[#16284d] ring-4 ring-[#eef5ff]/70">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>

            <h2 className="mt-4 text-lg font-bold tracking-tight text-ink">{user?.fullName}</h2>
            <p className="mt-0.5 text-xs text-ink/55 break-all">{user?.email}</p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-ink/75">
                {roleLabel}
              </span>
              {user?.driverProfile ? (
                <VerificationBadge status={user.driverProfile.verificationStatus} />
              ) : null}
            </div>

            <dl className="mt-5 w-full border-t border-black/[0.06] pt-4 flex flex-col gap-2.5 text-xs text-start">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink/50">Email</dt>
                <dd className="font-medium text-emerald-700">Saved</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink/50">Phone</dt>
                <dd className="font-medium text-ink">{user?.phone || 'Not set'}</dd>
              </div>
              {memberSince ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink/50">Member since</dt>
                  <dd className="font-medium text-ink">{memberSince}</dd>
                </div>
              ) : null}
            </dl>
          </section>

        </aside>

        {/* Right Column: Editable Sections */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 flex flex-col gap-5">
          {statusMsg ? <Alert tone="success">{statusMsg}</Alert> : null}
          {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

          <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-4">
            <h2 className="text-base font-semibold text-ink">Personal information</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-ink/75">
                  Full name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="profile-name"
                  required
                  className={`auth-input ${
                    fullNameTouched && fullNameError ? '!border-b-rose-500' : ''
                  }`}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (!fullNameTouched) setFullNameTouched(true);
                  }}
                  onBlur={() => setFullNameTouched(true)}
                />
                {fullNameTouched && fullNameError ? (
                  <p className="mt-1 text-[11px] text-rose-600">{fullNameError}</p>
                ) : null}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="profile-phone" className="block text-xs font-medium text-ink/75">
                    Phone number
                  </label>
                  {phoneValidation.operator ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      {phoneValidation.operator}
                    </span>
                  ) : null}
                </div>
                <input
                  id="profile-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="078 000 0000"
                  className={`auth-input ${
                    phoneTouched && !phoneValidation.valid ? '!border-b-rose-500' : ''
                  }`}
                  value={phone}
                  onChange={(e) => {
                    setPhone(sanitizePhoneInput(e.target.value));
                    if (!phoneTouched) setPhoneTouched(true);
                  }}
                  onBlur={() => setPhoneTouched(true)}
                />
                {phoneTouched && phoneValidation.error ? (
                  <p className="mt-1 text-[11px] text-rose-600">{phoneValidation.error}</p>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-org" className="block text-xs font-medium text-ink/75">
                  University or organization
                </label>
                <input
                  id="profile-org"
                  placeholder="e.g. INES-Ruhengeri"
                  className="auth-input"
                  value={universityOrOrg}
                  onChange={(e) => setUniversityOrOrg(e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-4">
            <h2 className="text-base font-semibold text-ink">Emergency contact & preferences</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="profile-ec-name" className="block text-xs font-medium text-ink/75">
                  Emergency contact name
                </label>
                <input
                  id="profile-ec-name"
                  placeholder="Contact full name"
                  className="auth-input"
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="profile-ec-phone"
                  className="block text-xs font-medium text-ink/75"
                >
                  Emergency contact phone
                </label>
                <input
                  id="profile-ec-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="078 000 0000"
                  className={`auth-input ${
                    !ecPhoneValidation.valid ? '!border-b-rose-500' : ''
                  }`}
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(sanitizePhoneInput(e.target.value))}
                />
                {!ecPhoneValidation.valid && ecPhoneValidation.error ? (
                  <p className="mt-1 text-[11px] text-rose-600">{ecPhoneValidation.error}</p>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-notes" className="block text-xs font-medium text-ink/75">
                  Travel notes
                </label>
                <textarea
                  id="profile-notes"
                  rows={2}
                  placeholder="Preferred pickup landmarks or travel notes..."
                  className="ryder-input"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={saving || Boolean(fullNameError)}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
