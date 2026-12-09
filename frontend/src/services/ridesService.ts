import type { Journey, ReferenceLocation } from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export interface JourneyFilters {
  originLocationId?: string;
  destination?: string;
  area?: string;
  date?: string;
  minSeats?: number;
  sort?: 'soonest' | 'cheapest';
  page?: number;
  limit?: number;
}

export const ridesService = {
  async listLocations(): Promise<ReferenceLocation[]> {
    const { data } = await apiRequest<{ locations: ReferenceLocation[] }>('/locations');
    return data.locations;
  },

  async listJourneys(filters: JourneyFilters = {}): Promise<{
    journeys: Journey[];
    total: number;
  }> {
    const params = new URLSearchParams();
    if (filters.originLocationId) params.set('originLocationId', filters.originLocationId);
    if (filters.destination) params.set('destination', filters.destination);
    if (filters.area) params.set('area', filters.area);
    if (filters.date) params.set('date', filters.date);
    if (filters.minSeats) params.set('minSeats', String(filters.minSeats));
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.limit) params.set('limit', String(filters.limit));

    const qs = params.toString();
    const { data, meta } = await apiRequest<{ journeys: Journey[] }>(
      `/journeys${qs ? `?${qs}` : ''}`
    );

    return {
      journeys: data.journeys,
      total: typeof meta?.total === 'number' ? meta.total : data.journeys.length,
    };
  },

  async getJourney(id: string): Promise<Journey> {
    const { data } = await apiRequest<{ journey: Journey }>(`/journeys/${id}`);
    return data.journey;
  },
};
