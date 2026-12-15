import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  LocateFixed,
  Minus,
  Navigation,
  Plus,
  ShieldCheck,
  Smartphone,
  Star,
  User,
  X,
  Zap,
} from 'lucide-react';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import type { DriverReviewSummary, Journey, PaymentMethod } from '../types/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ridesService } from '../services/ridesService.ts';
import { bookingsService } from '../services/bookingsService.ts';
import { reviewsService } from '../services/reviewsService.ts';
import { haversineKm } from '../services/mapProvider.ts';
import { ApiError } from '../services/apiClient.ts';
import { firstNameOnly, formatKigaliDateTime, formatRwf, sanitizePhoneInput } from '../utils/format.ts';
import { getVehicleImageUrl } from '../utils/carImage.ts';
import { SeatAvailabilityIcons } from '../components/SeatAvailabilityIcons.tsx';
import { VerificationBadge } from '../components/VerificationBadge.tsx';
import { MessageThreadPanel } from '../components/MessageThreadPanel.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';
import { Loader } from '../components/ui/Loader.tsx';

interface RwandaMobileValidation {
  valid: boolean;
  operator: 'MTN MoMo' | 'Airtel Money' | null;
  e164: string | null;
  error: string | null;
}

function validateRwandaMobile(raw: string): RwandaMobileValidation {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      operator: null,
      e164: null,
      error: 'Phone number is required.',
    };
  }

  const parsed = parsePhoneNumberFromString(trimmed, 'RW');
  if (!parsed || !parsed.isValid() || parsed.country !== 'RW') {
    return {
      valid: false,
      operator: null,
      e164: null,
      error: 'Enter a valid MTN (078/079) or Airtel (072/073) number.',
    };
  }

  const national = parsed.nationalNumber; // 9 digits in Rwanda, e.g. 788123456
  if (/^7[89]\d{7}$/.test(national)) {
    return {
      valid: true,
      operator: 'MTN MoMo',
      e164: parsed.number,
      error: null,
    };
  }
  if (/^7[23]\d{7}$/.test(national)) {
    return {
      valid: true,
      operator: 'Airtel Money',
      e164: parsed.number,
      error: null,
    };
  }

  return {
    valid: false,
    operator: null,
    e164: null,
    error: 'Only MTN (078/079) or Airtel (072/073) numbers are supported.',
  };
}

export function RideDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [journey, setJourney] = useState<Journey | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [driverReviews, setDriverReviews] = useState<DriverReviewSummary | null>(null);
  const [hasBookedThisRide, setHasBookedThisRide] = useState(false);

  useEffect(() => {
    const driverProfileId = journey?.driverProfile?.id;
    if (!driverProfileId) return;
    let active = true;
    void reviewsService
      .listForDriver(driverProfileId)
      .then((data) => {
        if (active) setDriverReviews(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [journey?.driverProfile?.id]);

  // A passenger can only start a chat with the driver after booking this ride.
  useEffect(() => {
    if (!user?.id || !id) {
      setHasBookedThisRide(false);
      return;
    }
    let active = true;
    void bookingsService
      .listMine()
      .then((bookings) => {
        if (!active) return;
        setHasBookedThisRide(
          bookings.some(
            (booking) =>
              booking.journeyId === id &&
              !['REJECTED', 'CANCELLED', 'REFUNDED'].includes(booking.status)
          )
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user?.id, id]);

  const [seatsRequested, setSeatsRequested] = useState(1);
  const [preferredDepartureTime, setPreferredDepartureTime] = useState('09:00');
  const [preferredTimeTouched, setPreferredTimeTouched] = useState(false);
  const [pickupNote, setPickupNote] = useState('');
  const [pickedCoords, setPickedCoords] = useState<[number, number] | null>(null);

  // Landscape Multistep Payment Modal state
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MOMO');
  const [payerPhone, setPayerPhone] = useState('');
  const [payerPhoneTouched, setPayerPhoneTouched] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestNameTouched, setGuestNameTouched] = useState(false);
  const [guestEmail, setGuestEmail] = useState('');
  const [guestEmailTouched, setGuestEmailTouched] = useState(false);
  const [guestPhone, setGuestPhone] = useState('');
  const [guestPhoneTouched, setGuestPhoneTouched] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);

  useEffect(() => {
    if (user?.phone && !payerPhone) {
      setPayerPhone(user.phone);
    }
  }, [user?.phone, payerPhone]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    ridesService
      .getJourney(id)
      .then((data) => {
        setJourney(data);
        setErrorMsg(null);
      })
      .catch((err) => {
        setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const withinRange = useMemo(() => {
    if (!journey || !pickedCoords) return null;
    const dist = haversineKm(
      journey.originLat,
      journey.originLng,
      pickedCoords[0],
      pickedCoords[1]
    );
    return dist <= journey.pickupRadiusKm;
  }, [journey, pickedCoords]);

  const guestNameError = useMemo(() => {
    const trimmed = guestName.trim();
    if (!trimmed) return 'Full name is required.';
    if (trimmed.length < 2) return 'Enter at least 2 characters.';
    return null;
  }, [guestName]);

  const guestEmailError = useMemo(() => {
    const trimmed = guestEmail.trim();
    if (!trimmed) return 'Email is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Enter a valid email address.';
    return null;
  }, [guestEmail]);

  const guestPhoneValidation = useMemo(() => validateRwandaMobile(guestPhone), [guestPhone]);

  const effectivePayerInput = payerPhone || guestPhone;
  const payerPhoneValidation = useMemo(
    () => validateRwandaMobile(effectivePayerInput),
    [effectivePayerInput]
  );

  const preferredTimeError = useMemo(() => {
    if (!journey?.isFlexibleDeparture) return null;
    if (!preferredDepartureTime.trim()) return 'Select your preferred departure time.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(preferredDepartureTime.trim())) {
      return 'Enter a valid time (HH:MM).';
    }
    return null;
  }, [journey?.isFlexibleDeparture, preferredDepartureTime]);

  const canContinueStepOne = user
    ? true
    : !guestNameError && !guestEmailError && guestPhoneValidation.valid;
  const canConfirmStepTwo = paymentMethod === 'PAY_ON_MEET' || payerPhoneValidation.valid;

  const handleShareMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPickedCoords([
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6)),
        ]);
      },
      () => {
        setBookingError('Location access was denied. Enter a pickup note instead.');
      }
    );
  };

  const openCheckoutModal = () => {
    setBookingError(null);
    setBookingMsg(null);
    if (journey?.isFlexibleDeparture && preferredTimeError) {
      setPreferredTimeTouched(true);
      return;
    }
    setCheckoutStep(1);
    setCheckoutOpen(true);
  };

  const handleStepOneContinue = () => {
    setBookingError(null);
    if (!user) {
      setGuestNameTouched(true);
      setGuestEmailTouched(true);
      setGuestPhoneTouched(true);
      if (guestNameError || guestEmailError || !guestPhoneValidation.valid) {
        return;
      }
      if (!payerPhone && guestPhone.trim()) {
        setPayerPhone(guestPhone.trim());
      }
    }
    setCheckoutStep(2);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!journey) return;
    if (paymentMethod === 'MOMO') {
      setPayerPhoneTouched(true);
      if (!payerPhoneValidation.valid) {
        return;
      }
    }
    setBookingMsg(null);
    setBookingError(null);
    setSubmittingBooking(true);
    try {
      const effectivePayerPhone =
        paymentMethod === 'MOMO'
          ? payerPhoneValidation.e164 || effectivePayerInput.trim() || undefined
          : undefined;
      const booking = user
        ? await bookingsService.requestSeats({
            journeyId: journey.id,
            seatsRequested,
            preferredDepartureTime: journey.isFlexibleDeparture ? preferredDepartureTime : undefined,
            pickupNote: pickupNote.trim() || undefined,
            passengerPickupLat: pickedCoords?.[0] ?? null,
            passengerPickupLng: pickedCoords?.[1] ?? null,
            paymentMethod,
            payerPhone: effectivePayerPhone,
          })
        : (
            await bookingsService.requestGuestSeats({
              journeyId: journey.id,
              seatsRequested,
              preferredDepartureTime: journey.isFlexibleDeparture ? preferredDepartureTime : undefined,
              passengerName: guestName.trim(),
              passengerEmail: guestEmail.trim().toLowerCase(),
              passengerPhone: guestPhoneValidation.e164 || guestPhone.trim(),
              preferredLocale: 'en',
              pickupNote: pickupNote.trim() || undefined,
              passengerPickupLat: pickedCoords?.[0] ?? null,
              passengerPickupLng: pickedCoords?.[1] ?? null,
              paymentMethod,
              payerPhone: effectivePayerPhone,
            })
          ).booking;
      if (!user) {
        await refreshUser();
      }
      setBookingMsg(
        paymentMethod === 'MOMO'
          ? 'Payment prompt sent to your phone. Approve it with your PIN. Your seat is booked only after the payment is confirmed.'
          : journey.instantBook
            ? 'Booking confirmed! Your seats are reserved.'
            : 'Seat request sent to the driver!'
      );
      setTimeout(() => {
        setCheckoutOpen(false);
        navigate(`/bookings/${booking.id}`);
      }, paymentMethod === 'MOMO' ? 2200 : 1200);
    } catch (err) {
      setBookingError(
        err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!journey) return;
    try {
      await bookingsService.submitReport({
        reportedUserId: journey.driverProfile.userId,
        journeyId: journey.id,
        reason: reportReason,
        details: reportDetails,
      });
      setReportSuccess(true);
      setReportReason('');
      setReportDetails('');
    } catch (err) {
      setBookingError(
        err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
      );
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 flex items-center justify-center">
        <Loader label="Loading..." />
      </div>
    );
  }

  if (errorMsg || !journey) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Alert tone="danger">{errorMsg || 'Ride not found.'}</Alert>
        <Link to="/search" className="text-sm font-medium text-[var(--color-brand)] underline">
          Back to search
        </Link>
      </div>
    );
  }

  const isOwnJourney = user?.id === journey.driverProfile.userId;
  const maxRequestable = Math.max(1, journey.availableSeats);
  const totalAmount = journey.pricePerSeatRwf * seatsRequested;
  const originLabel = journey.areaName || journey.originName;
  const totalSeats = Math.max(journey.totalSeats || 0, journey.availableSeats, 1);
  const seatsLabel =
    journey.availableSeats <= 0
      ? 'Full'
      : `${journey.availableSeats} ${journey.availableSeats === 1 ? 'seat' : 'seats'} left`;

  const driverFirstName = firstNameOnly(journey.driverProfile.user.fullName);
  const driverInitial = driverFirstName[0]?.toUpperCase() || '';
  const vehicleImage = getVehicleImageUrl(journey.vehicle);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-12 flex flex-col gap-5">
      <div>
        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16284d] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to search</span>
        </Link>
      </div>

      {/* Full-width Car Hero */}
      <div className="relative h-[240px] sm:h-[320px] lg:h-[360px] w-full overflow-hidden rounded-3xl border border-black/[0.08] bg-slate-100 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.3)]">
        <img
          src={vehicleImage}
          alt={`${journey.vehicle.make} ${journey.vehicle.model}`}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-5 py-4 sm:px-7 sm:py-5 text-white flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-white/75">
              {journey.vehicle.year} · {journey.vehicle.color}
            </p>
            <p className="text-lg sm:text-xl font-bold tracking-tight">
              {journey.vehicle.make} {journey.vehicle.model}
            </p>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-semibold backdrop-blur-md ring-1 ring-white/25">
            {journey.vehicle.plateNumber}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Title & Coroute Seat Availability */}
          <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)]">
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
              {originLabel} &rarr; {journey.destinationName}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-ink/60">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-ink/40" aria-hidden="true" />
                {journey.departureAt
                  ? formatKigaliDateTime(journey.departureAt, 'en')
                  : 'Flexible departure'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {journey.vehicle.make} {journey.vehicle.model} ({journey.vehicle.year})
              </span>
            </p>

            {/* Coroute standing-person seat icons */}
            <div className="mt-4 flex flex-wrap items-center gap-3 pt-1">
              <SeatAvailabilityIcons
                available={journey.availableSeats}
                total={totalSeats}
                label={seatsLabel}
                size={24}
                openColor="#10B981"
                takenColor="#CBD5E1"
              />
              <span className="text-sm font-medium text-ink/75">{seatsLabel}</span>
            </div>

            {journey.description ? (
              <p className="mt-4 border-t border-black/[0.06] pt-3.5 text-sm leading-relaxed text-ink/70">
                {journey.description}
              </p>
            ) : null}
          </section>

          {/* Route Timeline */}
          <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)]">
            <h2 className="text-base font-semibold text-ink">Route</h2>
            <div className="mt-4 flex gap-3.5">
              <div className="flex flex-col items-center pt-1" aria-hidden="true">
                <span className="h-3 w-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/15" />
                <span className="my-1.5 h-12 w-0.5 bg-slate-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="my-1.5 h-12 w-0.5 bg-slate-200" />
                <span className="h-3 w-3 rounded-full bg-[#0e0f12] ring-4 ring-black/10" />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">
                    Departure
                  </p>
                  <p className="mt-0.5 text-[15px] font-semibold text-ink">{originLabel}</p>
                  {journey.pickupDescription ? (
                    <p className="text-xs text-ink/60">{journey.pickupDescription}</p>
                  ) : null}
                </div>

                <div>
                  <p className="text-xs font-medium text-ink/55">
                    {journey.acceptsEnRoutePickups
                      ? `En-route pickups open (Pickup range: ${journey.pickupRadiusKm} km)`
                      : `Pickup range: ${journey.pickupRadiusKm} km`}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">
                    Destination
                  </p>
                  <p className="mt-0.5 text-[15px] font-semibold text-ink">
                    {journey.destinationName}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Vehicle & Driver Section (no icon next to Vehicle information) */}
          <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)]">
            <h2 className="text-base font-semibold text-ink">Vehicle information</h2>
            {journey.vehicle.photoUrls && journey.vehicle.photoUrls.length > 0 ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {journey.vehicle.photoUrls.slice(0, 4).map((url, index) => (
                  <a
                    key={`${index}-${url.slice(-12)}`}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="block aspect-[4/3] overflow-hidden rounded-xl border border-black/[0.07] bg-[#fafafa]"
                  >
                    <img
                      src={url}
                      alt={`${journey.vehicle.make} ${journey.vehicle.model} photo ${index + 1}`}
                      className="h-full w-full object-cover transition duration-200 hover:scale-[1.03]"
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            ) : null}
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-ink/50">Vehicle</dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink">
                  {journey.vehicle.make} {journey.vehicle.model}
                </dd>
              </div>
              <div>
                <dt className="text-ink/50">Year</dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink">{journey.vehicle.year}</dd>
              </div>
              <div>
                <dt className="text-ink/50">Color</dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink">{journey.vehicle.color}</dd>
              </div>
              <div>
                <dt className="text-ink/50">Plate number</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-ink">
                  {journey.vehicle.plateNumber}
                </dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-black/[0.06] pt-4 flex items-center gap-3.5">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#eef5ff] text-base font-bold text-[#16284d]">
                {driverInitial || <User className="h-5 w-5" aria-hidden="true" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold text-ink">
                    Driven by {driverFirstName}
                  </span>
                  <VerificationBadge
                    status={journey.driverProfile.verificationStatus}
                    hideIfUnverified
                  />
                  {driverReviews && driverReviews.totalReviews > 0 && driverReviews.averageRating ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink/70">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                      {driverReviews.averageRating.toFixed(1)} ({driverReviews.totalReviews})
                    </span>
                  ) : null}
                </div>
                {journey.driverProfile.languagesSpoken.length > 0 ? (
                  <p className="mt-0.5 text-xs text-ink/55">
                    Languages spoken: {journey.driverProfile.languagesSpoken.join(', ')}
                  </p>
                ) : null}
              </div>
            </div>
            {journey.driverProfile.bio ? (
              <p className="mt-3 text-sm leading-relaxed text-ink/70">
                {journey.driverProfile.bio}
              </p>
            ) : null}

            {driverReviews && driverReviews.reviews.length > 0 ? (
              <div className="mt-4 border-t border-black/[0.06] pt-3.5 flex flex-col gap-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink/45">
                  Passenger reviews
                </h3>
                {driverReviews.reviews.slice(0, 3).map((item) => (
                  <div key={item.id} className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-ink">
                        {item.passenger.fullName}
                      </span>
                      <span className="flex items-center gap-0.5" aria-label={`${item.rating} of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3 w-3 ${
                              star <= item.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                    </div>
                    {item.comment ? (
                      <p className="text-xs leading-relaxed text-ink/70">{item.comment}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* Rules of the road */}
          <section className="rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)]">
            <h2 className="text-base font-semibold text-ink">Rules of the road</h2>
            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-ink/75">
              <li className="flex items-center gap-2">
                <Navigation className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>
                  {journey.acceptsEnRoutePickups
                    ? 'En-route pickups open'
                    : `Pickup range: ${journey.pickupRadiusKm} km`}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#16284d] shrink-0" aria-hidden="true" />
                <span>Mobile Money & Cash accepted</span>
              </li>
              <li className="flex items-center gap-2">
                {journey.instantBook ? (
                  <Zap className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <Clock className="h-4 w-4 text-ink/55 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {journey.instantBook
                    ? 'Instant booking (auto-confirmed)'
                    : 'Requires driver approval'}
                </span>
              </li>
              {journey.driverProfile.verificationStatus === 'VERIFIED' ? (
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Verified driver</span>
                </li>
              ) : null}
            </ul>
          </section>

          {user && !isOwnJourney && hasBookedThisRide ? (
            <section id="chat">
              <MessageThreadPanel
                journeyId={journey.id}
                peerUserId={journey.driverProfile.userId}
                peerName={driverFirstName}
              />
            </section>
          ) : null}

          {user ? (
            <section className="ryder-surface p-4">
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-text)] cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Report this ride</span>
              </button>

              {reportSuccess ? (
                <Alert tone="success" className="mt-3">
                  Report submitted. Thank you for helping keep Ryder safe.
                </Alert>
              ) : null}

              {showReport ? (
                <form onSubmit={handleReportSubmit} className="mt-3 flex flex-col gap-3">
                  <FormField id="report-reason" label="Reason">
                    <input
                      id="report-reason"
                      required
                      className="ryder-input"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                    />
                  </FormField>
                  <FormField id="report-details" label="Details">
                    <textarea
                      id="report-details"
                      required
                      minLength={10}
                      rows={3}
                      className="ryder-input"
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                    />
                  </FormField>
                  <Button type="submit" variant="secondary" size="sm">
                    Submit report
                  </Button>
                </form>
              ) : null}
            </section>
          ) : null}
        </div>

        {/* Clean Booking Card with Simple "Pay & book" Button */}
        <aside className="lg:col-span-5 rounded-2xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] flex flex-col gap-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2 border-b border-black/[0.06] pb-3.5">
            <div className="flex flex-col">
              <span className="text-sm text-ink/55">per seat</span>
              <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-ink/70">
                {journey.instantBook ? (
                  <>
                    <Zap className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                    <span>Instant book</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-3 w-3 text-ink/45" aria-hidden="true" />
                    <span>Driver approval</span>
                  </>
                )}
              </span>
            </div>
            <span className="text-2xl font-bold tracking-tight text-ink">
              {formatRwf(journey.pricePerSeatRwf, 'en')} RWF
            </span>
          </div>

          {isOwnJourney ? (
            <Alert tone="warning">You cannot book seats on your own ride.</Alert>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Tactile Seat Stepper */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-ink">Number of seats</span>
                  <span className="text-xs font-medium text-emerald-700">{seatsLabel}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-black/[0.08] bg-[#fafafa] px-3 py-2.5">
                  <button
                    type="button"
                    aria-label="Decrease seats"
                    disabled={journey.availableSeats < 1 || seatsRequested <= 1}
                    onClick={() => setSeatsRequested((prev) => Math.max(1, prev - 1))}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-black/10 bg-white text-ink transition hover:border-black/25 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-bold tabular-nums tracking-tight text-ink">
                        {seatsRequested}
                      </span>
                      <span className="text-xs font-medium text-ink/55">
                        {seatsRequested === 1 ? 'seat' : 'seats'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {Array.from({ length: Math.min(maxRequestable, 6) }, (_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 w-4 rounded-full transition-colors ${
                            idx < seatsRequested ? 'bg-[#0e0f12]' : 'bg-black/10'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Increase seats"
                    disabled={journey.availableSeats < 1 || seatsRequested >= maxRequestable}
                    onClick={() => setSeatsRequested((prev) => Math.min(maxRequestable, prev + 1))}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0e0f12] text-white transition hover:bg-[#2a2c33] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {journey.isFlexibleDeparture ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="booking-preferred-time"
                      className="text-sm font-medium text-ink"
                    >
                      Preferred departure time <span className="text-rose-600">*</span>
                    </label>
                    <span className="text-[11px] text-ink/55">Flexible ride</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['07:00', '09:00', '12:00', '15:00', '18:00'].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setPreferredDepartureTime(slot);
                          setPreferredTimeTouched(true);
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                          preferredDepartureTime === slot
                            ? 'bg-[#0e0f12] text-white'
                            : 'border border-black/10 bg-[#fafafa] text-ink/75 hover:border-black/25'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  <input
                    id="booking-preferred-time"
                    type="time"
                    required
                    className={`ryder-input ${
                      preferredTimeTouched && preferredTimeError ? '!border-b-rose-500' : ''
                    }`}
                    value={preferredDepartureTime}
                    onChange={(e) => {
                      setPreferredDepartureTime(e.target.value);
                      if (!preferredTimeTouched) setPreferredTimeTouched(true);
                    }}
                    onBlur={() => setPreferredTimeTouched(true)}
                  />
                  {preferredTimeTouched && preferredTimeError ? (
                    <p className="text-[11px] text-rose-600">{preferredTimeError}</p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleShareMyLocation}
                >
                  <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Share my pickup pin</span>
                </Button>
                {pickedCoords ? (
                  <div className="text-xs flex flex-col gap-1">
                    <span className="text-ink/55">
                      Pin selected: {pickedCoords[0]}, {pickedCoords[1]}
                    </span>
                    {withinRange !== null ? (
                      <span
                        className={
                          withinRange
                            ? 'text-emerald-700 font-medium'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {withinRange
                          ? `Within ${journey.pickupRadiusKm} km pickup range`
                          : `Outside ${journey.pickupRadiusKm} km pickup range`}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <FormField id="booking-pickup-note" label="Where should the driver pick you up? (optional)">
                <textarea
                  id="booking-pickup-note"
                  rows={2}
                  className="ryder-input"
                  placeholder="Describe your location or landmark"
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                />
              </FormField>

              <div className="flex items-center justify-between text-sm py-2.5 border-t border-black/[0.06]">
                <span className="text-ink/60">Total</span>
                <span className="text-lg font-bold text-ink">
                  {formatRwf(totalAmount, 'en')} RWF
                </span>
              </div>

              <Button
                type="button"
                size="lg"
                disabled={journey.availableSeats < 1}
                onClick={openCheckoutModal}
              >
                Pay & book ({formatRwf(totalAmount, 'en')} RWF)
              </Button>
            </div>
          )}
        </aside>
      </div>

      {/* Landscape Multi-step Payment & Booking Modal (steps on left side) */}
      {checkoutOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Complete your booking"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => !submittingBooking && setCheckoutOpen(false)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl grid grid-cols-1 md:grid-cols-[248px_1fr]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Sidebar: Steps + Trip Summary */}
            <div className="bg-[#f8fafc] border-b md:border-b-0 md:border-r border-black/[0.06] p-5 sm:p-6 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/45">
                  Checkout
                </p>
                <ol className="mt-4 flex md:flex-col gap-3">
                  <li className="flex-1 md:flex-none">
                    <button
                      type="button"
                      disabled={submittingBooking}
                      onClick={() => setCheckoutStep(1)}
                      className="w-full flex items-center gap-3 text-start cursor-pointer"
                    >
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors ${
                          checkoutStep === 1
                            ? 'bg-[#0e0f12] text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {checkoutStep === 2 ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          '1'
                        )}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            checkoutStep === 1 ? 'text-ink' : 'text-ink/70'
                          }`}
                        >
                          {user ? 'Payment method' : 'Details & payment'}
                        </p>
                        <p className="hidden md:block text-[11px] text-ink/50">
                          Choose how to pay
                        </p>
                      </div>
                    </button>
                  </li>

                  <li className="flex-1 md:flex-none">
                    <div className="flex items-center gap-3">
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors ${
                          checkoutStep === 2
                            ? 'bg-[#0e0f12] text-white'
                            : 'bg-black/[0.08] text-ink/45'
                        }`}
                      >
                        2
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            checkoutStep === 2 ? 'text-ink' : 'text-ink/45'
                          }`}
                        >
                          Confirm & pay
                        </p>
                        <p className="hidden md:block text-[11px] text-ink/45">
                          Review & complete
                        </p>
                      </div>
                    </div>
                  </li>
                </ol>
              </div>

              {/* Trip Summary */}
              <div className="hidden md:block rounded-2xl border border-black/[0.07] bg-white p-3.5">
                <p className="text-xs font-semibold text-ink truncate">
                  {originLabel} &rarr; {journey.destinationName}
                </p>
                <p className="mt-1 text-[11px] text-ink/55">
                  {seatsRequested} {seatsRequested === 1 ? 'seat' : 'seats'} · Driver{' '}
                  {driverFirstName}
                </p>
                <p className="mt-0.5 text-[11px] text-ink/55">
                  {journey.instantBook ? 'Instant book' : 'Driver approval'}
                  {journey.isFlexibleDeparture && preferredDepartureTime
                    ? ` · Preferred ${preferredDepartureTime}`
                    : ''}
                </p>
                <div className="mt-2.5 pt-2.5 border-t border-black/[0.06] flex items-baseline justify-between">
                  <span className="text-[11px] text-ink/55">Total</span>
                  <span className="text-sm font-bold text-ink">
                    {formatRwf(totalAmount, 'en')} RWF
                  </span>
                </div>
              </div>
            </div>

            {/* Right Content Area */}
            <div className="p-5 sm:p-7 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold tracking-tight text-ink">
                    {checkoutStep === 1 ? 'Choose payment method' : 'Confirm & pay'}
                  </h2>
                  <button
                    type="button"
                    disabled={submittingBooking}
                    onClick={() => setCheckoutOpen(false)}
                    aria-label="Close"
                    className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-black/[0.05] hover:text-ink cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {bookingMsg ? (
                  <Alert tone="success" className="mt-4">
                    {bookingMsg}
                  </Alert>
                ) : null}
                {bookingError ? (
                  <Alert tone="danger" className="mt-4">
                    {bookingError}
                  </Alert>
                ) : null}

                {checkoutStep === 1 ? (
                  <div className="mt-5 flex flex-col gap-4">
                    {!user ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="modal-guest-name"
                            className="block text-xs font-medium text-ink/75"
                          >
                            Full name <span className="text-rose-600">*</span>
                          </label>
                          <input
                            id="modal-guest-name"
                            required
                            autoComplete="name"
                            className={`auth-input ${
                              guestNameTouched && guestNameError ? '!border-b-rose-500' : ''
                            }`}
                            placeholder="Jean Bosco"
                            value={guestName}
                            onChange={(e) => {
                              setGuestName(e.target.value);
                              if (!guestNameTouched) setGuestNameTouched(true);
                            }}
                            onBlur={() => setGuestNameTouched(true)}
                          />
                          {guestNameTouched && guestNameError ? (
                            <p className="mt-1 text-[11px] text-rose-600">{guestNameError}</p>
                          ) : null}
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="modal-guest-phone"
                              className="block text-xs font-medium text-ink/75"
                            >
                              Phone number <span className="text-rose-600">*</span>
                            </label>
                            {guestPhoneValidation.operator ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                {guestPhoneValidation.operator}
                              </span>
                            ) : null}
                          </div>
                          <input
                            id="modal-guest-phone"
                            required
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            className={`auth-input ${
                              guestPhoneTouched && !guestPhoneValidation.valid
                                ? '!border-b-rose-500'
                                : ''
                            }`}
                            placeholder="078 000 0000"
                            value={guestPhone}
                            onChange={(e) => {
                              setGuestPhone(sanitizePhoneInput(e.target.value));
                              if (!guestPhoneTouched) setGuestPhoneTouched(true);
                            }}
                            onBlur={() => setGuestPhoneTouched(true)}
                          />
                          {guestPhoneTouched && guestPhoneValidation.error ? (
                            <p className="mt-1 text-[11px] text-rose-600">
                              {guestPhoneValidation.error}
                            </p>
                          ) : null}
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="modal-guest-email"
                            className="block text-xs font-medium text-ink/75"
                          >
                            Email <span className="text-rose-600">*</span>
                          </label>
                          <input
                            id="modal-guest-email"
                            required
                            type="email"
                            autoComplete="email"
                            className={`auth-input ${
                              guestEmailTouched && guestEmailError ? '!border-b-rose-500' : ''
                            }`}
                            placeholder="jean@example.com"
                            value={guestEmail}
                            onChange={(e) => {
                              setGuestEmail(e.target.value);
                              if (!guestEmailTouched) setGuestEmailTouched(true);
                            }}
                            onBlur={() => setGuestEmailTouched(true)}
                          />
                          {guestEmailTouched && guestEmailError ? (
                            <p className="mt-1 text-[11px] text-rose-600">{guestEmailError}</p>
                          ) : (
                            <p className="mt-1 text-[11px] text-ink/50">
                              Used to save your Ryder account and booking updates.
                            </p>
                          )}
                        </div>
                      </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('MOMO')}
                        className={`flex items-center gap-3 rounded-2xl border p-3.5 text-start transition cursor-pointer ${
                          paymentMethod === 'MOMO'
                            ? 'border-[#0e0f12] bg-[#fafafa]'
                            : 'border-black/10 hover:border-black/20'
                        }`}
                      >
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eef5ff] text-[#16284d]">
                          <Smartphone className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-ink">Mobile Money</p>
                          <p className="text-xs text-ink/55">MTN MoMo or Airtel</p>
                        </div>
                        <span
                          className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                            paymentMethod === 'MOMO'
                              ? 'border-[#0e0f12] bg-[#0e0f12]'
                              : 'border-black/25'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('PAY_ON_MEET')}
                        className={`flex items-center gap-3 rounded-2xl border p-3.5 text-start transition cursor-pointer ${
                          paymentMethod === 'PAY_ON_MEET'
                            ? 'border-[#0e0f12] bg-[#fafafa]'
                            : 'border-black/10 hover:border-black/20'
                        }`}
                      >
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                          <Banknote className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-ink">Pay in person</p>
                          <p className="text-xs text-ink/55">Cash when you meet</p>
                        </div>
                        <span
                          className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                            paymentMethod === 'PAY_ON_MEET'
                              ? 'border-[#0e0f12] bg-[#0e0f12]'
                              : 'border-black/25'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <Button
                        type="button"
                        size="lg"
                        className="w-full sm:w-auto sm:min-w-[160px]"
                        disabled={!canContinueStepOne}
                        onClick={handleStepOneContinue}
                      >
                        Continue
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleConfirmBooking} className="mt-5 flex flex-col gap-5">
                    {paymentMethod === 'MOMO' ? (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor="modal-payer-phone"
                            className="text-xs font-medium text-ink/75"
                          >
                            Mobile Money number <span className="text-rose-600">*</span>
                          </label>
                          {payerPhoneValidation.operator ? (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                              {payerPhoneValidation.operator}
                            </span>
                          ) : null}
                        </div>
                        <input
                          id="modal-payer-phone"
                          required
                          type="tel"
                          inputMode="tel"
                          className={`auth-input ${
                            payerPhoneTouched && !payerPhoneValidation.valid
                              ? '!border-b-rose-500'
                              : ''
                          }`}
                          placeholder="078 000 0000"
                          value={effectivePayerInput}
                          onChange={(e) => {
                            setPayerPhone(sanitizePhoneInput(e.target.value));
                            if (!payerPhoneTouched) setPayerPhoneTouched(true);
                          }}
                          onBlur={() => setPayerPhoneTouched(true)}
                        />
                        {payerPhoneTouched && payerPhoneValidation.error ? (
                          <p className="mt-1.5 text-[11px] text-rose-600">
                            {payerPhoneValidation.error}
                          </p>
                        ) : (
                          <p className="mt-1.5 text-[11px] text-ink/55">
                            You will receive a USSD PIN prompt on your phone to complete payment.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[#f8fafc] border border-black/[0.06] p-4 text-xs leading-relaxed text-ink/70">
                        Your seat request will be sent to {driverFirstName}. Pay{' '}
                        <span className="font-semibold text-ink">
                          {formatRwf(totalAmount, 'en')} RWF
                        </span>{' '}
                        in cash when you meet.
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2.5 pt-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="lg"
                        disabled={submittingBooking}
                        onClick={() => setCheckoutStep(1)}
                      >
                        Back
                      </Button>
                      <Button
                        type="submit"
                        size="lg"
                        className="flex-1 sm:flex-none sm:min-w-[210px]"
                        disabled={submittingBooking || !canConfirmStepTwo}
                      >
                        {submittingBooking
                          ? 'Sending request...'
                          : `Pay & book (${formatRwf(totalAmount, 'en')} RWF)`}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
