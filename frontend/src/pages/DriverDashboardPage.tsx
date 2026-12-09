import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  Booking,
  Journey,
  MessageThreadSummary,
  ReferenceLocation,
  Vehicle,
} from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { driverService, type DriverProfileResponse } from '../services/driverService.ts';
import { bookingsService } from '../services/bookingsService.ts';
import { ridesService } from '../services/ridesService.ts';
import { messagesService } from '../services/messagesService.ts';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { VerificationBadge } from '../components/VerificationBadge.tsx';
import { RwandaMap } from '../components/RwandaMap.tsx';
import { MessageThreadPanel } from '../components/MessageThreadPanel.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';
import { StatusBadge } from '../components/ui/StatusBadge.tsx';
import { bookingStatusTone } from './MyBookingsPage.tsx';

type DriverTab =
  | 'overview'
  | 'publish'
  | 'trips'
  | 'requests'
  | 'messages'
  | 'vehicles'
  | 'profile';

export function DriverDashboardPage() {
  const { t, i18n } = useTranslation(['driver', 'common', 'bookings', 'rides']);
  const locale = (i18n.language as AppLocale) || 'en';
  const { lastEventTick, unreadMessages } = useRealtime();

  const [tab, setTab] = useState<DriverTab>('overview');
  const [profile, setProfile] = useState<DriverProfileResponse | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [journeys, setJourneys] = useState<Array<Journey & { bookingCount?: number }>>([]);
  const [requests, setRequests] = useState<Booking[]>([]);
  const [threads, setThreads] = useState<MessageThreadSummary[]>([]);
  const [selectedThreadKey, setSelectedThreadKey] = useState<string | null>(null);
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

  // Flexible trip publishing state
  const [vehicleId, setVehicleId] = useState('');
  const [originLocationId, setOriginLocationId] = useState('');
  const [destinationLocationId, setDestinationLocationId] = useState('');
  const [areaName, setAreaName] = useState('');
  const [pickedCenter, setPickedCenter] = useState<[number, number] | null>(null);
  const [pickupRadiusKm, setPickupRadiusKm] = useState(5);
  const [pickupDescription, setPickupDescription] = useState('');
  const [isFlexibleDeparture, setIsFlexibleDeparture] = useState(true);
  const [departureDate, setDepartureDate] = useState('');
  const [departureTime, setDepartureTime] = useState('08:00');
  const [totalSeats, setTotalSeats] = useState('3');
  const [pricePerSeatRwf, setPricePerSeatRwf] = useState('3500');
  const [journeyDescription, setJourneyDescription] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [prof, vehs, myJourneys, reqs, locs, msgThreads] = await Promise.all([
        driverService.getProfile(),
        driverService.listVehicles(),
        driverService.listMyJourneys(),
        bookingsService.listDriverRequests(),
        ridesService.listLocations(),
        messagesService.listThreads(),
      ]);
      setProfile(prof);
      if (prof) {
        setLicenseNumber((prev) => prev || prof.licenseNumber);
        setLicenseExpiry((prev) => prev || prof.licenseExpiry.slice(0, 10));
        setNationalIdLast4((prev) => prev || (prof.nationalIdLast4 ?? ''));
        setLanguagesSpoken((prev) => prev || prof.languagesSpoken.join(', '));
        setBio((prev) => prev || (prof.bio ?? ''));
      }
      setVehicles(vehs);
      if (vehs[0] && !vehicleId) {
        setVehicleId(vehs[0].id);
      }
      setJourneys(myJourneys);
      setRequests(reqs);
      setLocations(locs);
      setThreads(msgThreads);
      if (msgThreads[0] && !selectedThreadKey) {
        setSelectedThreadKey(`${msgThreads[0].journeyId}:${msgThreads[0].peerUser.id}`);
      }
      if (locs.length > 0 && !originLocationId) {
        const def = locs.find((l) => l.isDefaultReference) ?? locs[0];
        setOriginLocationId(def.id);
        setAreaName((prev) => prev || def.district);
        setPickedCenter((prev) => prev || [def.latitude, def.longitude]);
        const kigali = locs.find((l) => l.slug.includes('kigali')) ?? locs[locs.length - 1];
        if (kigali) setDestinationLocationId(kigali.id);
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [originLocationId, selectedThreadKey, t, vehicleId]);

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastEventTick]);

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
      let departureIso: string | null = null;
      if (!isFlexibleDeparture && departureDate) {
        departureIso = new Date(`${departureDate}T${departureTime || '08:00'}:00+02:00`).toISOString();
      }
      await driverService.publishJourney({
        vehicleId,
        originLocationId: originLocationId || null,
        destinationLocationId: destinationLocationId || null,
        areaName: areaName.trim() || null,
        originLat: pickedCenter?.[0],
        originLng: pickedCenter?.[1],
        pickupDescription: pickupDescription.trim() || null,
        pickupRadiusKm,
        isFlexibleDeparture,
        departureAt: departureIso,
        totalSeats: Number(totalSeats),
        pricePerSeatRwf: Number(pricePerSeatRwf),
        description: journeyDescription.trim() || null,
      });
      setPickupDescription('');
      setJourneyDescription('');
      setFeedback(t('driver:journeys.publishButton'));
      setTab('trips');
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

  const tabs: Array<{ key: DriverTab; label: string; count?: number }> = [
    { key: 'overview', label: t('driver:dashboard.tabs.overview') },
    { key: 'publish', label: t('driver:dashboard.tabs.publish') },
    { key: 'trips', label: t('driver:dashboard.tabs.trips'), count: scheduledCount },
    { key: 'requests', label: t('driver:dashboard.tabs.requests'), count: pendingReqsCount },
    { key: 'messages', label: t('driver:dashboard.tabs.messages'), count: unreadMessages },
    { key: 'vehicles', label: t('driver:dashboard.tabs.vehicles'), count: vehicles.length },
    { key: 'profile', label: t('driver:dashboard.tabs.profile') },
  ];

  const activeThread =
    threads.find((th) => `${th.journeyId}:${th.peerUser.id}` === selectedThreadKey) ?? null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{t('driver:dashboard.title')}</h1>
          <p className="text-sm text-[var(--color-muted)]">{t('driver:dashboard.subtitle')}</p>
        </div>
        <VerificationBadge status={profile?.verificationStatus ?? 'UNVERIFIED'} />
      </div>

      <nav className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3">
        {tabs.map((item) => (
          <Button
            key={item.key}
            size="sm"
            variant={tab === item.key ? 'primary' : 'secondary'}
            onClick={() => setTab(item.key)}
          >
            <span>{item.label}</span>
            {item.count !== undefined && item.count > 0 ? (
              <span
                className={`px-1.5 py-0.5 text-[11px] rounded-full ${
                  tab === item.key
                    ? 'bg-white text-[var(--color-brand)]'
                    : 'bg-[var(--color-brand)] text-white'
                }`}
              >
                {item.count}
              </span>
            ) : null}
          </Button>
        ))}
      </nav>

      {feedback ? <Alert tone="success">{feedback}</Alert> : null}
      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

      {tab === 'overview' ? (
        <div className="flex flex-col gap-5 ryder-animate-in">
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

          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setTab('publish')}>{t('driver:dashboard.tabs.publish')}</Button>
            {!profile ? (
              <Button variant="secondary" onClick={() => setTab('profile')}>
                {t('driver:dashboard.tabs.profile')}
              </Button>
            ) : null}
            {vehicles.length === 0 ? (
              <Button variant="secondary" onClick={() => setTab('vehicles')}>
                {t('driver:dashboard.tabs.vehicles')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === 'profile' ? (
        <section className="ryder-panel p-5 flex flex-col gap-4 max-w-2xl ryder-animate-in">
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
      ) : null}

      {tab === 'vehicles' ? (
        <section className="ryder-panel p-5 flex flex-col gap-4 max-w-3xl ryder-animate-in">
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
      ) : null}

      {tab === 'publish' ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start ryder-animate-in">
          <div className="lg:col-span-6 ryder-panel p-5 flex flex-col gap-4">
            <h2 className="text-base font-semibold">{t('driver:journeys.publishTitle')}</h2>
            {activeVehicles.length === 0 ? (
              <Alert tone="warning">{t('driver:vehicles.empty')}</Alert>
            ) : (
              <form onSubmit={handlePublishJourney} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <FormField id="jrn-area" label={t('driver:journeys.areaName')}>
                  <input
                    id="jrn-area"
                    className="ryder-input"
                    placeholder={t('driver:journeys.areaPlaceholder')}
                    value={areaName}
                    onChange={(e) => setAreaName(e.target.value)}
                  />
                </FormField>
                <FormField id="jrn-origin" label={t('driver:journeys.origin')}>
                  <select
                    id="jrn-origin"
                    className="ryder-input"
                    value={originLocationId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setOriginLocationId(nextId);
                      const loc = locations.find((l) => l.id === nextId);
                      if (loc) {
                        setPickedCenter([loc.latitude, loc.longitude]);
                        if (!areaName) setAreaName(loc.district);
                      }
                    }}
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

                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label htmlFor="jrn-radius" className="text-sm font-medium">
                    {t('driver:journeys.pickupRadiusKm', { km: pickupRadiusKm })}
                  </label>
                  <input
                    id="jrn-radius"
                    type="range"
                    min={1}
                    max={25}
                    value={pickupRadiusKm}
                    onChange={(e) => setPickupRadiusKm(Number(e.target.value))}
                  />
                </div>

                <div className="sm:col-span-2">
                  <FormField id="jrn-pickup" label={t('driver:journeys.pickupDescription')}>
                    <input
                      id="jrn-pickup"
                      className="ryder-input"
                      placeholder={t('driver:journeys.pickupDescriptionPlaceholder')}
                      value={pickupDescription}
                      onChange={(e) => setPickupDescription(e.target.value)}
                    />
                  </FormField>
                </div>

                <label className="sm:col-span-2 flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFlexibleDeparture}
                    onChange={(e) => setIsFlexibleDeparture(e.target.checked)}
                  />
                  <span>{t('driver:journeys.flexibleDeparture')}</span>
                </label>

                {!isFlexibleDeparture ? (
                  <>
                    <FormField id="jrn-date" label={t('driver:journeys.departureDate')}>
                      <input
                        id="jrn-date"
                        type="date"
                        required={!isFlexibleDeparture}
                        className="ryder-input"
                        value={departureDate}
                        onChange={(e) => setDepartureDate(e.target.value)}
                      />
                    </FormField>
                    <FormField id="jrn-time" label={t('driver:journeys.departureTime')}>
                      <input
                        id="jrn-time"
                        type="time"
                        required={!isFlexibleDeparture}
                        className="ryder-input"
                        value={departureTime}
                        onChange={(e) => setDepartureTime(e.target.value)}
                      />
                    </FormField>
                  </>
                ) : null}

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
                <div className="sm:col-span-2">
                  <FormField id="jrn-desc" label={t('driver:journeys.description')}>
                    <input
                      id="jrn-desc"
                      className="ryder-input"
                      value={journeyDescription}
                      onChange={(e) => setJourneyDescription(e.target.value)}
                    />
                  </FormField>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" className="w-full">
                    {t('driver:journeys.publishButton')}
                  </Button>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-6">
            <RwandaMap
              journeys={[]}
              selectedJourneyId={null}
              onSelectJourney={() => {}}
              userCoords={null}
              pickedCoords={pickedCenter}
              onPickCoords={(lat, lng) => setPickedCenter([lat, lng])}
              previewRadiusKm={pickupRadiusKm}
              heightClassName="h-[420px]"
            />
          </div>
        </section>
      ) : null}

      {tab === 'trips' ? (
        <section className="ryder-panel p-5 flex flex-col gap-3 ryder-animate-in">
          <h2 className="text-base font-semibold">{t('driver:journeys.myJourneysTitle')}</h2>
          {journeys.map((j) => (
            <div
              key={j.id}
              className="border border-[var(--color-border)] rounded-[var(--radius-md)] p-3 flex flex-col gap-2 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">
                  {j.areaName || j.originName} &rarr; {j.destinationName}
                </span>
                <StatusBadge>{t(`driver:journeys.status.${j.status}`)}</StatusBadge>
              </div>
              <div className="text-xs text-[var(--color-muted)]">
                {j.departureAt
                  ? formatKigaliDateTime(j.departureAt, locale)
                  : t('rides:card.flexibleDeparture')}{' '}
                | {t('rides:card.pickupRange', { km: j.pickupRadiusKm })} | {j.availableSeats}/
                {j.totalSeats} seats |{' '}
                {t('common:currency.rwf', { amount: formatRwf(j.pricePerSeatRwf, locale) })}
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
      ) : null}

      {tab === 'requests' ? (
        <section className="ryder-panel p-5 flex flex-col gap-3 ryder-animate-in">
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
                    {req.journey.areaName || req.journey.originName} &rarr;{' '}
                    {req.journey.destinationName} (
                    {req.journey.departureAt
                      ? formatKigaliDateTime(req.journey.departureAt, locale)
                      : t('rides:card.flexibleDeparture')}
                    )
                  </div>
                ) : null}
                {req.passengerPickupLat && req.passengerPickupLng ? (
                  <div className="text-xs flex flex-wrap items-center gap-2">
                    <span>
                      {t('driver:requests.pickupPinProvided')} ({req.passengerPickupLat},{' '}
                      {req.passengerPickupLng})
                    </span>
                    {req.withinPickupRadius !== null ? (
                      <StatusBadge tone={req.withinPickupRadius ? 'success' : 'warning'}>
                        {req.withinPickupRadius
                          ? t('driver:requests.withinRange')
                          : t('driver:requests.outsideRange')}
                      </StatusBadge>
                    ) : null}
                  </div>
                ) : null}
                {req.pickupNote ? <div className="text-xs">{req.pickupNote}</div> : null}
                <div className="flex flex-wrap gap-2">
                  {req.status === 'PENDING' ? (
                    <>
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
                    </>
                  ) : null}
                  {req.passenger ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setSelectedThreadKey(`${req.journeyId}:${req.passengerId}`);
                        setTab('messages');
                      }}
                    >
                      {t('driver:dashboard.tabs.messages')}
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </section>
      ) : null}

      {tab === 'messages' ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start ryder-animate-in">
          <aside className="lg:col-span-4 ryder-panel divide-y divide-[var(--color-border)] overflow-hidden">
            {threads.length === 0 ? (
              <p className="p-4 text-xs text-[var(--color-muted)]">
                {t('bookings:messages.noThreads')}
              </p>
            ) : (
              threads.map((th) => {
                const key = `${th.journeyId}:${th.peerUser.id}`;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedThreadKey(key)}
                    className={`w-full text-start p-3 cursor-pointer ${
                      key === selectedThreadKey ? 'bg-[var(--color-surface)]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{th.peerUser.fullName}</span>
                      {th.unreadCount > 0 ? (
                        <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-[var(--color-brand)] text-white">
                          {th.unreadCount}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs text-[var(--color-muted)] truncate mt-0.5">
                      {th.lastMessage.body}
                    </div>
                  </button>
                );
              })
            )}
          </aside>
          <div className="lg:col-span-8">
            {selectedThreadKey ? (
              <MessageThreadPanel
                journeyId={selectedThreadKey.split(':')[0]}
                peerUserId={selectedThreadKey.split(':')[1]}
                peerName={activeThread?.peerUser.fullName}
              />
            ) : (
              <p className="text-sm text-[var(--color-muted)]">
                {t('bookings:messages.selectThread')}
              </p>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
