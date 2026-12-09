import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Booking } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { bookingsService } from '../services/bookingsService.ts';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { bookingStatusTone } from './MyBookingsPage.tsx';
import { MessageThreadPanel } from '../components/MessageThreadPanel.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { StatusBadge } from '../components/ui/StatusBadge.tsx';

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
      <div className="max-w-3xl mx-auto px-4 py-8 text-sm text-[var(--color-muted)]">
        {t('common:actions.loading')}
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

  const canCancel = booking.status === 'PENDING' || booking.status === 'CONFIRMED';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <div>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-brand)] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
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
            <dd className="text-xs">{t(`bookings:paymentStatus.${booking.paymentStatus}`)}</dd>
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
