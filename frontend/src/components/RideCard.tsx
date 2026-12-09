import { Link } from 'react-router-dom';
import { Calendar, MapPin, MessageSquare, Navigation, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Journey } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { VerificationBadge } from './VerificationBadge.tsx';
import { Button } from './ui/Button.tsx';

interface RideCardProps {
  journey: Journey;
  selected: boolean;
  onSelect: (id: string) => void;
  onDirections?: (journey: Journey) => void;
}

export function RideCard({ journey, selected, onSelect, onDirections }: RideCardProps) {
  const { t, i18n } = useTranslation(['rides', 'common']);
  const locale = (i18n.language as AppLocale) || 'en';

  return (
    <article
      onClick={() => onSelect(journey.id)}
      className={`ryder-animate-in border rounded-[var(--radius-lg)] p-4 transition-colors cursor-pointer bg-[var(--color-background)] ${
        selected
          ? 'border-[var(--color-brand)] ring-1 ring-[var(--color-brand)] bg-[var(--color-surface)]'
          : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--color-text)]">
            {journey.areaName || journey.originName} &rarr; {journey.destinationName}
          </h3>
          <p className="mt-1 text-xs text-[var(--color-muted)] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t('rides:card.pickupRange', { km: journey.pickupRadiusKm })}
              {journey.pickupDescription ? ` (${journey.pickupDescription})` : ''}
            </span>
          </p>
        </div>

        <div className="text-end">
          <div className="text-base font-semibold text-[var(--color-brand)]">
            {t('common:currency.rwf', { amount: formatRwf(journey.pricePerSeatRwf, locale) })}
          </div>
          <div className="text-xs text-[var(--color-muted)]">{t('rides:card.perSeat')}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--color-text)]">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[var(--color-muted)]" aria-hidden="true" />
          <span>
            {journey.departureAt
              ? formatKigaliDateTime(journey.departureAt, locale)
              : t('rides:card.flexibleDeparture')}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-[var(--color-muted)]" aria-hidden="true" />
          <span>{t('rides:card.seatsAvailable', { count: journey.availableSeats })}</span>
        </span>
      </div>

      <div className="mt-3 pt-3 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--color-text)]">
            {journey.driverProfile.user.fullName}
          </span>
          <VerificationBadge status={journey.driverProfile.verificationStatus} hideIfUnverified />
          <span className="text-[var(--color-muted)]">
            {journey.vehicle.make} {journey.vehicle.model} ({journey.vehicle.color})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {onDirections ? (
            <Button variant="secondary" size="sm" onClick={() => onDirections(journey)}>
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('rides:card.getDirections')}</span>
            </Button>
          ) : null}
          <Link to={`/rides/${journey.id}#chat`}>
            <Button variant="secondary" size="sm">
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('rides:card.messageDriver')}</span>
            </Button>
          </Link>
          <Link to={`/rides/${journey.id}`}>
            <Button size="sm">{t('rides:card.viewDetails')}</Button>
          </Link>
        </div>
      </div>
    </article>
  );
}
