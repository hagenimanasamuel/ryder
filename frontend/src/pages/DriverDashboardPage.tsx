import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Booking, Journey, ReferenceLocation, Vehicle } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { driverService, type DriverProfileResponse } from '../services/driverService.ts';
import { bookingsService } from '../services/bookingsService.ts';
import { ridesService } from '../services/ridesService.ts';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { VerificationBadge } from '../components/VerificationBadge.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';
import { StatusBadge } from '../components/ui/StatusBadge.tsx';
import { bookingStatusTone } from './MyBookingsPage.tsx';

export function DriverDashboardPage() {
  const { t, i18n } = useTranslation(['driver', 'common', 'bookings', 'rides']);
  const locale = (i18n.language as AppLocale) || 'en';

  const [profile, setProfile] = useState<DriverProfileResponse | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [journeys, setJourneys] = useState<Array<Journey & { bookingCount?: number }>>([]);
  const [requests, setRequests] = useState<Booking[]>([]);
  const [locations, setLocations] = useState<ReferenceLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Driver profile form state
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [nationalIdLast4, setNationalIdLast4] = useState('');
  const [languagesSpoken, setLanguagesSpoken] = useState('en, rw');
  const [bio, setBio] = useState('');
  const [verificationNotes, setVerificationNotes] = useState('');

  // Vehicle form state
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2018');
  const [color, setColor] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [seatCapacity, setSeatCapacity] = useState('4');

  // Journey form state
  const [vehicleId, setVehicleId] = useState('');
  const [originLocationId, setOriginLocationId] = useState('');
  const [destinationLocationId, setDestinationLocationId] = useState('');
  const [pickupDescription, setPickupDescription] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [departureTime, setDepartureTime] = useState('08:00');
  const [totalSeats, setTotalSeats] = useState('3');
  const [pricePerSeatRwf, setPricePerSeatRwf] = useState('3500');
  const [journeyDescription, setJourneyDescription] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [prof, vehs, myJourneys, reqs, locs] = await Promise.all([
        driverService.getProfile(),
        driverService.listVehicles(),
        driverService.listMyJourneys(),
        bookingsService.listDriverRequests(),
        ridesService.listLocations(),
      ]);
      setProfile(prof);
      if (prof) {
        setLicenseNumber(prof.licenseNumber);
        setLicenseExpiry(prof.licenseExpiry.slice(0, 10));
        setNationalIdLast4(prof.nationalIdLast4 ?? '');
        setLanguagesSpoken(prof.languagesSpoken.join(', '));
        setBio(prof.bio ?? '');
      }
      setVehicles(vehs);
      if (vehs[0] && !vehicleId) {
        setVehicleId(vehs[0].id);
      }
      setJourneys(myJourneys);
      setRequests(reqs);
      setLocations(locs);
      if (locs.length > 0 && !originLocationId) {
        const def = locs.find((l) => l.isDefaultReference) ?? locs[0];
        setOriginLocationId(def.id);
        const kigali = locs.find((l) => l.slug.includes('kigali')) ?? locs[locs.length - 1];
        if (kigali) setDestinationLocationId(kigali.id);
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [originLocationId, t, vehicleId]);

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      const langs = languagesSpoken
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const saved = await driverService.saveProfile({
        licenseNumber,
        licenseExpiry,
        nationalIdLast4: nationalIdLast4 || undefined,
        bio: bio || null,
        languagesSpoken: langs.length > 0 ? langs : ['en'],
      });
      setProfile(saved);
      setFeedback(t('driver:profile.saveButton'));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  const handleSubmitVerification = async () => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await driverService.submitVerification(verificationNotes.trim() || undefined);
      setVerificationNotes('');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await driverService.addVehicle({
        make,
        model,
        year: Number(year),
        color,
        plateNumber,
        seatCapacity: Number(seatCapacity),
      });
      setMake('');
      setModel('');
      setColor('');
      setPlateNumber('');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  const handlePublishJourney = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      const departureIso = new Date(`${departureDate}T${departureTime}:00+02:00`).toISOString();
      await driverService.publishJourney({
        vehicleId,
        originLocationId: originLocationId || null,
        destinationLocationId: destinationLocationId || null,
        pickupDescription,
        departureAt: departureIso,
        totalSeats: Number(totalSeats),
        pricePerSeatRwf: Number(pricePerSeatRwf),
        description: journeyDescription.trim() || null,
      });
      setPickupDescription('');
      setJourneyDescription('');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  const handleRespondBooking = async (bookingId: string, action: 'ACCEPT' | 'REJECT') => {
    setErrorMsg(null);
    try {
      await bookingsService.respond(bookingId, action);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-[var(--color-muted)]">
        {t('common:actions.loading')}
      </div>
    );
  }

  const activeVehicles = vehicles.filter((v) => v.isActive);
  const scheduledCount = journeys.filter((j) => j.status === 'SCHEDULED').length;
  const pendingReqsCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{t('driver:dashboard.title')}</h1>
          <p className="text-sm text-[var(--color-muted)]">{t('driver:dashboard.subtitle')}</p>
        </div>
        <VerificationBadge status={profile?.verificationStatus ?? 'UNVERIFIED'} />
      </div>

      {feedback ? <Alert tone="success">{feedback}</Alert> : null}
      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="ryder-surface p-4">
          <div className="text-xs text-[var(--color-muted)]">
            {t('driver:dashboard.activeJourneys')}
          </div>
          <div className="text-2xl font-semibold mt-1">{scheduledCount}</div>
        </div>
        <div className="ryder-surface p-4">
          <div className="text-xs text-[var(--color-muted)]">
            {t('driver:dashboard.pendingRequests')}
          </div>
          <div className="text-2xl font-semibold mt-1">{pendingReqsCount}</div>
        </div>
        <div className="ryder-surface p-4">
          <div className="text-xs text-[var(--color-muted)]">
            {t('driver:dashboard.registeredVehicles')}
          </div>
          <div className="text-2xl font-semibold mt-1">{vehicles.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="ryder-panel p-5 flex flex-col gap-4">
          <h2 className="text-base font-semibold">{t('driver:profile.title')}</h2>
          {(!profile || profile.verificationStatus !== 'VERIFIED') && (
            <Alert tone="warning">{t('driver:profile.unverifiedWarning')}</Alert>
          )}
          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="drv-license" label={t('driver:profile.licenseNumber')}>
              <input
                id="drv-license"
                required
                className="ryder-input"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
              />
            </FormField>
            <FormField id="drv-expiry" label={t('driver:profile.licenseExpiry')}>
              <input
                id="drv-expiry"
                type="date"
                required
                className="ryder-input"
                value={licenseExpiry}
                onChange={(e) => setLicenseExpiry(e.target.value)}
              />
            </FormField>
            <FormField id="drv-nid" label={t('driver:profile.nationalIdLast4')}>
              <input
                id="drv-nid"
                maxLength={4}
                className="ryder-input"
                value={nationalIdLast4}
                onChange={(e) => setNationalIdLast4(e.target.value)}
              />
            </FormField>
            <FormField id="drv-langs" label={t('driver:profile.languagesSpoken')}>
              <input
                id="drv-langs"
                className="ryder-input"
                value={languagesSpoken}
                onChange={(e) => setLanguagesSpoken(e.target.value)}
              />
            </FormField>
            <div className="sm:col-span-2">
              <FormField id="drv-bio" label={t('driver:profile.bio')}>
                <textarea
                  id="drv-bio"
                  rows={2}
                  className="ryder-input"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </FormField>
            </div>
            <div className="sm:col-span-2 flex flex-wrap gap-2">
              <Button type="submit">{t('driver:profile.saveButton')}</Button>
            </div>
          </form>

          {profile && profile.verificationStatus !== 'VERIFIED' ? (
            <div className="border-t border-[var(--color-border)] pt-3 flex flex-col gap-2">
              <FormField id="drv-ver-notes" label={t('driver:profile.submittedNotes')}>
                <input
                  id="drv-ver-notes"
                  className="ryder-input"
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                />
              </FormField>
              <div>
                <Button variant="secondary" size="sm" onClick={handleSubmitVerification}>
                  {t('driver:profile.submitVerification')}
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        <section className="ryder-panel p-5 flex flex-col gap-4">
          <h2 className="text-base font-semibold">{t('driver:vehicles.title')}</h2>

          {vehicles.length === 0 ? (
            <Alert tone="info">{t('driver:vehicles.empty')}</Alert>
          ) : (
            <ul className="flex flex-col gap-2">
              {vehicles.map((v) => (
                <li
                  key={v.id}
                  className="border border-[var(--color-border)] rounded-[var(--radius-md)] p-3 flex items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <div className="font-medium">
                      {v.make} {v.model} ({v.year}) - {v.plateNumber}
                    </div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {v.color} | {v.seatCapacity} seats
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await driverService.toggleVehicleActive(v.id, !v.isActive);
                      await loadAll();
                    }}
                  >
                    {v.isActive ? t('driver:vehicles.active') : t('driver:vehicles.inactive')}
                  </Button>
                </li>
              ))}
            </ul>
          )}

          <form
            onSubmit={handleAddVehicle}
            className="border-t border-[var(--color-border)] pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <h3 className="sm:col-span-3 text-sm font-semibold">{t('driver:vehicles.addTitle')}</h3>
            <FormField id="veh-make" label={t('driver:vehicles.make')}>
              <input
                id="veh-make"
                required
                className="ryder-input"
                value={make}
                onChange={(e) => setMake(e.target.value)}
              />
            </FormField>
            <FormField id="veh-model" label={t('driver:vehicles.model')}>
              <input
                id="veh-model"
                required
                className="ryder-input"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </FormField>
            <FormField id="veh-year" label={t('driver:vehicles.year')}>
              <input
                id="veh-year"
                type="number"
                required
                className="ryder-input"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </FormField>
            <FormField id="veh-color" label={t('driver:vehicles.color')}>
              <input
                id="veh-color"
                required
                className="ryder-input"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </FormField>
            <FormField id="veh-plate" label={t('driver:vehicles.plateNumber')}>
              <input
                id="veh-plate"
                required
                placeholder="RAE 123 A"
                className="ryder-input"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
              />
            </FormField>
            <FormField id="veh-seats" label={t('driver:vehicles.seatCapacity')}>
              <input
                id="veh-seats"
                type="number"
                min={1}
                max={14}
                required
                className="ryder-input"
                value={seatCapacity}
                onChange={(e) => setSeatCapacity(e.target.value)}
              />
            </FormField>
            <div className="sm:col-span-3">
              <Button type="submit" disabled={!profile}>
                {t('driver:vehicles.addTitle')}
              </Button>
            </div>
          </form>
        </section>
      </div>

      <section className="ryder-panel p-5 flex flex-col gap-4">
        <h2 className="text-base font-semibold">{t('driver:journeys.publishTitle')}</h2>
        {activeVehicles.length === 0 ? (
          <Alert tone="warning">{t('driver:vehicles.empty')}</Alert>
        ) : (
          <form
            onSubmit={handlePublishJourney}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <FormField id="jrn-veh" label={t('driver:journeys.vehicle')}>
              <select
                id="jrn-veh"
                className="ryder-input"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
              >
                {activeVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.make} {v.model} ({v.plateNumber})
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="jrn-origin" label={t('driver:journeys.origin')}>
              <select
                id="jrn-origin"
                className="ryder-input"
                value={originLocationId}
                onChange={(e) => setOriginLocationId(e.target.value)}
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="jrn-dest" label={t('driver:journeys.destination')}>
              <select
                id="jrn-dest"
                className="ryder-input"
                value={destinationLocationId}
                onChange={(e) => setDestinationLocationId(e.target.value)}
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="jrn-pickup" label={t('driver:journeys.pickupDescription')}>
              <input
                id="jrn-pickup"
                required
                className="ryder-input"
                value={pickupDescription}
                onChange={(e) => setPickupDescription(e.target.value)}
              />
            </FormField>
            <FormField id="jrn-date" label={t('driver:journeys.departureDate')}>
              <input
                id="jrn-date"
                type="date"
                required
                className="ryder-input"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
              />
            </FormField>
            <FormField id="jrn-time" label={t('driver:journeys.departureTime')}>
              <input
                id="jrn-time"
                type="time"
                required
                className="ryder-input"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
              />
            </FormField>
            <FormField id="jrn-seats" label={t('driver:journeys.totalSeats')}>
              <input
                id="jrn-seats"
                type="number"
                min={1}
                max={14}
                required
                className="ryder-input"
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
              />
            </FormField>
            <FormField id="jrn-price" label={t('driver:journeys.pricePerSeatRwf')}>
              <input
                id="jrn-price"
                type="number"
                min={100}
                required
                className="ryder-input"
                value={pricePerSeatRwf}
                onChange={(e) => setPricePerSeatRwf(e.target.value)}
              />
            </FormField>
            <div className="sm:col-span-2 lg:col-span-3">
              <FormField id="jrn-desc" label={t('driver:journeys.description')}>
                <input
                  id="jrn-desc"
                  className="ryder-input"
                  value={journeyDescription}
                  onChange={(e) => setJourneyDescription(e.target.value)}
                />
              </FormField>
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full">
                {t('driver:journeys.publishButton')}
              </Button>
            </div>
          </form>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="ryder-panel p-5 flex flex-col gap-3">
          <h2 className="text-base font-semibold">{t('driver:journeys.myJourneysTitle')}</h2>
          {journeys.map((j) => (
            <div
              key={j.id}
              className="border border-[var(--color-border)] rounded-[var(--radius-md)] p-3 flex flex-col gap-2 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">
                  {j.originName} &rarr; {j.destinationName}
                </span>
                <StatusBadge>{t(`driver:journeys.status.${j.status}`)}</StatusBadge>
              </div>
              <div className="text-xs text-[var(--color-muted)]">
                {formatKigaliDateTime(j.departureAt, locale)} | {j.availableSeats}/{j.totalSeats}{' '}
                seats | {t('common:currency.rwf', { amount: formatRwf(j.pricePerSeatRwf, locale) })}
              </div>
              <div className="flex flex-wrap gap-2">
                {j.status === 'SCHEDULED' ? (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        await driverService.updateJourneyStatus(j.id, 'IN_PROGRESS');
                        await loadAll();
                      }}
                    >
                      {t('driver:journeys.markInProgress')}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        await driverService.cancelJourney(j.id);
                        await loadAll();
                      }}
                    >
                      {t('driver:journeys.cancelJourney')}
                    </Button>
                  </>
                ) : null}
                {j.status === 'IN_PROGRESS' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await driverService.updateJourneyStatus(j.id, 'COMPLETED');
                      await loadAll();
                    }}
                  >
                    {t('driver:journeys.markCompleted')}
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </section>

        <section className="ryder-panel p-5 flex flex-col gap-3">
          <h2 className="text-base font-semibold">{t('driver:requests.title')}</h2>
          {requests.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">{t('driver:requests.empty')}</p>
          ) : (
            requests.map((req) => (
              <div
                key={req.id}
                className="border border-[var(--color-border)] rounded-[var(--radius-md)] p-3 flex flex-col gap-2 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    {req.passenger?.fullName} ({req.seatsRequested} {t('driver:requests.seats')})
                  </span>
                  <StatusBadge tone={bookingStatusTone(req.status)}>
                    {t(`bookings:status.${req.status}`)}
                  </StatusBadge>
                </div>
                {req.journey ? (
                  <div className="text-xs text-[var(--color-muted)]">
                    {req.journey.originName} &rarr; {req.journey.destinationName} (
                    {formatKigaliDateTime(req.journey.departureAt, locale)})
                  </div>
                ) : null}
                {req.pickupNote ? <div className="text-xs">{req.pickupNote}</div> : null}
                {req.status === 'PENDING' ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleRespondBooking(req.id, 'ACCEPT')}>
                      {t('driver:requests.accept')}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleRespondBooking(req.id, 'REJECT')}
                    >
                      {t('driver:requests.reject')}
                    </Button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
