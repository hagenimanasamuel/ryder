export const DEFAULT_RWANDA_CENTER: [number, number] = [-1.4998, 29.6088];
export const DEFAULT_MAP_ZOOM = 11;

export interface MapProviderConfig {
  streetTileUrl: string;
  streetAttribution: string;
  satelliteTileUrl: string;
  satelliteAttribution: string;
  routingUrl: string;
}

export interface RoadRouteResult {
  coordinates: Array<[number, number]>;
  distanceKm: number;
  durationMin: number;
  isRoadGeometry: boolean;
}

const routeCache = new Map<string, RoadRouteResult>();

/**
 * Separates map tile & routing provider configuration from UI and business logic
 * so providers can be swapped via environment variables without changing components.
 */
export function getMapProviderConfig(): MapProviderConfig {
  return {
    streetTileUrl:
      (import.meta.env.VITE_MAP_TILE_URL as string | undefined) ||
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    streetAttribution:
      (import.meta.env.VITE_MAP_ATTRIBUTION as string | undefined) ||
      '&copy; OpenStreetMap contributors',
    satelliteTileUrl:
      (import.meta.env.VITE_SATELLITE_TILE_URL as string | undefined) ||
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    satelliteAttribution:
      (import.meta.env.VITE_SATELLITE_ATTRIBUTION as string | undefined) ||
      'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    routingUrl:
      (import.meta.env.VITE_ROUTING_URL as string | undefined) ||
      'https://router.project-osrm.org/route/v1/driving',
  };
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function fetchRoadRoute(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): Promise<RoadRouteResult> {
  const cacheKey = `${fromLat.toFixed(4)},${fromLng.toFixed(4)}->${toLat.toFixed(4)},${toLng.toFixed(4)}`;
  const cached = routeCache.get(cacheKey);
  if (cached) return cached;

  const { routingUrl } = getMapProviderConfig();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `${routingUrl}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates: Array<[number, number]> };
        }>;
      };
      const route = json.routes?.[0];
      if (route?.geometry?.coordinates && route.geometry.coordinates.length >= 2) {
        const result: RoadRouteResult = {
          coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
          distanceKm: Math.round((route.distance / 1000) * 10) / 10,
          durationMin: Math.max(1, Math.round(route.duration / 60)),
          isRoadGeometry: true,
        };
        routeCache.set(cacheKey, result);
        return result;
      }
    }
  } catch {
    // Fallback below when offline or routing endpoint unavailable
  }

  const approxKm = Math.round(haversineKm(fromLat, fromLng, toLat, toLng) * 10) / 10;
  return {
    coordinates: [
      [fromLat, fromLng],
      [toLat, toLng],
    ],
    distanceKm: approxKm,
    durationMin: Math.max(1, Math.round((approxKm / 50) * 60)),
    isRoadGeometry: false,
  };
}
