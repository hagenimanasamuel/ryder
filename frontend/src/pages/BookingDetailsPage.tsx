import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Booking, DriverReview } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { bookingsService } from '../services/bookingsService.ts';
import { reviewsService } from '../services/reviewsService.ts';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { bookingStatusTone } from './MyBookingsPage.tsx';
import { MessageThreadPanel } from '../components/MessageThreadPanel.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { StatusBadge } from '../components/ui/StatusBadge.tsx';
import { Loader } from '../components/ui/Loader.tsx';

export function BookingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation(['bookings', 'common', 'rides']);
  const locale = (i18n.language as AppLocale) || 'en';
  const { lastEventTick } = useRealtime();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Driver rating after the ride
  const [review, setReview] = useState<DriverReview | null>(null);
  const [reviewLoaded, setReviewLoaded] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const loadBooking = useCallback(async () => {
    if (!id) return;
    try {
      const data = await bookingsService.getById(id);
      setBooking(data);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking, lastEventTick]);

  // A mobile-money payment stays PENDING_PAYMENT until the payer enters the PIN.
  // Ask the provider directly for up to 2 minutes, in case the webhook is late.
  useEffect(() => {
    if (!booking || booking.paymentMethod !== 'MOMO' || booking.status !== 'PENDING_PAYMENT') {
      return;
    }
    let active = true;
    let tries = 0;
    const timer = window.setInterval(async () => {
      tries += 1;
      if (tries > 60) {
        window.clearInterval(timer);
        return;
      }
      try {
        const updated = await bookingsService.refreshPayment(booking.id);
        if (active && updated.status !== 'PENDING_PAYMENT') {
          setBooking(updated);
          window.clearInterval(timer);
        }
      } catch {
        // Keep trying, the payer may still be on the prompt.
      }
    }, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [booking?.id, booking?.paymentMethod, booking?.status]);

  useEffect(() => {
    if (!booking || booking.status !== 'COMPLETED') return;
    let active = true;
    void reviewsService
      .getForBooking(booking.id)
      .then((data) => {
        if (!active) return;
        setReview(data);
        if (data) {
          setReviewRating(data.rating);
          setReviewComment(data.comment ?? '');
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setReviewLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [booking?.id, booking?.status]);

  const handleSubmitReview = async () => {
    if (!booking) return;
    if (reviewRating < 1) {
      setReviewError('Choose a rating from 1 to 5 stars.');
      return;
    }
    setSubmittingReview(true);
    setReviewError(null);
    try {
      const saved = await reviewsService.submitForBooking(booking.id, {
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      });
      setReview(saved);
    } catch (err) {
      setReviewError(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    setCancelling(true);
    setErrorMsg(null);
    try {
      const updated = await bookingsService.cancel(booking.id, cancelReason.trim() || undefined);
      setBooking(updated);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 flex items-center justify-center">
        <Loader label={t('common:actions.loading')} />
      </div>
    );
  }

  if (errorMsg || !booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Alert tone="danger">{errorMsg || t('common:errors.generic')}</Alert>
        <Link to="/bookings" className="text-sm text-[var(--color-brand)] underline">
          {t('bookings:title')}
        </Link>
      </div>
    );
  }

  const canCancel =
    booking.status === 'PENDING' ||
    booking.status === 'CONFIRMED' ||
    booking.status === 'PENDING_PAYMENT';
  const awaitingPin = booking.paymentMethod === 'MOMO' && booking.status === 'PENDING_PAYMENT';
  const paymentFailed =
    booking.paymentMethod === 'MOMO' &&
    booking.status === 'CANCELLED' &&
    booking.paymentStatus === 'PENDING';
  const paymentStatusKey = awaitingPin
    ? 'AWAITING_PIN'
    : booking.paymentMethod === 'MOMO' && booking.paymentStatus === 'PENDING'
      ? 'PENDING_NOT_PAID'
      : booking.paymentStatus;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <div>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-brand)] hover:underline"
        >
          <span>{t('bookings:title')}</span>
        </Link>
      </div>

      <section className="ryder-panel p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-semibold">{t('bookings:details.title')}</h1>
          <StatusBadge tone={bookingStatusTone(booking.status)}>
            {t(`bookings:status.${booking.status}`)}
          </StatusBadge>
        </div>

        {awaitingPin ? (
          <Alert tone="warning">
            <div className="flex flex-col gap-1">
              <strong>Approve the payment on your phone</strong>
              <span>
                A Mobile Money prompt for {formatRwf(booking.totalPriceRwf, locale)} RWF was sent to
                your phone. Enter your PIN to pay. Your seat is only booked once the payment
                is confirmed, and this page updates by itself.
              </span>
            </div>
          </Alert>
        ) : null}
        {paymentFailed ? (
          <Alert tone="danger">
            The Mobile Money payment was not approved, so no seat was booked and you were not
            charged. You can go back to the ride and try again.
          </Alert>
        ) : null}

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-[var(--color-muted)]">{t('bookings:details.bookingId')}</dt>
            <dd className="font-mono text-xs">{booking.id}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-muted)]">
              {t('bookings:details.seatsRequested')}
            </dt>
            <dd className="font-medium">{booking.seatsRequested}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-muted)]">{t('bookings:details.totalPrice')}</dt>
            <dd className="font-semibold text-[var(--color-brand)]">
              {t('common:currency.rwf', { amount: formatRwf(booking.totalPriceRwf, locale) })}
            </dd>
          </div>
          {booking.journey ? (
            <div>
              <dt className="text-xs text-[var(--color-muted)]">{t('rides:card.departure')}</dt>
              <dd className="font-medium">
                {booking.journey.departureAt
                  ? formatKigaliDateTime(booking.journey.departureAt, locale)
                  : booking.preferredDepartureTime
                    ? `Flexible · Preferred ${booking.preferredDepartureTime}`
                    : t('rides:card.flexibleDeparture')}
              </dd>
            </div>
          ) : null}
          <div>
            <dt className="text-xs text-[var(--color-muted)]">
              {t('bookings:details.paymentMethod')}
            </dt>
            <dd className="text-xs font-medium">{booking.paymentMethod}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-muted)]">
              {t('bookings:details.paymentStatus')}
            </dt>
            <dd className="text-xs">
              {paymentStatusKey === 'PENDING_NOT_PAID'
                ? 'Not paid'
                : t(`bookings:paymentStatus.${paymentStatusKey}`)}
            </dd>
          </div>
          {booking.pickupNote ? (
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--color-muted)]">
                {t('bookings:details.pickupNote')}
              </dt>
              <dd>{booking.pickupNote}</dd>
            </div>
          ) : null}
          {booking.cancellationReason ? (
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--color-muted)]">
                {t('bookings:details.cancellationReason')}
              </dt>
              <dd>{booking.cancellationReason}</dd>
            </div>
          ) : null}
        </dl>

        {canCancel ? (
          <div className="border-t border-[var(--color-border)] pt-4 flex flex-col gap-3">
            <p className="text-xs text-[var(--color-muted)]">
              {t('bookings:details.cancelRuleNote')}
            </p>
            <input
              type="text"
              className="ryder-input"
              placeholder={t('bookings:details.cancelConfirmPlaceholder')}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div>
              <Button variant="danger" size="sm" disabled={cancelling} onClick={handleCancel}>
                {t('bookings:details.cancelAction')}
              </Button>
            </div>
          </div>
        ) : null}
      </section>

      {booking.status === 'COMPLETED' ? (
        <section className="ryder-panel p-6 flex flex-col gap-3">
          <h2 className="text-base font-semibold">
            {review ? 'Your rating for the driver' : 'Rate your driver'}
          </h2>

          {review ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1" aria-label={`${review.rating} of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              {review.comment ? (
                <p className="text-sm text-[var(--color-text)]">{review.comment}</p>
              ) : null}
            </div>
          ) : reviewLoaded ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} star${star === 1 ? '' : 's'}`}
                    onClick={() => {
                      setReviewRating(star);
                      setReviewError(null);
                    }}
                    className="cursor-pointer p-0.5"
                  >
                    <Star
                      className={`h-6 w-6 transition ${
                        star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                maxLength={500}
                className="ryder-input"
                placeholder="Tell other passengers how the ride went (optional)"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />
              {reviewError ? <Alert tone="danger">{reviewError}</Alert> : null}
              <div>
                <Button size="sm" disabled={submittingReview} onClick={handleSubmitReview}>
                  {submittingReview ? 'Sending...' : 'Submit rating'}
                </Button>
              </div>
            </div>
          ) : (
            <Loader label={t('common:actions.loading')} />
          )}
        </section>
      ) : null}

      {booking.journey ? (
        <MessageThreadPanel
          journeyId={booking.journeyId}
          bookingId={booking.id}
          peerUserId={booking.journey.driverProfile.userId}
          peerName={booking.journey.driverProfile.user.fullName}
        />
      ) : null}
    </div>
  );
}
