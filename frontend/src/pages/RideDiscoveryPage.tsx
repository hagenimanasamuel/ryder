import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  LocateFixed,
  MapPin,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import type { Journey, ReferenceLocation } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { ridesService } from '../services/ridesService.ts';
import { ApiError } from '../services/apiClient.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { RideCard } from '../components/RideCard.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { DatePicker } from '../components/ui/DatePicker.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { Loader } from '../components/ui/Loader.tsx';
import { Select } from '../components/ui/Select.tsx';

const LOCALE_TO_INTL: Record<AppLocale, string> = {
  en: 'en-RW',
  rw: 'rw-RW',
  ar: 'ar-EG',
};

function nearestLocationId(
  lat: number,
  lng: number,
  locations: ReferenceLocation[]
): string | undefined {
  let bestId: string | undefined;
  let bestDist = Infinity;
  for (const loc of locations) {
    const dLat = loc.latitude - lat;
    const dLng = loc.longitude - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      bestId = loc.id;
    }
  }
  return bestId;
}

function getKigaliDateKey(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Kigali',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate.slice(0, 10);
  }
}

function formatGroupDateHeading(dateKey: string, locale: AppLocale): string {
  const intlLocale = LOCALE_TO_INTL[locale] ?? 'en-RW';
  try {
    const formatted = new Intl.DateTimeFormat(intlLocale, {
      timeZone: 'Africa/Kigali',
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(new Date(`${dateKey}T12:00:00Z`));
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  } catch {
    return dateKey;
  }
}

type DepartureFilter = 'all' | 'flexible' | 'scheduled';

export function RideDiscoveryPage() {
  const { t, i18n } = useTranslation(['rides', 'common']);
  const locale = (i18n.language as AppLocale) || 'en';
  const [searchParams, setSearchParams] = useSearchParams();
  const { lastEventTick } = useRealtime();

  const [locations, setLocations] = useState<ReferenceLocation[]>([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [detectingGeo, setDetectingGeo] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Server-side search & filter parameters
  const [originLocationId, setOriginLocationId] = useState(
    searchParams.get('originLocationId') || ''
  );
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [minSeats, setMinSeats] = useState(searchParams.get('minSeats') || '1');
  const [sort, setSort] = useState<'soonest' | 'cheapest'>(
    searchParams.get('sort') === 'cheapest' ? 'cheapest' : 'soonest'
  );

  // Client-side refinement filters (left sidebar)
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [departureType, setDepartureType] = useState<DepartureFilter>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [enRouteOnly, setEnRouteOnly] = useState(false);

  const destinationDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchJourneys = useCallback(
    async (overrides?: {
      originLocationId?: string;
      destination?: string;
      date?: string;
      minSeats?: string;
      sort?: 'soonest' | 'cheapest';
    }) => {
      setLoading(true);
      setErrorMsg(null);
      const o = overrides?.originLocationId ?? originLocationId;
      const dest = overrides?.destination ?? destination;
      const d = overrides?.date ?? date;
      const seats = overrides?.minSeats ?? minSeats;
      const s = overrides?.sort ?? sort;

      try {
        const res = await ridesService.listJourneys({
          originLocationId: o || undefined,
          destination: dest.trim() || undefined,
          date: d || undefined,
          minSeats: seats ? Number(seats) : undefined,
          sort: s,
        });
        setJourneys(res.journeys);
      } catch (err) {
        setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.network'));
      } finally {
        setLoading(false);
      }
    },
    [originLocationId, destination, date, minSeats, sort, t]
  );

  useEffect(() => {
    void ridesService
      .listLocations()
      .then((locs) => setLocations(locs))
      .catch(() => setLocations([]));
  }, []);

  useEffect(() => {
    void fetchJourneys();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastEventTick]);

  useEffect(() => {
    return () => {
      if (destinationDebounceRef.current) {
        clearTimeout(destinationDebounceRef.current);
      }
    };
  }, []);

  const syncUrlAndFetch = useCallback(
    (overrides?: {
      originLocationId?: string;
      destination?: string;
      date?: string;
      minSeats?: string;
      sort?: 'soonest' | 'cheapest';
    }) => {
      const o = overrides?.originLocationId ?? originLocationId;
      const dest = overrides?.destination ?? destination;
      const d = overrides?.date ?? date;
      const seats = overrides?.minSeats ?? minSeats;
      const s = overrides?.sort ?? sort;

      const nextParams = new URLSearchParams();
      if (o) nextParams.set('originLocationId', o);
      if (dest.trim()) nextParams.set('destination', dest.trim());
      if (d) nextParams.set('date', d);
      if (seats && seats !== '1') nextParams.set('minSeats', seats);
      if (s !== 'soonest') nextParams.set('sort', s);
      setSearchParams(nextParams, { replace: true });
      void fetchJourneys(overrides);
    },
    [originLocationId, destination, date, minSeats, sort, setSearchParams, fetchJourneys]
  );

  const handleDestinationChange = (nextDestination: string) => {
    setDestination(nextDestination);
    if (destinationDebounceRef.current) {
      clearTimeout(destinationDebounceRef.current);
    }
    destinationDebounceRef.current = setTimeout(() => {
      syncUrlAndFetch({ destination: nextDestination });
    }, 250);
  };

  const handleReset = () => {
    if (destinationDebounceRef.current) {
      clearTimeout(destinationDebounceRef.current);
    }
    setOriginLocationId('');
    setDestination('');
    setDate('');
    setMinSeats('1');
    setSort('soonest');
    setMinPrice('');
    setMaxPrice('');
    setDepartureType('all');
    setVerifiedOnly(false);
    setEnRouteOnly(false);
    setGeoMessage(null);
    setMobileFiltersOpen(false);
    setSearchParams({}, { replace: true });
    void fetchJourneys({
      originLocationId: '',
      destination: '',
      date: '',
      minSeats: '1',
      sort: 'soonest',
    });
  };

  const handleUseMyLocation = () => {
    setGeoMessage(null);
    if (!navigator.geolocation) {
      setGeoMessage(t('common:location.geolocationUnsupported'));
      return;
    }

    setDetectingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = nearestLocationId(
          pos.coords.latitude,
          pos.coords.longitude,
          locations
        );
        if (nearest) {
          setOriginLocationId(nearest);
          syncUrlAndFetch({ originLocationId: nearest });
        }
        setDetectingGeo(false);
      },
      () => {
        setGeoMessage(t('common:location.permissionDenied'));
        const defaultRef = locations.find((l) => l.isDefaultReference);
        if (defaultRef) {
          setOriginLocationId(defaultRef.id);
          syncUrlAndFetch({ originLocationId: defaultRef.id });
        }
        setDetectingGeo(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const filteredJourneys = useMemo(() => {
    const minP = minPrice.trim() ? Number(minPrice) : null;
    const maxP = maxPrice.trim() ? Number(maxPrice) : null;

    return journeys.filter((j) => {
      if (minP !== null && !Number.isNaN(minP) && j.pricePerSeatRwf < minP) return false;
      if (maxP !== null && !Number.isNaN(maxP) && j.pricePerSeatRwf > maxP) return false;
      if (departureType === 'flexible' && !j.isFlexibleDeparture) return false;
      if (departureType === 'scheduled' && j.isFlexibleDeparture) return false;
      if (verifiedOnly && j.driverProfile.verificationStatus !== 'VERIFIED') return false;
      if (enRouteOnly && !j.acceptsEnRoutePickups) return false;
      return true;
    });
  }, [journeys, minPrice, maxPrice, departureType, verifiedOnly, enRouteOnly]);

  const groupedJourneys = useMemo(() => {
    const dateGroups = new Map<string, Journey[]>();
    const flexibleGroup: Journey[] = [];

    for (const j of filteredJourneys) {
      if (!j.departureAt) {
        flexibleGroup.push(j);
      } else {
        const key = getKigaliDateKey(j.departureAt);
        const existing = dateGroups.get(key);
        if (existing) {
          existing.push(j);
        } else {
          dateGroups.set(key, [j]);
        }
      }
    }

    const sections: Array<{ key: string; label: string; items: Journey[] }> = [];
    const sortedDateKeys = Array.from(dateGroups.keys()).sort();
    for (const key of sortedDateKeys) {
      sections.push({
        key,
        label: formatGroupDateHeading(key, locale),
        items: dateGroups.get(key) ?? [],
      });
    }

    if (flexibleGroup.length > 0) {
      sections.push({
        key: 'flexible',
        label: t('rides:discovery.flexibleGroup'),
        items: flexibleGroup,
      });
    }

    return sections;
  }, [filteredJourneys, locale, t]);

  const activeFilterCount =
    (originLocationId ? 1 : 0) +
    (destination.trim() ? 1 : 0) +
    (date ? 1 : 0) +
    (minSeats !== '1' ? 1 : 0) +
    (sort !== 'soonest' ? 1 : 0) +
    (minPrice.trim() ? 1 : 0) +
    (maxPrice.trim() ? 1 : 0) +
    (departureType !== 'all' ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (enRouteOnly ? 1 : 0);

  const selectedOrigin = locations.find((l) => l.id === originLocationId);

  const originOptions = useMemo(
    () => [
      { value: '', label: t('rides:discovery.allOrigins') },
      ...locations.map((loc) => ({
        value: loc.id,
        label: loc.name,
        description: loc.district,
      })),
    ],
    [locations, t]
  );

  const seatsOptions = useMemo(
    () => [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: String(n) })),
    []
  );

  const sortOptions = useMemo(
    () => [
      { value: 'soonest', label: t('rides:discovery.sortSoonest') },
      { value: 'cheapest', label: t('rides:discovery.sortCheapest') },
    ],
    [t]
  );

  const filterForm = (
    <div className="flex flex-col gap-4">
      {/* Route inputs (instant filtering, no submit button required) */}
      <div className="flex flex-col gap-3">
        <Select
          variant="underline"
          ariaLabel={t('rides:discovery.originLabel')}
          value={originLocationId}
          onChange={(next) => {
            setOriginLocationId(next);
            syncUrlAndFetch({ originLocationId: next });
          }}
          options={originOptions}
          icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
        />

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={detectingGeo}
          className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-[#16284d] hover:underline disabled:opacity-50 cursor-pointer"
        >
          <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {detectingGeo
              ? t('common:location.detecting')
              : t('common:location.useMyLocation')}
          </span>
        </button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute start-0 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label={t('rides:discovery.destinationLabel')}
            placeholder={t('rides:discovery.destinationPlaceholder')}
            className="ryder-input ryder-input--icon h-10 min-h-10 pe-7 text-[13px]"
            value={destination}
            onChange={(e) => handleDestinationChange(e.target.value)}
          />
          {destination ? (
            <button
              type="button"
              onClick={() => handleDestinationChange('')}
              aria-label={t('common:actions.reset')}
              className="absolute end-0 top-1/2 -translate-y-1/2 text-ink/35 hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <DatePicker
          variant="underline"
          ariaLabel={t('rides:discovery.dateLabel')}
          placeholder={t('rides:discovery.dateLabel')}
          value={date}
          locale={locale}
          onChange={(nextDate) => {
            setDate(nextDate);
            syncUrlAndFetch({ date: nextDate });
          }}
        />
      </div>

      {/* Filters divider */}
      <div className="flex flex-col gap-4 border-t border-black/[0.07] pt-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
            {t('rides:discovery.filters')}
          </span>
          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-[#16284d] hover:underline cursor-pointer"
            >
              {t('common:actions.reset')}
            </button>
          ) : null}
        </div>

        {/* Seats & Sort */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="mb-1 block text-xs font-medium text-ink/70">
              {t('rides:discovery.seatsLabel')}
            </span>
            <Select
              variant="underline"
              size="sm"
              ariaLabel={t('rides:discovery.seatsLabel')}
              value={minSeats}
              onChange={(next) => {
                setMinSeats(next);
                syncUrlAndFetch({ minSeats: next });
              }}
              options={seatsOptions}
              icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
            />
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-ink/70">
              {t('rides:discovery.sortLabel')}
            </span>
            <Select
              variant="underline"
              size="sm"
              ariaLabel={t('rides:discovery.sortLabel')}
              value={sort}
              onChange={(next) => {
                const nextSort = next === 'cheapest' ? 'cheapest' : 'soonest';
                setSort(nextSort);
                syncUrlAndFetch({ sort: nextSort });
              }}
              options={sortOptions}
              icon={<ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />}
            />
          </div>
        </div>

        {/* Price range */}
        <div>
          <span className="mb-1.5 block text-xs font-medium text-ink/70">
            {t('rides:discovery.priceRange')}
          </span>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={0}
              step={100}
              aria-label={t('rides:discovery.minPrice')}
              placeholder={t('rides:discovery.minPrice')}
              className="ryder-input h-9 min-h-9 text-[13px]"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
            <input
              type="number"
              min={0}
              step={100}
              aria-label={t('rides:discovery.maxPrice')}
              placeholder={t('rides:discovery.maxPrice')}
              className="ryder-input h-9 min-h-9 text-[13px]"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>
        </div>

        {/* Departure type */}
        <div>
          <span className="mb-1.5 block text-xs font-medium text-ink/70">
            {t('rides:discovery.departureType')}
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f1f5f9] p-1">
            {(
              [
                ['all', t('rides:discovery.departureAll')],
                ['flexible', t('rides:discovery.departureFlexible')],
                ['scheduled', t('rides:discovery.departureScheduled')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setDepartureType(val)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  departureType === val
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-ink/55 hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Driver & ride checkboxes */}
        <div className="flex flex-col gap-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink/80">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-black/20 accent-[#0e0f12]"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
            />
            <span>{t('rides:discovery.verifiedOnly')}</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink/80">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-black/20 accent-[#0e0f12]"
              checked={enRouteOnly}
              onChange={(e) => setEnRouteOnly(e.target.checked)}
            />
            <span>{t('rides:discovery.enRouteOnly')}</span>
          </label>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100svh-4.375rem)] bg-[#f8fafc] text-ink">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Mobile filter button */}
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMobileFiltersOpen(true)}
            className="w-full justify-center"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>{t('rides:discovery.filters')}</span>
            {activeFilterCount > 0 ? (
              <span className="grid h-4 min-w-4 place-items-center rounded-full bg-[#0e0f12] px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Desktop Left Filter Sidebar (fixed on scroll) */}
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(15,23,42,0.16)]">
              {filterForm}
            </div>
          </aside>

          {/* Right Listings Column */}
          <main className="min-w-0 lg:col-span-8 xl:col-span-9">
            {/* Listings header */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[#16284d] shadow-xs ring-1 ring-black/[0.06]">
                  <Search className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
                    {selectedOrigin
                      ? `${t('rides:discovery.title')} · ${selectedOrigin.name}`
                      : t('rides:discovery.title')}
                  </h1>
                  <p className="text-xs font-medium text-ink/55">
                    {date ? formatGroupDateHeading(date, locale) : t('rides:discovery.allDates')}{' '}
                    ·{' '}
                    {loading
                      ? t('rides:discovery.loading')
                      : t('rides:discovery.resultsCount', { count: filteredJourneys.length })}
                  </p>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-ink/65 shadow-xs ring-1 ring-black/[0.06]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                {t('rides:discovery.liveDepartures')}
              </span>
            </div>

            {geoMessage ? (
              <Alert tone="info" className="mb-4">
                {geoMessage}
              </Alert>
            ) : null}

            {errorMsg ? (
              <Alert tone="danger" className="mb-4">
                <div className="flex items-center justify-between gap-3">
                  <span>{errorMsg}</span>
                  <Button variant="secondary" size="sm" onClick={() => void fetchJourneys()}>
                    {t('common:actions.retry')}
                  </Button>
                </div>
              </Alert>
            ) : null}

            {loading ? (
              <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-black/[0.07] bg-white p-12 shadow-[0_6px_24px_-18px_rgba(15,23,42,0.16)]">
                <Loader label={t('rides:discovery.loading')} />
              </div>
            ) : filteredJourneys.length === 0 ? (
              <div className="rounded-2xl border border-black/[0.07] bg-white p-6 shadow-[0_6px_24px_-18px_rgba(15,23,42,0.16)]">
                <EmptyState
                  title={t('rides:discovery.emptyTitle')}
                  description={t('rides:discovery.emptyBody')}
                  action={
                    <Button variant="secondary" onClick={handleReset}>
                      {t('rides:discovery.clearFilters')}
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {groupedJourneys.map((group) => (
                  <section
                    key={group.key}
                    className="overflow-hidden rounded-2xl border border-black/[0.07] bg-white shadow-[0_6px_24px_-18px_rgba(15,23,42,0.16)]"
                  >
                    <header className="border-b border-black/[0.06] bg-[#edf2f7] px-4 py-2.5 sm:px-5">
                      <h2 className="text-[13px] font-semibold text-[#16284d]">
                        {group.label}
                      </h2>
                    </header>
                    <div className="divide-y divide-black/[0.06]">
                      {group.items.map((journey) => (
                        <RideCard key={journey.id} journey={journey} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {mobileFiltersOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('rides:discovery.filters')}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4 lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">
                {t('rides:discovery.filters')}
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label={t('common:actions.cancel')}
                className="grid h-8 w-8 place-items-center rounded-full text-ink/60 hover:bg-black/[0.05] hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {filterForm}
          </div>
        </div>
      ) : null}
    </div>
  );
}
