import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Car, CreditCard, Flag, LocateFixed, MapPin, Smartphone, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Journey, PaymentMethod } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ridesService } from '../services/ridesService.ts';
import { bookingsService } from '../services/bookingsService.ts';
import { haversineKm } from '../services/mapProvider.ts';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { VerificationBadge } from '../components/VerificationBadge.tsx';
import { RwandaMap } from '../components/RwandaMap.tsx';
import { MessageThreadPanel } from '../components/MessageThreadPanel.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { FormField } from '../components/ui/FormField.tsx';

export function RideDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation(['rides', 'bookings', 'common']);
  const locale = (i18n.language as AppLocale) || 'en';
  const { user } = useAuth();
  const navigate = useNavigate();

  const [journey, setJourney] = useState<Journey | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [seatsRequested, setSeatsRequested] = useState(1);
  const [pickupNote, setPickupNote] = useState('');
  const [pickedCoords, setPickedCoords] = useState<[number, number] | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MOMO');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);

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
        setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
      })
      .finally(() => setLoading(false));
  }, [id, t]);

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
        setBookingError(t('common:location.permissionDenied'));
      }
    );
  };

  const handleRequestBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!journey) return;
    setBookingMsg(null);
    setBookingError(null);
    setSubmittingBooking(true);
    try {
      const booking = await bookingsService.requestSeats({
        journeyId: journey.id,
        seatsRequested,
        pickupNote: pickupNote.trim() || undefined,
        passengerPickupLat: pickedCoords?.[0] ?? null,
        passengerPickupLng: pickedCoords?.[1] ?? null,
        paymentMethod,
      });
      setBookingMsg(
        paymentMethod === 'CARD' || paymentMethod === 'MOMO'
          ? t('bookings:requestForm.demoPaymentDown')
          : t('bookings:requestForm.success')
      );
      setTimeout(() => navigate(`/bookings/${booking.id}`), 1400);
    } catch (err) {
      setBookingError(err instanceof ApiError ? err.message : t('common:errors.generic'));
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
      setBookingError(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 text-sm text-[var(--color-muted)]">
        {t('common:actions.loading')}
      </div>
    );
  }

  if (errorMsg || !journey) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Alert tone="danger">{errorMsg || t('common:errors.generic')}</Alert>
        <Link to="/" className="text-sm font-medium text-[var(--color-brand)] underline">
          {t('rides:details.backToSearch')}
        </Link>
      </div>
    );
  }

  const isOwnJourney = user?.id === journey.driverProfile.userId;
  const maxRequestable = Math.max(1, journey.availableSeats);
  const totalAmount = journey.pricePerSeatRwf * seatsRequested;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-brand)] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('rides:details.backToSearch')}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <section className="ryder-panel p-5">
            <h1 className="text-xl font-semibold text-[var(--color-text)]">
              {journey.areaName || journey.originName} &rarr; {journey.destinationName}
            </h1>
            <div className="mt-3 flex flex-col gap-2 text-sm text-[var(--color-text)]">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[var(--color-muted)]" aria-hidden="true" />
                <span>
                  {journey.departureAt
                    ? formatKigaliDateTime(journey.departureAt, locale)
                    : t('rides:card.flexibleDeparture')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[var(--color-muted)]" aria-hidden="true" />
                <span>
                  {t('rides:card.pickupRange', { km: journey.pickupRadiusKm })}
                  {journey.pickupDescription ? ` (${journey.pickupDescription})` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--color-muted)]" aria-hidden="true" />
                <span>{t('rides:card.seatsAvailable', { count: journey.availableSeats })}</span>
              </div>
            </div>
            {journey.description ? (
              <p className="mt-3 text-sm text-[var(--color-muted)] border-t border-[var(--color-border)] pt-3">
                {journey.description}
              </p>
            ) : null}
          </section>

          <RwandaMap
            journeys={[journey]}
            selectedJourneyId={journey.id}
            onSelectJourney={() => {}}
            userCoords={pickedCoords}
            pickedCoords={!isOwnJourney && user ? pickedCoords : null}
            onPickCoords={
              !isOwnJourney && user ? (lat, lng) => setPickedCoords([lat, lng]) : undefined
            }
            heightClassName="h-[300px]"
          />

          <section className="ryder-panel p-5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              {t('rides:details.driverSection')}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-medium">{journey.driverProfile.user.fullName}</span>
              <VerificationBadge
                status={journey.driverProfile.verificationStatus}
                hideIfUnverified
              />
            </div>
            {journey.driverProfile.languagesSpoken.length > 0 ? (
              <p className="mt-2 text-xs text-[var(--color-muted)]">
                {t('rides:details.languagesSpoken')}:{' '}
                {journey.driverProfile.languagesSpoken.join(', ')}
              </p>
            ) : null}
            {journey.driverProfile.bio ? (
              <p className="mt-2 text-sm text-[var(--color-muted)]">{journey.driverProfile.bio}</p>
            ) : null}

            <h3 className="mt-4 pt-4 border-t border-[var(--color-border)] text-sm font-semibold flex items-center gap-2">
              <Car className="w-4 h-4 text-[var(--color-muted)]" aria-hidden="true" />
              <span>{t('rides:details.vehicleSection')}</span>
            </h3>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-[var(--color-muted)]">{t('rides:details.vehicleSection')}</dt>
                <dd className="font-medium">
                  {journey.vehicle.make} {journey.vehicle.model} ({journey.vehicle.year})
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">{t('rides:details.vehicleColor')}</dt>
                <dd className="font-medium">{journey.vehicle.color}</dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">{t('rides:details.plateNumber')}</dt>
                <dd className="font-medium">{journey.vehicle.plateNumber}</dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">{t('rides:details.seatCapacity')}</dt>
                <dd className="font-medium">{journey.vehicle.seatCapacity}</dd>
              </div>
            </dl>
          </section>

          {user && !isOwnJourney ? (
            <section id="chat">
              <MessageThreadPanel
                journeyId={journey.id}
                peerUserId={journey.driverProfile.userId}
                peerName={journey.driverProfile.user.fullName}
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
                <span>{t('rides:details.reportRide')}</span>
              </button>

              {reportSuccess ? (
                <Alert tone="success" className="mt-3">
                  {t('bookings:report.success')}
                </Alert>
              ) : null}

              {showReport ? (
                <form onSubmit={handleReportSubmit} className="mt-3 flex flex-col gap-3">
                  <FormField id="report-reason" label={t('bookings:report.reasonLabel')}>
                    <input
                      id="report-reason"
                      required
                      className="ryder-input"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                    />
                  </FormField>
                  <FormField id="report-details" label={t('bookings:report.detailsLabel')}>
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
                    {t('bookings:report.submit')}
                  </Button>
                </form>
              ) : null}
            </section>
          ) : null}
        </div>

        <aside className="lg:col-span-5 ryder-panel p-5 flex flex-col gap-4 lg:sticky lg:top-20">
          <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3">
            <span className="text-sm text-[var(--color-muted)]">{t('rides:card.perSeat')}</span>
            <span className="text-xl font-semibold text-[var(--color-brand)]">
              {t('common:currency.rwf', { amount: formatRwf(journey.pricePerSeatRwf, locale) })}
            </span>
          </div>

          {bookingMsg ? <Alert tone="warning">{bookingMsg}</Alert> : null}
          {bookingError ? <Alert tone="danger">{bookingError}</Alert> : null}

          {!user ? (
            <Link to="/login" state={{ from: `/rides/${journey.id}` }}>
              <Button className="w-full">{t('rides:details.loginToBook')}</Button>
            </Link>
          ) : isOwnJourney ? (
            <Alert tone="warning">{t('rides:details.ownJourneyNotice')}</Alert>
          ) : (
            <form onSubmit={handleRequestBooking} className="flex flex-col gap-3.5">
              <h2 className="text-base font-semibold">{t('bookings:requestForm.title')}</h2>

              <FormField id="booking-seats" label={t('bookings:requestForm.seatsLabel')}>
                <select
                  id="booking-seats"
                  className="ryder-input"
                  value={seatsRequested}
                  onChange={(e) => setSeatsRequested(Number(e.target.value))}
                  disabled={journey.availableSeats < 1}
                >
                  {Array.from({ length: maxRequestable }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </FormField>

              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleShareMyLocation}
                >
                  <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('bookings:requestForm.shareLocation')}</span>
                </Button>
                {pickedCoords ? (
                  <div className="text-xs flex flex-col gap-1">
                    <span className="text-[var(--color-muted)]">
                      {t('bookings:requestForm.pinSelected', {
                        lat: pickedCoords[0],
                        lng: pickedCoords[1],
                      })}
                    </span>
                    {withinRange !== null ? (
                      <span
                        className={
                          withinRange
                            ? 'text-[var(--color-success)] font-medium'
                            : 'text-[var(--color-warning)] font-medium'
                        }
                      >
                        {withinRange
                          ? t('bookings:requestForm.withinRange', { km: journey.pickupRadiusKm })
                          : t('bookings:requestForm.outsideRange', { km: journey.pickupRadiusKm })}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <FormField id="booking-pickup-note" label={t('bookings:requestForm.pickupNoteLabel')}>
                <textarea
                  id="booking-pickup-note"
                  rows={2}
                  className="ryder-input"
                  placeholder={t('bookings:requestForm.pickupNotePlaceholder')}
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                />
              </FormField>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-[var(--color-text)]">
                  {t('bookings:requestForm.paymentMethodLabel')}
                </span>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <label
                    className={`flex items-center gap-2.5 p-2.5 rounded-[var(--radius-md)] border cursor-pointer ${
                      paymentMethod === 'MOMO'
                        ? 'border-[var(--color-brand)] bg-[var(--color-surface)] font-medium'
                        : 'border-[var(--color-border)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'MOMO'}
                      onChange={() => setPaymentMethod('MOMO')}
                    />
                    <Smartphone className="w-4 h-4 text-[var(--color-brand)]" aria-hidden="true" />
                    <span>{t('bookings:requestForm.paymentMomo')}</span>
                  </label>
                  <label
                    className={`flex items-center gap-2.5 p-2.5 rounded-[var(--radius-md)] border cursor-pointer ${
                      paymentMethod === 'CARD'
                        ? 'border-[var(--color-brand)] bg-[var(--color-surface)] font-medium'
                        : 'border-[var(--color-border)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'CARD'}
                      onChange={() => setPaymentMethod('CARD')}
                    />
                    <CreditCard className="w-4 h-4 text-[var(--color-brand)]" aria-hidden="true" />
                    <span>{t('bookings:requestForm.paymentCard')}</span>
                  </label>
                  <label
                    className={`flex items-center gap-2.5 p-2.5 rounded-[var(--radius-md)] border cursor-pointer ${
                      paymentMethod === 'PAY_ON_MEET'
                        ? 'border-[var(--color-brand)] bg-[var(--color-surface)] font-medium'
                        : 'border-[var(--color-border)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'PAY_ON_MEET'}
                      onChange={() => setPaymentMethod('PAY_ON_MEET')}
                    />
                    <span>{t('bookings:requestForm.paymentPayOnMeet')}</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm py-2 border-t border-[var(--color-border)]">
                <span className="text-[var(--color-muted)]">
                  {t('bookings:requestForm.estimatedTotal')}
                </span>
                <span className="font-semibold">
                  {t('common:currency.rwf', { amount: formatRwf(totalAmount, locale) })}
                </span>
              </div>

              <Button type="submit" disabled={submittingBooking || journey.availableSeats < 1}>
                {submittingBooking
                  ? t('bookings:requestForm.submitting')
                  : paymentMethod === 'PAY_ON_MEET'
                    ? t('bookings:requestForm.submit')
                    : t('bookings:requestForm.proceedPay', {
                        amount: formatRwf(totalAmount, locale),
                      })}
              </Button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
