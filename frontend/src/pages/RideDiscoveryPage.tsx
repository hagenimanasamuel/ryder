import { useCallback, useEffect, useState } from 'react';
import { LocateFixed, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import type { Journey, ReferenceLocation } from '../types/api.ts';
import { ridesService } from '../services/ridesService.ts';
import { ApiError } from '../services/apiClient.ts';
import { DEFAULT_RWANDA_CENTER } from '../services/mapProvider.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { RideCard } from '../components/RideCard.tsx';
import { RwandaMap } from '../components/RwandaMap.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';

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

export function RideDiscoveryPage() {
  const { t } = useTranslation(['rides', 'common']);
  const [searchParams, setSearchParams] = useSearchParams();
  const { lastEventTick } = useRealtime();

  const [locations, setLocations] = useState<ReferenceLocation[]>([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [detectingGeo, setDetectingGeo] = useState(false);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [directionsOrigin, setDirectionsOrigin] = useState<[number, number] | null>(null);
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>(null);

  const [originLocationId, setOriginLocationId] = useState(
    searchParams.get('originLocationId') || ''
  );
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [minSeats, setMinSeats] = useState(searchParams.get('minSeats') || '1');
  const [sort, setSort] = useState<'soonest' | 'cheapest'>(
    searchParams.get('sort') === 'cheapest' ? 'cheapest' : 'soonest'
  );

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
        setTotal(res.total);
        setSelectedJourneyId((prev) =>
          res.journeys.some((j) => j.id === prev) ? prev : (res.journeys[0]?.id ?? null)
        );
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

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextParams = new URLSearchParams();
    if (originLocationId) nextParams.set('originLocationId', originLocationId);
    if (destination.trim()) nextParams.set('destination', destination.trim());
    if (date) nextParams.set('date', date);
    if (minSeats && minSeats !== '1') nextParams.set('minSeats', minSeats);
    if (sort !== 'soonest') nextParams.set('sort', sort);
    setSearchParams(nextParams, { replace: true });
    void fetchJourneys();
  };

  const handleReset = () => {
    setOriginLocationId('');
    setDestination('');
    setDate('');
    setMinSeats('1');
    setSort('soonest');
    setGeoMessage(null);
    setDirectionsOrigin(null);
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
      setUserCoords(DEFAULT_RWANDA_CENTER);
      return;
    }

    setDetectingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserCoords(coords);
        const nearest = nearestLocationId(coords[0], coords[1], locations);
        if (nearest) {
          setOriginLocationId(nearest);
        }
        setDetectingGeo(false);
      },
      () => {
        setGeoMessage(t('common:location.permissionDenied'));
        setUserCoords(DEFAULT_RWANDA_CENTER);
        const defaultRef = locations.find((l) => l.isDefaultReference);
        if (defaultRef) {
          setOriginLocationId(defaultRef.id);
        }
        setDetectingGeo(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleDirections = (journey: Journey) => {
    setSelectedJourneyId(journey.id);
    if (userCoords) {
      setDirectionsOrigin(userCoords);
    } else {
      setDirectionsOrigin(DEFAULT_RWANDA_CENTER);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
      <section className="ryder-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h1 className="text-lg font-semibold text-[var(--color-text)]">
              {t('rides:discovery.title')}
            </h1>
            <p className="text-xs text-[var(--color-muted)]">{t('rides:discovery.subtitle')}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleUseMyLocation}
            disabled={detectingGeo}
          >
            <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {detectingGeo
                ? t('common:location.detecting')
                : t('common:location.useMyLocation')}
            </span>
          </Button>
        </div>

        {geoMessage ? (
          <Alert tone="info" className="mb-3">
            {geoMessage}
          </Alert>
        ) : null}

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="filter-origin" className="text-xs font-medium text-[var(--color-text)]">
              {t('rides:discovery.originLabel')}
            </label>
            <select
              id="filter-origin"
              className="ryder-input"
              value={originLocationId}
              onChange={(e) => setOriginLocationId(e.target.value)}
            >
              <option value="">{t('rides:discovery.allOrigins')}</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.district})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="filter-destination"
              className="text-xs font-medium text-[var(--color-text)]"
            >
              {t('rides:discovery.destinationLabel')}
            </label>
            <input
              id="filter-destination"
              type="text"
              placeholder={t('rides:discovery.destinationPlaceholder')}
              className="ryder-input"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="filter-date" className="text-xs font-medium text-[var(--color-text)]">
              {t('rides:discovery.dateLabel')}
            </label>
            <input
              id="filter-date"
              type="date"
              className="ryder-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="filter-seats" className="text-xs font-medium text-[var(--color-text)]">
              {t('rides:discovery.seatsLabel')}
            </label>
            <select
              id="filter-seats"
              className="ryder-input"
              value={minSeats}
              onChange={(e) => setMinSeats(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={String(n)}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="filter-sort" className="text-xs font-medium text-[var(--color-text)]">
              {t('rides:discovery.sortLabel')}
            </label>
            <select
              id="filter-sort"
              className="ryder-input"
              value={sort}
              onChange={(e) => setSort(e.target.value === 'cheapest' ? 'cheapest' : 'soonest')}
            >
              <option value="soonest">{t('rides:discovery.sortSoonest')}</option>
              <option value="cheapest">{t('rides:discovery.sortCheapest')}</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" className="flex-1">
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{t('common:actions.search')}</span>
            </Button>
            <Button type="button" variant="secondary" onClick={handleReset}>
              {t('common:actions.reset')}
            </Button>
          </div>
        </form>
      </section>

      {errorMsg ? (
        <Alert tone="danger">
          <div className="flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            <Button variant="secondary" size="sm" onClick={() => void fetchJourneys()}>
              {t('common:actions.retry')}
            </Button>
          </div>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-6 flex flex-col gap-3">
          <div className="text-xs font-medium text-[var(--color-muted)]">
            {loading
              ? t('rides:discovery.loading')
              : t('rides:discovery.resultsCount', { count: total })}
          </div>

          {!loading && journeys.length === 0 ? (
            <EmptyState
              title={t('rides:discovery.emptyTitle')}
              description={t('rides:discovery.emptyBody')}
              action={
                <Button variant="secondary" onClick={handleReset}>
                  {t('rides:discovery.clearFilters')}
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col gap-3">
              {journeys.map((journey) => (
                <RideCard
                  key={journey.id}
                  journey={journey}
                  selected={journey.id === selectedJourneyId}
                  onSelect={setSelectedJourneyId}
                  onDirections={handleDirections}
                />
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 lg:sticky lg:top-20">
          <RwandaMap
            journeys={journeys}
            selectedJourneyId={selectedJourneyId}
            onSelectJourney={setSelectedJourneyId}
            userCoords={userCoords}
            onRequestUserLocation={handleUseMyLocation}
            directionsOrigin={directionsOrigin}
          />
        </section>
      </div>
    </div>
  );
}
