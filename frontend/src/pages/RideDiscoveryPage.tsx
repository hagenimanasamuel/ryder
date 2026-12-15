import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  LocateFixed,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { Journey, ReferenceLocation, RideRequest } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { ridesService } from '../services/ridesService.ts';
import { rideRequestsService } from '../services/rideRequestsService.ts';
import { ApiError } from '../services/apiClient.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { formatRwf } from '../utils/format.ts';
import { PlacePicker, type PlaceSelection } from '../components/PlacePicker.tsx';
import { RideCard } from '../components/RideCard.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { DatePicker } from '../components/ui/DatePicker.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { FormField } from '../components/ui/FormField.tsx';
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
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { lastEventTick } = useRealtime();

  const [locations, setLocations] = useState<ReferenceLocation[]>([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [myRideRequests, setMyRideRequests] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [requestFeedback, setRequestFeedback] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [detectingGeo, setDetectingGeo] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Request a Ride modal state
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [reqOrigin, setReqOrigin] = useState<PlaceSelection | null>(null);
  const [reqDestination, setReqDestination] = useState<PlaceSelection | null>(null);
  const [reqDate, setReqDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reqTimeWindow, setReqTimeWindow] = useState('Morning (06:00 - 10:00)');
  const [reqSeats, setReqSeats] = useState('1');
  const [reqMaxPrice, setReqMaxPrice] = useState('1500');
  const [reqNotes, setReqNotes] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);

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

  const loadMyRideRequests = useCallback(async () => {
    if (!user) {
      setMyRideRequests([]);
      return;
    }
    try {
      const list = await rideRequestsService.listMine();
      setMyRideRequests(list.filter((r) => r.status === 'OPEN' || r.status === 'MATCHED'));
    } catch {
      // Non-blocking when offline or unauthenticated
    }
  }, [user]);

  useEffect(() => {
    void loadMyRideRequests();
  }, [loadMyRideRequests, lastEventTick]);

  const openRequestRideModal = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (originLocationId) {
      const loc = locations.find((l) => l.id === originLocationId);
      if (loc) {
        setReqOrigin({
          kind: 'reference',
          id: loc.id,
          name: loc.name,
          lat: loc.latitude,
          lng: loc.longitude,
        });
      }
    }
    if (destination.trim() && !reqDestination) {
      setReqDestination({ kind: 'custom', name: destination.trim() });
    }
    if (date) setReqDate(date);
    setReqError(null);
    setRequestModalOpen(true);
  };

  const handleSubmitRideRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    if (!reqOrigin?.name.trim() || !reqDestination?.name.trim()) {
      setReqError('Select or type both your departure and destination.');
      return;
    }
    if (!reqDate) {
      setReqError('Choose a travel date.');
      return;
    }
    setSubmittingRequest(true);
    try {
      await rideRequestsService.create({
        originLocationId: reqOrigin.kind === 'reference' ? reqOrigin.id ?? null : null,
        destinationLocationId:
          reqDestination.kind === 'reference' ? reqDestination.id ?? null : null,
        originName: reqOrigin.name.trim(),
        originLat: reqOrigin.lat,
        originLng: reqOrigin.lng,
        destinationName: reqDestination.name.trim(),
        destinationLat: reqDestination.lat,
        destinationLng: reqDestination.lng,
        travelDate: new Date(`${reqDate}T08:00:00+02:00`).toISOString(),
        preferredTimeWindow: reqTimeWindow,
        seatsNeeded: Math.max(1, Number(reqSeats) || 1),
        maxPricePerSeatRwf: reqMaxPrice ? Number(reqMaxPrice) : null,
        notes: reqNotes.trim() || null,
      });
      setRequestModalOpen(false);
      setReqNotes('');
      setRequestFeedback(
        'Ride request posted! Drivers publishing trips on your route can now see your request and match with you.'
      );
      await loadMyRideRequests();
    } catch (err) {
      setReqError(err instanceof ApiError ? err.message : 'Could not post ride request.');
    } finally {
      setSubmittingRequest(false);
    }
  };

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

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={openRequestRideModal}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Request a ride</span>
                </Button>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-ink/65 shadow-xs ring-1 ring-black/[0.06]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  {t('rides:discovery.liveDepartures')}
                </span>
              </div>
            </div>

            {requestFeedback ? (
              <Alert tone="success" className="mb-4">
                {requestFeedback}
              </Alert>
            ) : null}

            {myRideRequests.length > 0 ? (
              <div className="mb-4 rounded-2xl border border-blue-200 bg-blue-50/55 p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-blue-950 inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#2f7bff]" aria-hidden="true" />
                    <span>Your requested rides ({myRideRequests.length})</span>
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {myRideRequests.map((rr) => (
                    <div
                      key={rr.id}
                      className="rounded-xl border border-black/[0.07] bg-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-ink">
                          {rr.originName} &rarr; {rr.destinationName}
                        </span>{' '}
                        <span className="text-ink/55">
                          · {rr.travelDate.slice(0, 10)}
                          {rr.preferredTimeWindow ? ` (${rr.preferredTimeWindow})` : ''} ·{' '}
                          {rr.seatsNeeded} {rr.seatsNeeded === 1 ? 'seat' : 'seats'}
                          {rr.maxPricePerSeatRwf
                            ? ` · ${formatRwf(rr.maxPricePerSeatRwf, locale)} RWF`
                            : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {rr.status === 'MATCHED' && rr.matchedJourney ? (
                          <Link
                            to={`/rides/${rr.matchedJourney.id}`}
                            className="inline-flex items-center rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            Driver matched — Book seats
                          </Link>
                        ) : (
                          <span className="rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 text-[11px] font-medium">
                            Visible to drivers
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await rideRequestsService.cancel(rr.id);
                            await loadMyRideRequests();
                          }}
                          className="text-ink/45 hover:text-rose-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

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
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button onClick={openRequestRideModal}>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Request a ride on this route</span>
                      </Button>
                      <Button variant="secondary" onClick={handleReset}>
                        {t('rides:discovery.clearFilters')}
                      </Button>
                    </div>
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

      {/* Request a Ride Modal */}
      {requestModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request a ride"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
          onClick={() => setRequestModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 sm:p-6 shadow-xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ink">Request a ride</h2>
                <p className="text-xs text-ink/60 mt-0.5">
                  Tell drivers where and when you need to go. Drivers see your request when posting trips and match directly with you.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestModalOpen(false)}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-full text-ink/60 hover:bg-black/[0.05] hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {reqError ? (
              <Alert tone="danger" className="mb-3">
                {reqError}
              </Alert>
            ) : null}

            <form onSubmit={handleSubmitRideRequest} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <FormField id="rr-origin" label="Departure">
                  <PlacePicker
                    id="rr-origin"
                    locations={locations}
                    value={reqOrigin}
                    onChange={setReqOrigin}
                    placeholder="Where are you leaving from?"
                  />
                </FormField>
              </div>

              <div className="sm:col-span-2">
                <FormField id="rr-dest" label="Destination">
                  <PlacePicker
                    id="rr-dest"
                    locations={locations}
                    value={reqDestination}
                    onChange={setReqDestination}
                    placeholder="Where are you going?"
                  />
                </FormField>
              </div>

              <FormField id="rr-date" label="Travel date">
                <DatePicker
                  id="rr-date"
                  value={reqDate}
                  locale="en"
                  clearable={false}
                  onChange={setReqDate}
                />
              </FormField>

              <FormField id="rr-window" label="Preferred time">
                <Select
                  id="rr-window"
                  value={reqTimeWindow}
                  onChange={setReqTimeWindow}
                  options={[
                    { value: 'Morning (06:00 - 10:00)', label: 'Morning (06:00 - 10:00)' },
                    { value: 'Midday (10:00 - 14:00)', label: 'Midday (10:00 - 14:00)' },
                    { value: 'Afternoon (14:00 - 18:00)', label: 'Afternoon (14:00 - 18:00)' },
                    { value: 'Evening (18:00 - 21:00)', label: 'Evening (18:00 - 21:00)' },
                    { value: 'Flexible anytime', label: 'Flexible anytime' },
                  ]}
                />
              </FormField>

              <FormField id="rr-seats" label="Seats needed">
                <input
                  id="rr-seats"
                  type="number"
                  min={1}
                  max={8}
                  required
                  className="ryder-input"
                  value={reqSeats}
                  onChange={(e) => setReqSeats(e.target.value)}
                />
              </FormField>

              <FormField id="rr-price" label="Offered fare per seat (RWF)">
                <input
                  id="rr-price"
                  type="number"
                  min={100}
                  step={100}
                  placeholder="e.g. 1500"
                  className="ryder-input"
                  value={reqMaxPrice}
                  onChange={(e) => setReqMaxPrice(e.target.value)}
                />
              </FormField>

              <div className="sm:col-span-2">
                <FormField id="rr-notes" label="Notes for drivers (optional)">
                  <input
                    id="rr-notes"
                    className="ryder-input"
                    placeholder="Pickup landmark, backpack/luggage, etc."
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="sm:col-span-2 pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setRequestModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submittingRequest}>
                  {submittingRequest ? 'Posting...' : 'Post ride request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
