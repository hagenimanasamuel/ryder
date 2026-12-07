import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Car, Flag, MapPin, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Journey } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ridesService } from '../services/ridesService.ts';
import { bookingsService } from '../services/bookingsService.ts';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { VerificationBadge } from '../components/VerificationBadge.tsx';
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
      });
      setBookingMsg(t('bookings:requestForm.success'));
      setTimeout(() => navigate(`/bookings/${booking.id}`), 600);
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
      <div className="max-w-4xl mx-auto px-4 py-8 text-sm text-[var(--color-muted)]">
        {t('common:actions.loading')}
      </div>
    );
  }

  if (errorMsg || !journey) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Alert tone="danger">{errorMsg || t('common:errors.generic')}</Alert>
        <Link to="/" className="text-sm font-medium text-[var(--color-brand)] underline">
          {t('rides:details.backToSearch')}
        </Link>
      </div>
    );
  }

  const isOwnJourney = user?.id === journey.driverProfile.userId;
  const maxRequestable = Math.max(1, journey.availableSeats);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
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
              {journey.originName} &rarr; {journey.destinationName}
            </h1>
            <div className="mt-3 flex flex-col gap-2 text-sm text-[var(--color-text)]">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[var(--color-muted)]" aria-hidden="true" />
                <span>{formatKigaliDateTime(journey.departureAt, locale)}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[var(--color-muted)]" aria-hidden="true" />
                <span>
                  {t('rides:card.pickupPoint')}: {journey.pickupDescription}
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

          <section className="ryder-panel p-5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              {t('rides:details.driverSection')}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-medium">{journey.driverProfile.user.fullName}</span>
              <VerificationBadge status={journey.driverProfile.verificationStatus} />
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

        <aside className="lg:col-span-5 ryder-panel p-5 flex flex-col gap-4">
          <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3">
            <span className="text-sm text-[var(--color-muted)]">{t('rides:card.perSeat')}</span>
            <span className="text-xl font-semibold text-[var(--color-brand)]">
              {t('common:currency.rwf', { amount: formatRwf(journey.pricePerSeatRwf, locale) })}
            </span>
          </div>

          <Alert tone="info">
            <strong className="block text-xs mb-0.5">{t('rides:details.paymentBoxTitle')}</strong>
            <span className="text-xs">{t('common:currency.directPaymentNote')}</span>
          </Alert>

          {bookingMsg ? <Alert tone="success">{bookingMsg}</Alert> : null}
          {bookingError ? <Alert tone="danger">{bookingError}</Alert> : null}

          {!user ? (
            <Link to="/login" state={{ from: `/rides/${journey.id}` }}>
              <Button className="w-full">{t('rides:details.loginToBook')}</Button>
            </Link>
          ) : isOwnJourney ? (
            <Alert tone="warning">{t('rides:details.ownJourneyNotice')}</Alert>
          ) : (
            <form onSubmit={handleRequestBooking} className="flex flex-col gap-3">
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

              <div className="flex items-center justify-between text-sm py-2 border-t border-[var(--color-border)]">
                <span className="text-[var(--color-muted)]">
                  {t('bookings:requestForm.estimatedTotal')}
                </span>
                <span className="font-semibold">
                  {t('common:currency.rwf', {
                    amount: formatRwf(journey.pricePerSeatRwf * seatsRequested, locale),
                  })}
                </span>
              </div>

              <Button type="submit" disabled={submittingBooking || journey.availableSeats < 1}>
                {submittingBooking
                  ? t('bookings:requestForm.submitting')
                  : t('bookings:requestForm.submit')}
              </Button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
