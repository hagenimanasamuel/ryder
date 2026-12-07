export const DEFAULT_RWANDA_CENTER: [number, number] = [-1.4998, 29.6088]; // INES-Ruhengeri, Musanze
export const DEFAULT_MAP_ZOOM = 11;

export interface MapProviderConfig {
  tileUrl: string;
  attribution: string;
  routingUrl?: string;
}

/**
 * Separates map tile & routing provider configuration from UI and business logic
 * so providers can be swapped via environment variables without changing components.
 */
export function getMapProviderConfig(): MapProviderConfig {
  return {
    tileUrl:
      (import.meta.env.VITE_MAP_TILE_URL as string | undefined) ||
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      (import.meta.env.VITE_MAP_ATTRIBUTION as string | undefined) ||
      '&copy; OpenStreetMap contributors',
    routingUrl: (import.meta.env.VITE_ROUTING_URL as string | undefined) || undefined,
  };
}
