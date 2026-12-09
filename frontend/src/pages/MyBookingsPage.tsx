import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Booking, BookingStatus } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { bookingsService } from '../services/bookingsService.ts';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { StatusBadge, type BadgeTone } from '../components/ui/StatusBadge.tsx';

export function bookingStatusTone(status: BookingStatus): BadgeTone {
  switch (status) {
    case 'CONFIRMED':
    case 'COMPLETED':
      return 'success';
    case 'PENDING':
      return 'warning';
    case 'REJECTED':
    case 'CANCELLED':
      return 'danger';
  }
}

export function MyBookingsPage() {
  const { t, i18n } = useTranslation(['bookings', 'common', 'rides']);
  const locale = (i18n.language as AppLocale) || 'en';
  const { lastEventTick } = useRealtime();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    try {
      const list = await bookingsService.listMine();
      setBookings(list);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings, lastEventTick]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">{t('bookings:title')}</h1>
        <p className="text-sm text-[var(--color-muted)]">{t('bookings:subtitle')}</p>
      </div>

      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

      {loading ? (
        <p className="text-sm text-[var(--color-muted)]">{t('common:actions.loading')}</p>
      ) : bookings.length === 0 ? (
        <EmptyState
          title={t('bookings:emptyTitle')}
          description={t('bookings:emptyBody')}
          action={
            <Link to="/">
              <Button>{t('common:nav.discover')}</Button>
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="ryder-panel ryder-animate-in p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold">
                    {booking.journey
                      ? `${booking.journey.areaName || booking.journey.originName} -> ${booking.journey.destinationName}`
                      : booking.journeyId}
                  </h2>
                  <StatusBadge tone={bookingStatusTone(booking.status)}>
                    {t(`bookings:status.${booking.status}`)}
                  </StatusBadge>
                </div>
                {booking.journey ? (
                  <p className="mt-1 text-xs text-[var(--color-muted)]">
                    {booking.journey.departureAt
                      ? formatKigaliDateTime(booking.journey.departureAt, locale)
                      : t('rides:card.flexibleDeparture')}
                    {booking.journey.pickupDescription
                      ? ` | ${booking.journey.pickupDescription}`
                      : ''}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-[var(--color-text)]">
                  {t('bookings:details.seatsRequested')}: {booking.seatsRequested} |{' '}
                  {t('common:currency.rwf', { amount: formatRwf(booking.totalPriceRwf, locale) })}
                </p>
              </div>

              <Link to={`/bookings/${booking.id}`}>
                <Button variant="secondary" size="sm">
                  {t('rides:card.viewDetails')}
                </Button>
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
