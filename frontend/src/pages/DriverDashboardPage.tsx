import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Car } from 'lucide-react';
import type { Booking, Journey, ReferenceLocation, Vehicle } from '../types/api.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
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
import { Loader } from '../components/ui/Loader.tsx';
import { Select } from '../components/ui/Select.tsx';
import { DatePicker } from '../components/ui/DatePicker.tsx';
import { VehicleFormModal, type VehicleFormValues } from '../components/VehicleFormModal.tsx';
import { PlacePicker, type PlaceSelection } from '../components/PlacePicker.tsx';
import { bookingStatusTone } from './MyBookingsPage.tsx';

type DriverTab = 'trips' | 'requests' | 'publish' | 'vehicles' | 'profile';

const DRIVER_TABS: DriverTab[] = ['trips', 'requests', 'publish', 'vehicles', 'profile'];

const JOURNEY_STATUS_LABEL: Record<Journey['status'], string> = {
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

const BOOKING_STATUS_LABEL: Record<Booking['status'], string> = {
  PENDING_PAYMENT: 'Awaiting payment',
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  AWAITING_START_CONFIRMATION: 'Awaiting start',
  IN_PROGRESS: 'In progress',
  ARRIVED_AT_DESTINATION: 'Arrived',
  AWAITING_COMPLETION_CONFIRMATION: 'Awaiting completion',
  COMPLETED: 'Completed',
  DISPUTED: 'Disputed',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
};

const LANGUAGE_CODE_MAP: Record<string, string> = {
  en: 'English',
  rw: 'Kinyarwanda',
  fr: 'French',
  sw: 'Swahili',
  ar: 'Arabic',
};

const PRESET_LANGUAGES = [
  'English',
  'Kinyarwanda',
  'French',
  'Swahili',
  'Luganda',
  'Arabic',
];

function normalizeLanguageLabel(raw: string): string {
  const trimmed = raw.trim();
  const mapped = LANGUAGE_CODE_MAP[trimmed.toLowerCase()];
  return mapped || trimmed;
}

export function DriverDashboardPage() {
  const { lastEventTick } = useRealtime();
  const navigate = useNavigate();
  const { tab: tabParam } = useParams<{ tab?: string }>();
  const tab: DriverTab = DRIVER_TABS.includes(tabParam as DriverTab)
    ? (tabParam as DriverTab)
    : 'trips';
  const setTab = (next: DriverTab) => navigate(next === 'trips' ? '/driver' : `/driver/${next}`);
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
  const [licenseTouched, setLicenseTouched] = useState(false);
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [expiryTouched, setExpiryTouched] = useState(false);
  const [nationalIdLast4, setNationalIdLast4] = useState('');
  const [nidTouched, setNidTouched] = useState(false);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['English', 'Kinyarwanda']);
  const [languagesTouched, setLanguagesTouched] = useState(false);
  const [languagePickerValue, setLanguagePickerValue] = useState('');
  const [showCustomLanguage, setShowCustomLanguage] = useState(false);
  const [customLanguageInput, setCustomLanguageInput] = useState('');
  const [customLanguageError, setCustomLanguageError] = useState<string | null>(null);
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [verificationNotes, setVerificationNotes] = useState('');

  // Vehicle form state: null = closed, { vehicle: null } = add, { vehicle } = edit
  const [vehicleEditor, setVehicleEditor] = useState<{ vehicle: Vehicle | null } | null>(null);
  const [savingVehicle, setSavingVehicle] = useState(false);

  // Trip publishing state
  const [vehicleId, setVehicleId] = useState('');
  const [originPlace, setOriginPlace] = useState<PlaceSelection | null>(null);
  const [destinationPlace, setDestinationPlace] = useState<PlaceSelection | null>(null);
  const [areaName, setAreaName] = useState('');
  const [pickupRadiusKm, setPickupRadiusKm] = useState(5);
  const [pickupDescription, setPickupDescription] = useState('');
  const [isFlexibleDeparture, setIsFlexibleDeparture] = useState(true);
  const [instantBook, setInstantBook] = useState(false);
  const [departureDate, setDepartureDate] = useState('');
  const [departureTime, setDepartureTime] = useState('08:00');
  const [totalSeats, setTotalSeats] = useState('3');
  const [pricePerSeatRwf, setPricePerSeatRwf] = useState('3500');
  const [journeyDescription, setJourneyDescription] = useState('');

  const loadAll = useCallback(async () => {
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
        setLicenseNumber((prev) => prev || prof.licenseNumber);
        setLicenseExpiry((prev) => prev || prof.licenseExpiry.slice(0, 10));
        setNationalIdLast4((prev) => prev || (prof.nationalIdLast4 ?? ''));
        if (prof.languagesSpoken.length > 0) {
          const normalized = Array.from(
            new Set(prof.languagesSpoken.map(normalizeLanguageLabel).filter(Boolean))
          );
          if (normalized.length > 0) {
            setSelectedLanguages(normalized);
          }
        }
        setBio((prev) => prev || (prof.bio ?? ''));
      }
      setVehicles(vehs);
      if (vehs[0] && !vehicleId) {
        setVehicleId(vehs[0].id);
      }
      setJourneys(myJourneys);
      setRequests(reqs);
      setLocations(locs);
      if (locs.length > 0) {
        const def = locs.find((l) => l.isDefaultReference) ?? locs[0];
        setOriginPlace((prev) =>
          prev ?? { kind: 'reference', id: def.id, name: def.name, lat: def.latitude, lng: def.longitude }
        );
        setAreaName((prev) => prev || def.district);
        const kigali = locs.find((l) => l.slug.includes('kigali')) ?? locs[locs.length - 1];
        if (kigali)
          setDestinationPlace(
            (prev) =>
              prev ?? {
                kind: 'reference',
                id: kigali.id,
                name: kigali.name,
                lat: kigali.latitude,
                lng: kigali.longitude,
              }
          );
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastEventTick]);

  // Live validations for Driver Profile form
  const licenseError = useMemo(() => {
    const trimmed = licenseNumber.trim();
    if (!trimmed) return 'Driver license number is required.';
    if (trimmed.length < 4) return 'Enter at least 4 characters.';
    if (trimmed.length > 60) return 'Maximum 60 characters.';
    return null;
  }, [licenseNumber]);

  const expiryError = useMemo(() => {
    const trimmed = licenseExpiry.trim();
    if (!trimmed) return 'License expiry date is required.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return 'Select a valid date.';
    const expiryDate = new Date(`${trimmed}T23:59:59Z`);
    if (Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
      return 'Driving license must not be expired.';
    }
    return null;
  }, [licenseExpiry]);

  const nidError = useMemo(() => {
    const trimmed = nationalIdLast4.trim();
    if (!trimmed) return null;
    if (!/^\d{4}$/.test(trimmed)) return 'Enter exactly 4 digits.';
    return null;
  }, [nationalIdLast4]);

  const languagesError = useMemo(() => {
    if (selectedLanguages.length === 0) return 'Select at least one language.';
    if (selectedLanguages.length > 6) return 'Maximum 6 languages allowed.';
    return null;
  }, [selectedLanguages]);

  const bioError = useMemo(() => {
    if (bio.trim().length > 500) return 'Bio must be 500 characters or fewer.';
    return null;
  }, [bio]);

  const isProfileValid =
    !licenseError && !expiryError && !nidError && !languagesError && !bioError;

  const handleLanguageSelect = (val: string) => {
    setLanguagesTouched(true);
    setLanguagePickerValue('');
    if (!val) return;
    if (val === '__custom__') {
      setShowCustomLanguage(true);
      setCustomLanguageError(null);
      return;
    }
    setShowCustomLanguage(false);
    if (!selectedLanguages.includes(val) && selectedLanguages.length < 6) {
      setSelectedLanguages((prev) => [...prev, val]);
    }
  };

  const handleAddCustomLanguage = () => {
    const trimmed = customLanguageInput.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setCustomLanguageError('Enter 2 to 20 characters.');
      return;
    }
    const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    if (selectedLanguages.some((l) => l.toLowerCase() === formatted.toLowerCase())) {
      setCustomLanguageError('Language already added.');
      return;
    }
    if (selectedLanguages.length >= 6) {
      setCustomLanguageError('Maximum 6 languages allowed.');
      return;
    }
    setSelectedLanguages((prev) => [...prev, formatted]);
    setCustomLanguageInput('');
    setCustomLanguageError(null);
    setShowCustomLanguage(false);
    setLanguagesTouched(true);
  };

  const handleRemoveLanguage = (lang: string) => {
    setLanguagesTouched(true);
    setSelectedLanguages((prev) => prev.filter((item) => item !== lang));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLicenseTouched(true);
    setExpiryTouched(true);
    setNidTouched(true);
    setLanguagesTouched(true);
    if (!isProfileValid) return;

    setFeedback(null);
    setErrorMsg(null);
    setSavingProfile(true);
    try {
      const saved = await driverService.saveProfile({
        licenseNumber: licenseNumber.trim(),
        licenseExpiry: licenseExpiry.trim(),
        nationalIdLast4: nationalIdLast4.trim() || undefined,
        bio: bio.trim() || null,
        languagesSpoken: selectedLanguages,
      });
      setProfile(saved);
      setFeedback('Driver profile saved.');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitVerification = async () => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await driverService.submitVerification(verificationNotes.trim() || undefined);
      setVerificationNotes('');
      setFeedback('Verification request submitted.');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleVehicleSubmit = async (values: VehicleFormValues) => {
    setFeedback(null);
    setErrorMsg(null);
    setSavingVehicle(true);
    try {
      const payload = {
        make: values.make.trim(),
        model: values.model.trim(),
        year: Number(values.year),
        color: values.color.trim(),
        plateNumber: values.plateNumber.trim(),
        seatCapacity: Number(values.seatCapacity),
        photoUrls: values.photoUrls,
      };
      if (vehicleEditor?.vehicle) {
        await driverService.updateVehicle(vehicleEditor.vehicle.id, payload);
        setFeedback('Vehicle updated.');
      } else {
        await driverService.addVehicle(payload);
        setFeedback('Vehicle added.');
      }
      setVehicleEditor(null);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSavingVehicle(false);
    }
  };

  const handlePublishJourney = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    const originName = originPlace?.name.trim() ?? '';
    const destinationName = destinationPlace?.name.trim() ?? '';
    if (originName.length < 2 || originName.length > 120) {
      setErrorMsg('Enter a departure place. Type your own place or pick one from the list.');
      return;
    }
    if (destinationName.length < 2 || destinationName.length > 120) {
      setErrorMsg('Enter a destination. Type your own place or pick one from the list.');
      return;
    }
    try {
      let departureIso: string | null = null;
      if (!isFlexibleDeparture && departureDate) {
        departureIso = new Date(`${departureDate}T${departureTime || '08:00'}:00+02:00`).toISOString();
      }
      await driverService.publishJourney({
        vehicleId,
        originLocationId: originPlace?.kind === 'reference' ? originPlace.id ?? null : null,
        destinationLocationId:
          destinationPlace?.kind === 'reference' ? destinationPlace.id ?? null : null,
        areaName: areaName.trim() || null,
        originName,
        originLat: originPlace?.lat,
        originLng: originPlace?.lng,
        destinationName,
        destinationLat: destinationPlace?.lat,
        destinationLng: destinationPlace?.lng,
        pickupDescription: pickupDescription.trim() || null,
        pickupRadiusKm,
        isFlexibleDeparture,
        instantBook,
        departureAt: departureIso,
        totalSeats: Number(totalSeats),
        pricePerSeatRwf: Number(pricePerSeatRwf),
        description: journeyDescription.trim() || null,
      });
      setPickupDescription('');
      setJourneyDescription('');
      setFeedback('Trip published.');
      setTab('trips');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleRespondBooking = async (bookingId: string, action: 'ACCEPT' | 'REJECT') => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      await bookingsService.respond(bookingId, action);
      setFeedback(action === 'ACCEPT' ? 'Passenger request accepted.' : 'Passenger request declined.');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 flex items-center justify-center">
        <Loader label="Loading..." />
      </div>
    );
  }

  const activeVehicles = vehicles.filter((v) => v.isActive);
  const scheduledJourneys = journeys.filter(
    (j) => j.status === 'SCHEDULED' || j.status === 'IN_PROGRESS'
  );
  const pendingRequests = requests.filter((r) => r.status === 'PENDING');

  const availableLanguageOptions = [
    ...PRESET_LANGUAGES.filter((lang) => !selectedLanguages.includes(lang)).map((lang) => ({
      value: lang,
      label: lang,
    })),
    { value: '__custom__', label: '+ Add custom language...' },
  ];

  const needsSetup = !profile || activeVehicles.length === 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-12 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">Driver portal</h1>
        <VerificationBadge status={profile?.verificationStatus ?? 'UNVERIFIED'} />
      </div>

      <nav
        className="flex flex-wrap items-center gap-2 border-b border-black/[0.07] pb-4"
        aria-label="Driver portal sections"
      >
        {(
          [
            { key: 'trips', label: 'My trips' },
            { key: 'requests', label: 'Requests', count: pendingRequests.length },
            { key: 'publish', label: 'Publish trip' },
            { key: 'vehicles', label: 'Vehicles' },
            { key: 'profile', label: 'Profile' },
          ] as Array<{ key: DriverTab; label: string; count?: number }>
        ).map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0e0f12] text-white shadow-[0_6px_20px_-12px_rgba(15,23,42,0.5)]'
                  : 'border border-black/[0.08] bg-white text-ink/75 hover:bg-black/[0.04] hover:text-ink'
              }`}
            >
              <span>{item.label}</span>
              {item.count && item.count > 0 ? (
                <span
                  className={`inline-flex items-center justify-center min-w-[1.1rem] h-[1.1rem] px-1 text-[10px] font-semibold rounded-full ${
                    active ? 'bg-white text-[#0e0f12]' : 'bg-[#0e0f12] text-white'
                  }`}
                >
                  {item.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {feedback ? <Alert tone="success">{feedback}</Alert> : null}
      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

      {/* MY TRIPS TAB (Main Driver Home) */}
      {tab === 'trips' ? (
        <div className="flex flex-col gap-6 ryder-animate-in">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <span className="text-xs font-medium text-ink/55">Active trips</span>
              <div className="mt-2 text-3xl font-bold tracking-tight text-ink">
                {scheduledJourneys.length}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTab('requests')}
              className="rounded-2xl border border-black/[0.07] bg-white p-5 text-start transition hover:border-black/20 cursor-pointer"
            >
              <span className="text-xs font-medium text-ink/55">Pending requests</span>
              <div className="mt-2 text-3xl font-bold tracking-tight text-ink">
                {pendingRequests.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTab('vehicles')}
              className="rounded-2xl border border-black/[0.07] bg-white p-5 text-start transition hover:border-black/20 cursor-pointer"
            >
              <span className="text-xs font-medium text-ink/55">Registered vehicles</span>
              <div className="mt-2 text-3xl font-bold tracking-tight text-ink">
                {vehicles.length}
              </div>
            </button>
          </div>

          {needsSetup ? (
            <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-4">
              <h2 className="text-base font-semibold text-ink">Get ready to drive</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-black/[0.07] bg-[#fafafa] p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink/45">
                      Step 1
                    </span>
                    {profile ? <span className="text-[11px] font-semibold text-emerald-700">Done</span> : null}
                  </div>
                  <p className="text-sm font-semibold text-ink">Driver license & profile</p>
                  <Button
                    size="sm"
                    variant={profile ? 'secondary' : 'primary'}
                    onClick={() => setTab('profile')}
                  >
                    {profile ? 'Edit profile' : 'Complete profile'}
                  </Button>
                </div>

                <div className="rounded-2xl border border-black/[0.07] bg-[#fafafa] p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink/45">
                      Step 2
                    </span>
                    {activeVehicles.length > 0 ? (
                      <span className="text-[11px] font-semibold text-emerald-700">Done</span>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-ink">Register your vehicle</p>
                  <Button
                    size="sm"
                    variant={activeVehicles.length > 0 ? 'secondary' : 'primary'}
                    disabled={!profile}
                    onClick={() => setTab('vehicles')}
                  >
                    {activeVehicles.length > 0 ? 'Manage vehicles' : 'Add vehicle'}
                  </Button>
                </div>

                <div className="rounded-2xl border border-black/[0.07] bg-[#fafafa] p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink/45">
                      Step 3
                    </span>
                    {scheduledJourneys.length > 0 ? (
                      <span className="text-[11px] font-semibold text-emerald-700">Done</span>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-ink">Publish your first trip</p>
                  <Button
                    size="sm"
                    disabled={!profile || activeVehicles.length === 0}
                    onClick={() => setTab('publish')}
                  >
                    Publish trip
                  </Button>
                </div>
              </div>
            </section>
          ) : null}

          <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-3">
            <h2 className="text-base font-semibold text-ink">My trips</h2>
            {journeys.length === 0 ? (
              <div className="py-6 flex flex-col items-start gap-3">
                <p className="text-sm text-ink/55">No trips published yet.</p>
                {!needsSetup ? (
                  <Button size="sm" onClick={() => setTab('publish')}>
                    Publish trip
                  </Button>
                ) : null}
              </div>
            ) : (
              journeys.map((j) => (
                <div
                  key={j.id}
                  className="rounded-xl border border-black/[0.07] bg-[#fafafa] p-4 flex flex-col gap-2.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink inline-flex items-center gap-1.5">
                      <span>{j.areaName || j.originName}</span>
                      <span className="text-ink/35">→</span>
                      <span>{j.destinationName}</span>
                    </span>
                    <StatusBadge>{JOURNEY_STATUS_LABEL[j.status]}</StatusBadge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/60">
                    <span>
                      {j.departureAt
                        ? formatKigaliDateTime(j.departureAt, 'en')
                        : 'Flexible departure'}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      {j.instantBook ? <span>Instant book</span> : <span>Approval required</span>}
                    </span>
                    <span>·</span>
                    <span>{j.pickupRadiusKm} km pickup range</span>
                    <span>·</span>
                    <span>
                      {j.availableSeats}/{j.totalSeats} seats
                    </span>
                    <span>·</span>
                    <span className="font-semibold text-ink">
                      {formatRwf(j.pricePerSeatRwf, 'en')} RWF
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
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
                          Start trip
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={async () => {
                            await driverService.cancelJourney(j.id);
                            await loadAll();
                          }}
                        >
                          Cancel trip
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
                        Mark completed
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      ) : null}

      {/* REQUESTS TAB */}
      {tab === 'requests' ? (
        <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-3 ryder-animate-in">
          <h2 className="text-base font-semibold text-ink">Passenger requests</h2>
          {requests.length === 0 ? (
            <p className="text-sm text-ink/55 py-6">No passenger requests yet.</p>
          ) : (
            requests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-black/[0.07] bg-[#fafafa] p-4 flex flex-col gap-2 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {req.passenger?.fullName} ({req.seatsRequested}{' '}
                    {req.seatsRequested === 1 ? 'seat' : 'seats'})
                  </span>
                  <StatusBadge tone={bookingStatusTone(req.status)}>
                    {BOOKING_STATUS_LABEL[req.status]}
                  </StatusBadge>
                </div>
                {req.journey ? (
                  <div className="text-xs text-ink/60">
                    {req.journey.areaName || req.journey.originName} &rarr;{' '}
                    {req.journey.destinationName} (
                    {req.journey.departureAt
                      ? formatKigaliDateTime(req.journey.departureAt, 'en')
                      : 'Flexible departure'}
                    )
                  </div>
                ) : null}
                {req.preferredDepartureTime ? (
                  <div className="text-xs font-medium text-[#16284d]">
                    Preferred departure: {req.preferredDepartureTime}
                  </div>
                ) : null}
                {req.passengerPickupLat && req.passengerPickupLng ? (
                  <div className="text-xs flex flex-wrap items-center gap-2 text-ink/70">
                    <span>
                      Pickup: {req.passengerPickupLat}, {req.passengerPickupLng}
                    </span>
                    {req.withinPickupRadius !== null ? (
                      <StatusBadge tone={req.withinPickupRadius ? 'success' : 'warning'}>
                        {req.withinPickupRadius ? 'Within range' : 'Outside range'}
                      </StatusBadge>
                    ) : null}
                  </div>
                ) : null}
                {req.pickupNote ? <div className="text-xs text-ink/75">{req.pickupNote}</div> : null}
                <div className="flex flex-wrap gap-2 pt-1">
                  {req.status === 'PENDING' ? (
                    <>
                      <Button size="sm" onClick={() => handleRespondBooking(req.id, 'ACCEPT')}>
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleRespondBooking(req.id, 'REJECT')}
                      >
                        Decline
                      </Button>
                    </>
                  ) : null}
                  {req.passenger ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate('/messages')}
                    >
                      Message
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </section>
      ) : null}

      {/* PUBLISH TRIP TAB */}
      {tab === 'publish' ? (
        <section className="ryder-animate-in">
          <div className="max-w-3xl rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-4">
            <h2 className="text-base font-semibold text-ink">Publish a trip</h2>
            {!profile ? (
              <div className="flex flex-col items-start gap-3">
                <Alert tone="warning">Complete your driver profile before publishing a trip.</Alert>
                <Button size="sm" onClick={() => setTab('profile')}>
                  Complete profile
                </Button>
              </div>
            ) : activeVehicles.length === 0 ? (
              <div className="flex flex-col items-start gap-3">
                <Alert tone="warning">Register an active vehicle before publishing a trip.</Alert>
                <Button size="sm" onClick={() => setTab('vehicles')}>
                  Add vehicle
                </Button>
              </div>
            ) : (
              <form onSubmit={handlePublishJourney} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField id="jrn-veh" label="Vehicle">
                  <Select
                    id="jrn-veh"
                    value={vehicleId}
                    onChange={setVehicleId}
                    options={activeVehicles.map((v) => ({
                      value: v.id,
                      label: `${v.make} ${v.model} (${v.plateNumber})`,
                    }))}
                  />
                </FormField>
                <FormField id="jrn-area" label="Pickup area">
                  <input
                    id="jrn-area"
                    className="ryder-input"
                    placeholder="e.g. Musanze"
                    value={areaName}
                    onChange={(e) => setAreaName(e.target.value)}
                  />
                </FormField>
                <FormField id="jrn-origin" label="Departure">
                  <PlacePicker
                    id="jrn-origin"
                    locations={locations}
                    value={originPlace}
                    onChange={(place) => {
                      setOriginPlace(place);
                      if (place?.kind === 'reference') {
                        const loc = locations.find((l) => l.id === place.id);
                        if (loc && !areaName) setAreaName(loc.district);
                      }
                    }}
                    placeholder="Type a place, e.g. your village or street"
                  />
                </FormField>
                <FormField id="jrn-dest" label="Destination">
                  <PlacePicker
                    id="jrn-dest"
                    locations={locations}
                    value={destinationPlace}
                    onChange={setDestinationPlace}
                    placeholder="Type a place, e.g. where you go"
                  />
                </FormField>

                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label htmlFor="jrn-radius" className="text-xs font-medium text-ink/75">
                    Pickup radius: {pickupRadiusKm} km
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
                  <FormField id="jrn-pickup" label="Pickup point details">
                    <input
                      id="jrn-pickup"
                      className="ryder-input"
                      placeholder="e.g. Main gate or bus park"
                      value={pickupDescription}
                      onChange={(e) => setPickupDescription(e.target.value)}
                    />
                  </FormField>
                </div>

                <label className="sm:col-span-2 flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFlexibleDeparture}
                    onChange={(e) => setIsFlexibleDeparture(e.target.checked)}
                  />
                  <span>Flexible departure time</span>
                </label>

                <label className="sm:col-span-2 flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={instantBook}
                    onChange={(e) => setInstantBook(e.target.checked)}
                  />
                  <span>Instant booking (auto-confirm seats without manual approval)</span>
                </label>

                {!isFlexibleDeparture ? (
                  <>
                    <FormField id="jrn-date" label="Departure date">
                      <DatePicker
                        id="jrn-date"
                        value={departureDate}
                        locale="en"
                        clearable={false}
                        onChange={setDepartureDate}
                      />
                    </FormField>
                    <FormField id="jrn-time" label="Departure time">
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

                <FormField id="jrn-seats" label="Available seats">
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
                <FormField id="jrn-price" label="Price per seat (RWF)">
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
                  <FormField id="jrn-desc" label="Trip notes (optional)">
                    <input
                      id="jrn-desc"
                      className="ryder-input"
                      placeholder="Luggage space, stops along the way..."
                      value={journeyDescription}
                      onChange={(e) => setJourneyDescription(e.target.value)}
                    />
                  </FormField>
                </div>
                <div className="sm:col-span-2 pt-2">
                  <Button type="submit" size="lg" className="w-full">
                    Publish trip
                  </Button>
                </div>
              </form>
            )}
          </div>
        </section>
      ) : null}

      {/* VEHICLES TAB */}
      {tab === 'vehicles' ? (
        <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-5 ryder-animate-in">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Your vehicles</h2>
              <p className="mt-0.5 text-xs text-ink/55">
                {vehicles.length === 0
                  ? 'No vehicles yet.'
                  : `${vehicles.length} registered · ${activeVehicles.length} active`}
              </p>
            </div>
            <Button
              size="sm"
              disabled={!profile}
              onClick={() => setVehicleEditor({ vehicle: null })}
            >
              Add vehicle
            </Button>
          </div>

          {!profile ? (
            <Alert tone="warning">Complete your driver profile before adding a vehicle.</Alert>
          ) : vehicles.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-black/10 p-6">
              <p className="text-sm text-ink/60">Add a car to start publishing trips.</p>
              <Button size="sm" onClick={() => setVehicleEditor({ vehicle: null })}>
                Add vehicle
              </Button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {vehicles.map((v) => (
                <li
                  key={v.id}
                  className="rounded-2xl border border-black/[0.07] bg-[#fafafa] overflow-hidden flex flex-col"
                >
                  <div className="grid grid-cols-2 gap-px bg-black/[0.06]">
                    {v.photoUrls && v.photoUrls.length > 0 ? (
                      v.photoUrls.slice(0, 4).map((url, index) => (
                        <div key={`${v.id}-${index}`} className="aspect-[4/3] bg-white overflow-hidden">
                          <img
                            src={url}
                            alt={`${v.make} ${v.model} photo ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))
                    ) : (
                      <div className="col-span-2 h-36 bg-white grid place-items-center text-ink/25">
                        <Car className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-ink">
                          {v.make} {v.model}
                        </div>
                        <div className="mt-0.5 text-xs text-ink/55">
                          {v.year} · {v.color} · {v.seatCapacity} seats
                        </div>
                        <div className="mt-1 font-mono text-xs font-semibold text-ink/75">
                          {v.plateNumber}
                        </div>
                      </div>
                      <StatusBadge tone={v.isActive ? 'success' : 'warning'}>
                        {v.isActive ? 'Active' : 'Inactive'}
                      </StatusBadge>
                    </div>

                    <div className="mt-auto flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setVehicleEditor({ vehicle: v })}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await driverService.toggleVehicleActive(v.id, !v.isActive);
                          await loadAll();
                        }}
                      >
                        {v.isActive ? 'Set inactive' : 'Set active'}
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {/* PROFILE TAB */}
      {tab === 'profile' ? (
        <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-5 max-w-2xl ryder-animate-in">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">Driver profile</h2>
            <VerificationBadge status={profile?.verificationStatus ?? 'UNVERIFIED'} />
          </div>

          {!profile || profile.verificationStatus !== 'VERIFIED' ? (
            <Alert tone="warning">
              Complete your license details and submit for verification to earn the Verified driver badge.
            </Alert>
          ) : null}

          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="drv-license" className="block text-xs font-medium text-ink/75">
                Driver license number <span className="text-rose-600">*</span>
              </label>
              <input
                id="drv-license"
                required
                placeholder="e.g. DL-RW-102938"
                className={`auth-input ${
                  licenseTouched && licenseError ? '!border-b-rose-500' : ''
                }`}
                value={licenseNumber}
                onChange={(e) => {
                  setLicenseNumber(e.target.value);
                  if (!licenseTouched) setLicenseTouched(true);
                }}
                onBlur={() => setLicenseTouched(true)}
              />
              {licenseTouched && licenseError ? (
                <p className="mt-1 text-[11px] text-rose-600">{licenseError}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="drv-expiry" className="block text-xs font-medium text-ink/75 mb-1">
                License expiry <span className="text-rose-600">*</span>
              </label>
              <DatePicker
                id="drv-expiry"
                value={licenseExpiry}
                locale="en"
                clearable={false}
                onChange={(next) => {
                  setLicenseExpiry(next);
                  setExpiryTouched(true);
                }}
              />
              {expiryTouched && expiryError ? (
                <p className="mt-1 text-[11px] text-rose-600">{expiryError}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="drv-nid" className="block text-xs font-medium text-ink/75">
                National ID (last 4 digits)
              </label>
              <input
                id="drv-nid"
                inputMode="numeric"
                maxLength={4}
                placeholder="1234"
                className={`auth-input ${nidTouched && nidError ? '!border-b-rose-500' : ''}`}
                value={nationalIdLast4}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setNationalIdLast4(digits);
                  if (!nidTouched) setNidTouched(true);
                }}
                onBlur={() => setNidTouched(true)}
              />
              {nidTouched && nidError ? (
                <p className="mt-1 text-[11px] text-rose-600">{nidError}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="drv-lang-select" className="block text-xs font-medium text-ink/75 mb-1">
                Languages spoken <span className="text-rose-600">*</span>
              </label>
              <Select
                id="drv-lang-select"
                value={languagePickerValue}
                placeholder="Add a language..."
                onChange={handleLanguageSelect}
                options={availableLanguageOptions}
              />
              {languagesTouched && languagesError ? (
                <p className="mt-1 text-[11px] text-rose-600">{languagesError}</p>
              ) : null}
            </div>

            <div className="sm:col-span-2 flex flex-col gap-2.5">
              {selectedLanguages.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedLanguages.map((lang) => (
                    <span
                      key={lang}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#fafafa] px-3 py-1 text-xs font-medium text-ink"
                    >
                      <span>{lang}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${lang}`}
                        onClick={() => handleRemoveLanguage(lang)}
                        className="rounded-full p-0.5 text-ink/45 hover:bg-black/10 hover:text-ink cursor-pointer"
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}

              {showCustomLanguage ? (
                <div className="flex items-end gap-2 pt-1">
                  <div className="flex-1">
                    <label
                      htmlFor="drv-custom-lang"
                      className="block text-[11px] font-medium text-ink/65"
                    >
                      Custom language
                    </label>
                    <input
                      id="drv-custom-lang"
                      placeholder="e.g. Lingala"
                      maxLength={20}
                      className={`auth-input ${
                        customLanguageError ? '!border-b-rose-500' : ''
                      }`}
                      value={customLanguageInput}
                      onChange={(e) => {
                        setCustomLanguageInput(e.target.value);
                        if (customLanguageError) setCustomLanguageError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomLanguage();
                        }
                      }}
                    />
                    {customLanguageError ? (
                      <p className="mt-1 text-[11px] text-rose-600">{customLanguageError}</p>
                    ) : null}
                  </div>
                  <Button type="button" size="sm" onClick={handleAddCustomLanguage}>
                    Add
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setShowCustomLanguage(false);
                      setCustomLanguageInput('');
                      setCustomLanguageError(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <label htmlFor="drv-bio" className="block text-xs font-medium text-ink/75">
                  Short bio
                </label>
                <span className="text-[11px] text-ink/45">{bio.trim().length}/500</span>
              </div>
              <textarea
                id="drv-bio"
                rows={2}
                placeholder="Tell passengers a little about your commute..."
                className={`ryder-input ${bioError ? '!border-b-rose-500' : ''}`}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
              {bioError ? <p className="mt-1 text-[11px] text-rose-600">{bioError}</p> : null}
            </div>

            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" disabled={savingProfile || !isProfileValid}>
                {savingProfile ? 'Saving...' : 'Save profile'}
              </Button>
            </div>
          </form>

          {profile && profile.verificationStatus !== 'VERIFIED' ? (
            <div className="border-t border-black/[0.06] pt-4 flex flex-col gap-3">
              <FormField id="drv-ver-notes" label="Verification notes (optional)">
                <input
                  id="drv-ver-notes"
                  className="ryder-input"
                  placeholder="Any notes for the verification team"
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                />
              </FormField>
              <div>
                <Button variant="secondary" size="sm" onClick={handleSubmitVerification}>
                  Submit for verification
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {vehicleEditor ? (
        <VehicleFormModal
          vehicle={vehicleEditor.vehicle}
          saving={savingVehicle}
          onClose={() => setVehicleEditor(null)}
          onSubmit={handleVehicleSubmit}
        />
      ) : null}
    </div>
  );
}
