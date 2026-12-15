import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Journey } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { firstNameOnly, formatRwf } from '../utils/format.ts';
import { getVehicleImageUrl } from '../utils/carImage.ts';
import { VerificationBadge } from './VerificationBadge.tsx';

interface RideCardProps {
  journey: Journey;
}

const LOCALE_TO_INTL: Record<AppLocale, string> = {
  en: 'en-RW',
  rw: 'rw-RW',
  ar: 'ar-EG',
};

function formatKigaliTime(isoDate: string, locale: AppLocale): string {
  const intlLocale = LOCALE_TO_INTL[locale] ?? 'en-RW';
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      timeZone: 'Africa/Kigali',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(isoDate));
  } catch {
    return isoDate.slice(11, 16);
  }
}

/**
 * Visualizes empty (available) vs occupied seats as compact seat dots,
 * matching AmigoExpress + Coroute's instant-scan seat indicator.
 */
function SeatAvailabilityDots({
  availableSeats,
  totalSeats,
}: {
  availableSeats: number;
  totalSeats: number;
}) {
  const safeTotal = Math.max(1, Math.min(totalSeats || availableSeats || 1, 8));
  const safeAvailable = Math.max(0, Math.min(availableSeats, safeTotal));
  const occupiedCount = safeTotal - safeAvailable;

  return (
    <div className="inline-flex items-center gap-1" aria-hidden="true">
      {Array.from({ length: safeTotal }, (_, idx) => {
        const isOccupied = idx < occupiedCount;
        return (
          <span
            key={idx}
            className={`inline-block h-2.5 w-2.5 rounded-full border transition-colors ${
              isOccupied
                ? 'border-slate-300 bg-slate-300'
                : 'border-emerald-600 bg-emerald-500/15'
            }`}
          />
        );
      })}
    </div>
  );
}

/**
 * AmigoExpress + Coroute inspired horizontal ride listing row.
 * Crisp scannable columns: departure time, origin & pickup point, destination & vehicle,
 * amenity icons below, and price + visual empty seats on the right.
 */
export function RideCard({ journey }: RideCardProps) {
  const { t, i18n } = useTranslation(['rides', 'common']);
  const navigate = useNavigate();
  const locale = (i18n.language as AppLocale) || 'en';
  const origin = journey.areaName || journey.originName;
  const price = t('common:currency.rwf', {
    amount: formatRwf(journey.pricePerSeatRwf, locale),
  });
  const isFull = journey.availableSeats <= 0;
  const totalSeats = Math.max(journey.totalSeats || 0, journey.availableSeats, 1);

  return (
    <article
      onClick={() => navigate(`/rides/${journey.id}`)}
      className={`group cursor-pointer px-4 py-4 transition-colors duration-150 sm:px-5 ${
        isFull ? 'opacity-65' : 'hover:bg-[#f4f8ff]/70'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        {/* Time / Departure */}
        <div className="flex items-center justify-between sm:block sm:w-20 sm:shrink-0">
          {journey.departureAt ? (
            <div className="text-[17px] font-bold tracking-tight text-ink">
              {formatKigaliTime(journey.departureAt, locale)}
            </div>
          ) : (
            <div className="inline-flex items-center rounded-full bg-[#eef5ff] px-2.5 py-1 text-[11px] font-semibold text-[#16284d]">
              {t('rides:card.flexibleDeparture')}
            </div>
          )}

          {journey.status === 'IN_PROGRESS' ? (
            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              {t('rides:card.inProgress')}
            </span>
          ) : null}
        </div>

        {/* Origin & Destination + Amenities */}
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-5">
            {/* Origin */}
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold text-ink">{origin}</h3>
              <p className="mt-0.5 line-clamp-1 text-xs text-ink/55">
                {journey.pickupDescription ||
                  t('rides:card.pickupRange', { km: journey.pickupRadiusKm })}
              </p>
            </div>

            {/* Destination */}
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold text-ink">
                {journey.destinationName}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink/55">
                <img
                  src={getVehicleImageUrl(journey.vehicle)}
                  alt={`${journey.vehicle.make} ${journey.vehicle.model}`}
                  className="h-4 w-6 shrink-0 rounded object-cover ring-1 ring-black/10"
                />
                <span className="truncate">
                  {journey.vehicle.make} {journey.vehicle.model} · {journey.vehicle.color}
                </span>
              </p>
            </div>
          </div>

          {/* Driver + compact amenity strip */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink/60">
            <span className="font-medium text-ink/80">
              {firstNameOnly(journey.driverProfile.user.fullName)}
            </span>

            <VerificationBadge
              status={journey.driverProfile.verificationStatus}
              hideIfUnverified
            />

            {journey.acceptsEnRoutePickups ? (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                {t('rides:card.enRouteAvailable')}
              </span>
            ) : null}

            {journey.instantBook ? (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                Instant book
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-ink/65">
                Driver approval
              </span>
            )}

            <span className="text-[11px] text-ink/45">MoMo · Cash</span>
          </div>
        </div>

        {/* Right: Price, Empty Seats & Actions */}
        <div
          className="flex shrink-0 items-center justify-between gap-4 border-t border-black/[0.05] pt-2.5 sm:min-w-[14rem] sm:border-t-0 sm:pt-0"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Price + Empty Seats */}
          <div className="sm:text-end">
            <p className="text-[17px] font-bold leading-none tracking-tight text-ink">{price}</p>
            <div className="mt-1.5 flex items-center gap-1.5 sm:justify-end">
              <SeatAvailabilityDots
                availableSeats={journey.availableSeats}
                totalSeats={totalSeats}
              />
              {isFull ? (
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-rose-700">
                  {t('rides:discovery.full')}
                </span>
              ) : (
                <span className="text-[11.5px] font-semibold text-emerald-700">
                  {t('rides:card.seatsAvailable', { count: journey.availableSeats })}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              to={`/rides/${journey.id}`}
              className="inline-flex h-8 items-center justify-center rounded-full bg-[#0e0f12] px-3.5 text-xs font-semibold text-white transition hover:bg-[#2a2c33]"
            >
              {t('rides:card.viewDetails')}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
