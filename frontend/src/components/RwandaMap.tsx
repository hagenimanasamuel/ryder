import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Crosshair,
  Layers,
  List,
  LocateFixed,
  Maximize2,
  Minimize2,
  Navigation,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Journey } from '../types/api.ts';
import {
  DEFAULT_MAP_ZOOM,
  DEFAULT_RWANDA_CENTER,
  fetchRoadRoute,
  getMapProviderConfig,
  type RoadRouteResult,
} from '../services/mapProvider.ts';
import { formatRwf } from '../utils/format.ts';
import type { AppLocale } from '../i18n/index.ts';
import { Button } from './ui/Button.tsx';
import { Alert } from './ui/Alert.tsx';

function createMarkerIcon(selected: boolean, kind: 'origin' | 'destination' | 'user' | 'pickup') {
  let bg = '#334155';
  if (kind === 'destination') bg = '#15803D';
  else if (kind === 'user') bg = '#1D4ED8';
  else if (kind === 'pickup') bg = '#D97706';
  else if (selected) bg = '#16284D';

  const size = selected || kind === 'pickup' ? 18 : 14;
  const ring = selected ? '0 0 0 4px rgba(22,40,77,0.28)' : '0 1px 4px rgba(0,0,0,0.35)';

  return L.divIcon({
    className: 'ryder-map-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2px solid #ffffff;box-shadow:${ring};"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createCarIcon() {
  return L.divIcon({
    className: 'ryder-map-car',
    html: `<div style="display:grid;place-items:center;width:30px;height:30px;border-radius:9999px;background:#ffffff;border:2px solid #16284D;box-shadow:0 2px 8px rgba(0,0,0,0.28);"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#16284D" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l1.8-4.6A2 2 0 0 1 7.7 7h8.6a2 2 0 0 1 1.9 1.4L20 13"/><path d="M3 13h18v4h-2.5M5.5 17H3v-4"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></svg></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function MapViewSync({
  center,
  zoom,
  fullscreen,
}: {
  center: [number, number];
  zoom: number;
  fullscreen: boolean;
}) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);

  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 120);
    return () => clearTimeout(timer);
  }, [fullscreen, map]);

  return null;
}

function MapClickHandler({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

interface RwandaMapProps {
  journeys: Journey[];
  selectedJourneyId: string | null;
  onSelectJourney: (id: string) => void;
  userCoords: [number, number] | null;
  onRequestUserLocation?: () => void;
  pickedCoords?: [number, number] | null;
  onPickCoords?: (lat: number, lng: number) => void;
  previewRadiusKm?: number;
  directionsOrigin?: [number, number] | null;
  heightClassName?: string;
  /** Fill the remaining height of a flex column instead of using a fixed height. */
  fill?: boolean;
  /** Drop the framed panel chrome for edge-to-edge map layouts. */
  bare?: boolean;
  /** Hide the map control buttons (location, layers, reset view). */
  hideControls?: boolean;
}

export function RwandaMap({
  journeys,
  selectedJourneyId,
  onSelectJourney,
  userCoords,
  onRequestUserLocation,
  pickedCoords,
  onPickCoords,
  previewRadiusKm,
  directionsOrigin,
  heightClassName = 'h-[360px] lg:h-[560px]',
  fill = false,
  bare = false,
  hideControls = false,
}: RwandaMapProps) {
  const { t, i18n } = useTranslation(['rides', 'common']);
  const locale = (i18n.language as AppLocale) || 'en';
  const config = useMemo(() => getMapProviderConfig(), []);
  const [tileError, setTileError] = useState(false);
  const [layerMode, setLayerMode] = useState<'street' | 'satellite'>('street');
  const [fullscreen, setFullscreen] = useState(false);
  const [showFullscreenRides, setShowFullscreenRides] = useState(true);
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_RWANDA_CENTER);
  const [mapZoom, setMapZoom] = useState(DEFAULT_MAP_ZOOM);
  const [roadRoute, setRoadRoute] = useState<RoadRouteResult | null>(null);
  const [approachRoute, setApproachRoute] = useState<RoadRouteResult | null>(null);

  const selectedJourney = useMemo(
    () => journeys.find((j) => j.id === selectedJourneyId) ?? null,
    [journeys, selectedJourneyId]
  );

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  useEffect(() => {
    if (pickedCoords) {
      setMapCenter(pickedCoords);
      setMapZoom(12);
    } else if (selectedJourney) {
      setMapCenter([selectedJourney.originLat, selectedJourney.originLng]);
      setMapZoom(11);
    } else if (userCoords) {
      setMapCenter(userCoords);
      setMapZoom(12);
    }
  }, [selectedJourney, userCoords, pickedCoords]);

  useEffect(() => {
    let active = true;
    if (!selectedJourney) {
      setRoadRoute(null);
      return;
    }
    void fetchRoadRoute(
      selectedJourney.originLat,
      selectedJourney.originLng,
      selectedJourney.destinationLat,
      selectedJourney.destinationLng
    ).then((res) => {
      if (active) setRoadRoute(res);
    });
    return () => {
      active = false;
    };
  }, [selectedJourney]);

  useEffect(() => {
    let active = true;
    if (!directionsOrigin || !selectedJourney) {
      setApproachRoute(null);
      return;
    }
    void fetchRoadRoute(
      directionsOrigin[0],
      directionsOrigin[1],
      selectedJourney.originLat,
      selectedJourney.originLng
    ).then((res) => {
      if (active) setApproachRoute(res);
    });
    return () => {
      active = false;
    };
  }, [directionsOrigin, selectedJourney]);

  const handleResetView = () => {
    setMapCenter(DEFAULT_RWANDA_CENTER);
    setMapZoom(DEFAULT_MAP_ZOOM);
  };

  const activeTileUrl =
    layerMode === 'satellite' ? config.satelliteTileUrl : config.streetTileUrl;
  const activeAttribution =
    layerMode === 'satellite' ? config.satelliteAttribution : config.streetAttribution;

  const wrapperClass = fullscreen
    ? 'fixed inset-0 z-[9999] bg-[var(--color-background)] flex flex-col'
    : `overflow-hidden flex flex-col${bare ? ' bg-white' : ' ryder-panel'}${fill ? ' h-full' : ''}`;

  const mapContainerHeight = fullscreen
    ? 'flex-1 min-h-0'
    : fill
      ? 'h-[360px] max-lg:h-[300px] lg:grow lg:min-h-0'
      : heightClassName;

  const mapElement = (
    <div className={wrapperClass}>
      <div className="px-3.5 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-background)] flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[var(--color-text)]">
            {t('rides:map.title')}
          </span>
          {roadRoute ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] bg-[var(--color-brand)] text-white">
              <Navigation className="w-3 h-3" aria-hidden="true" />
              <span>
                {t('rides:map.directionsInfo', {
                  km: roadRoute.distanceKm,
                  min: roadRoute.durationMin,
                })}
              </span>
            </span>
          ) : null}
        </div>

        <div className={`flex flex-wrap items-center gap-1.5 ${hideControls ? 'hidden' : ''}`}>
          {fullscreen && journeys.length > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowFullscreenRides((v) => !v)}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t('rides:discovery.title')} ({journeys.length})
              </span>
            </Button>
          ) : null}

          {onRequestUserLocation ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRequestUserLocation}
              aria-label={t('rides:map.myLocation')}
            >
              <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="max-sm:hidden">{t('rides:map.myLocation')}</span>
            </Button>
          ) : null}

          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setLayerMode((mode) => (mode === 'street' ? 'satellite' : 'street'))
            }
            aria-label={
              layerMode === 'street'
                ? t('rides:map.satelliteView')
                : t('rides:map.streetView')
            }
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="max-sm:hidden">
              {layerMode === 'street'
                ? t('rides:map.satelliteView')
                : t('rides:map.streetView')}
            </span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleResetView}
            aria-label={t('rides:map.resetView')}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="max-sm:hidden">{t('rides:map.resetView')}</span>
          </Button>

          <Button
            variant={fullscreen ? 'primary' : 'secondary'}
            size="sm"
            aria-label={
              fullscreen ? t('rides:map.fullscreenExit') : t('rides:map.fullscreenEnter')
            }
            onClick={() => setFullscreen((v) => !v)}
          >
            {fullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('rides:map.fullscreenExit')}</span>
              </>
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {onPickCoords ? (
        <div className="px-3.5 py-1.5 bg-[var(--color-info-bg)] text-[var(--color-info)] text-xs border-b border-[var(--color-border)]">
          {t('rides:map.pickOnMapHint')}
        </div>
      ) : null}

      {tileError ? (
        <div className="p-3 border-b border-[var(--color-border)]">
          <Alert tone="warning">{t('rides:map.tileError')}</Alert>
        </div>
      ) : null}

      <div className={`${mapContainerHeight} w-full relative z-0`}>
        <MapContainer
          center={DEFAULT_RWANDA_CENTER}
          zoom={DEFAULT_MAP_ZOOM}
          scrollWheelZoom
          className="h-full w-full"
        >
          <MapViewSync center={mapCenter} zoom={mapZoom} fullscreen={fullscreen} />
          <MapClickHandler onPick={onPickCoords} />
          <TileLayer
            key={layerMode}
            url={activeTileUrl}
            attribution={activeAttribution}
            eventHandlers={{
              tileerror: () => setTileError(true),
            }}
          />

          {journeys.map((journey) => {
            const isSelected = journey.id === selectedJourneyId;
            return (
              <Marker
                key={journey.id}
                position={[journey.originLat, journey.originLng]}
                icon={
                  selectedJourneyId ? createMarkerIcon(isSelected, 'origin') : createCarIcon()
                }
                eventHandlers={{
                  click: () => onSelectJourney(journey.id),
                }}
              >
                <Popup>
                  <div className="text-xs leading-5">
                    <div className="font-semibold">
                      {journey.areaName || journey.originName} &rarr; {journey.destinationName}
                    </div>
                    <div>
                      {t('rides:card.pickupRange', { km: journey.pickupRadiusKm })}
                    </div>
                    {journey.pickupDescription ? <div>{journey.pickupDescription}</div> : null}
                    <div className="mt-1 font-medium">
                      {t('common:currency.rwf', {
                        amount: formatRwf(journey.pricePerSeatRwf, locale),
                      })}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {selectedJourney ? (
            <>
              <Circle
                center={[selectedJourney.originLat, selectedJourney.originLng]}
                radius={selectedJourney.pickupRadiusKm * 1000}
                pathOptions={{
                  color: '#16284D',
                  fillColor: '#16284D',
                  fillOpacity: 0.1,
                  weight: 1.5,
                }}
              />
              <Marker
                position={[selectedJourney.destinationLat, selectedJourney.destinationLng]}
                icon={createMarkerIcon(true, 'destination')}
              >
                <Popup>
                  <div className="text-xs font-medium">
                    {t('rides:map.destinationMarker', { name: selectedJourney.destinationName })}
                  </div>
                </Popup>
              </Marker>
              <Polyline
                positions={
                  roadRoute?.coordinates ?? [
                    [selectedJourney.originLat, selectedJourney.originLng],
                    [selectedJourney.destinationLat, selectedJourney.destinationLng],
                  ]
                }
                pathOptions={{ color: '#16284D', weight: 4, opacity: 0.85 }}
              />
            </>
          ) : null}

          {pickedCoords ? (
            <>
              <Marker position={pickedCoords} icon={createMarkerIcon(true, 'pickup')}>
                <Popup>
                  <div className="text-xs font-medium">{t('rides:map.pickupMarker')}</div>
                </Popup>
              </Marker>
              {previewRadiusKm ? (
                <Circle
                  center={pickedCoords}
                  radius={previewRadiusKm * 1000}
                  pathOptions={{
                    color: '#16284D',
                    fillColor: '#16284D',
                    fillOpacity: 0.12,
                    weight: 1.5,
                  }}
                />
              ) : null}
            </>
          ) : null}

          {userCoords ? (
            <Marker position={userCoords} icon={createMarkerIcon(true, 'user')}>
              <Popup>
                <div className="text-xs font-medium">{t('rides:map.userMarker')}</div>
              </Popup>
            </Marker>
          ) : null}

          {approachRoute ? (
            <Polyline
              positions={approachRoute.coordinates}
              pathOptions={{ color: '#1D4ED8', weight: 3, dashArray: '5 5' }}
            />
          ) : null}
        </MapContainer>

        {fullscreen && showFullscreenRides && journeys.length > 0 ? (
          <aside className="absolute top-3 start-3 bottom-3 w-[calc(100%-1.5rem)] sm:w-80 max-h-[45vh] sm:max-h-none z-[1000] bg-[var(--color-background)]/95 backdrop-blur-sm border border-[var(--color-border)] rounded-[var(--radius-lg)] shadow-lg flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--color-text)]">
                {t('rides:discovery.resultsCount', { count: journeys.length })}
              </span>
              <button
                type="button"
                onClick={() => setShowFullscreenRides(false)}
                className="text-xs text-[var(--color-muted)] hover:text-[var(--color-text)] cursor-pointer"
              >
                {t('common:actions.close')}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[var(--color-border)]">
              {journeys.map((j) => {
                const isSelected = j.id === selectedJourneyId;
                return (
                  <div
                    key={j.id}
                    onClick={() => onSelectJourney(j.id)}
                    className={`p-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--color-surface)] border-s-4 border-s-[var(--color-brand)]'
                        : 'hover:bg-[var(--color-surface)]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-[var(--color-text)]">
                        {j.areaName || j.originName} &rarr; {j.destinationName}
                      </div>
                      <div className="text-xs font-semibold text-[var(--color-brand)] shrink-0">
                        {t('common:currency.rwf', {
                          amount: formatRwf(j.pricePerSeatRwf, locale),
                        })}
                      </div>
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--color-muted)]">
                      {j.driverProfile.user.fullName} |{' '}
                      {t('rides:card.seatsAvailable', { count: j.availableSeats })}
                    </div>
                    <div className="mt-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <Link
                        to={`/rides/${j.id}`}
                        onClick={() => setFullscreen(false)}
                        className="text-[11px] font-medium text-[var(--color-brand)] hover:underline"
                      >
                        {t('rides:card.viewDetails')}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );

  if (fullscreen && typeof document !== 'undefined') {
    return createPortal(mapElement, document.body);
  }

  return mapElement;
}
