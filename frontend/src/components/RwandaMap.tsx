import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Journey } from '../types/api.ts';
import {
  DEFAULT_MAP_ZOOM,
  DEFAULT_RWANDA_CENTER,
  getMapProviderConfig,
} from '../services/mapProvider.ts';
import { formatRwf } from '../utils/format.ts';
import type { AppLocale } from '../i18n/index.ts';
import { Button } from './ui/Button.tsx';
import { Alert } from './ui/Alert.tsx';

function createMarkerIcon(selected: boolean, kind: 'origin' | 'destination') {
  const bg = kind === 'destination' ? '#15803D' : selected ? '#16284D' : '#334155';
  const size = selected ? 18 : 14;
  const ring = selected ? '0 0 0 4px rgba(22,40,77,0.28)' : '0 1px 3px rgba(0,0,0,0.35)';

  return L.divIcon({
    className: 'ryder-map-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2px solid #ffffff;box-shadow:${ring};"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function MapViewSync({
  center,
  zoom,
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);
  return null;
}

interface RwandaMapProps {
  journeys: Journey[];
  selectedJourneyId: string | null;
  onSelectJourney: (id: string) => void;
  userCoords: [number, number] | null;
}

export function RwandaMap({
  journeys,
  selectedJourneyId,
  onSelectJourney,
  userCoords,
}: RwandaMapProps) {
  const { t, i18n } = useTranslation(['rides', 'common']);
  const locale = (i18n.language as AppLocale) || 'en';
  const config = useMemo(() => getMapProviderConfig(), []);
  const [tileError, setTileError] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_RWANDA_CENTER);
  const [mapZoom, setMapZoom] = useState(DEFAULT_MAP_ZOOM);

  const selectedJourney = useMemo(
    () => journeys.find((j) => j.id === selectedJourneyId) ?? null,
    [journeys, selectedJourneyId]
  );

  useEffect(() => {
    if (selectedJourney) {
      setMapCenter([selectedJourney.originLat, selectedJourney.originLng]);
      setMapZoom(11);
    } else if (userCoords) {
      setMapCenter(userCoords);
      setMapZoom(12);
    }
  }, [selectedJourney, userCoords]);

  const handleResetView = () => {
    setMapCenter(DEFAULT_RWANDA_CENTER);
    setMapZoom(DEFAULT_MAP_ZOOM);
  };

  return (
    <div className="ryder-panel overflow-hidden flex flex-col">
      <div className="px-4 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-[var(--color-text)]">{t('rides:map.title')}</span>
        <Button variant="secondary" size="sm" onClick={handleResetView}>
          <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('rides:map.resetView')}</span>
        </Button>
      </div>

      {tileError ? (
        <div className="p-3 border-b border-[var(--color-border)]">
          <Alert tone="warning">{t('rides:map.tileError')}</Alert>
        </div>
      ) : null}

      <div className="h-[340px] lg:h-[540px] w-full relative z-0">
        <MapContainer
          center={DEFAULT_RWANDA_CENTER}
          zoom={DEFAULT_MAP_ZOOM}
          scrollWheelZoom
          className="h-full w-full"
        >
          <MapViewSync center={mapCenter} zoom={mapZoom} />
          <TileLayer
            url={config.tileUrl}
            attribution={config.attribution}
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
                icon={createMarkerIcon(isSelected, 'origin')}
                eventHandlers={{
                  click: () => onSelectJourney(journey.id),
                }}
              >
                <Popup>
                  <div className="text-xs leading-5">
                    <div className="font-semibold">
                      {journey.originName} &rarr; {journey.destinationName}
                    </div>
                    <div>{journey.pickupDescription}</div>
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
                positions={[
                  [selectedJourney.originLat, selectedJourney.originLng],
                  [selectedJourney.destinationLat, selectedJourney.destinationLng],
                ]}
                pathOptions={{ color: '#16284D', weight: 3, dashArray: '6 6' }}
              />
            </>
          ) : null}
        </MapContainer>
      </div>
    </div>
  );
}
