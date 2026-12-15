import type { RideRequest } from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export const rideRequestsService = {
  async listOpen(params?: {
    origin?: string;
    destination?: string;
    originLocationId?: string;
    destinationLocationId?: string;
    date?: string;
    limit?: number;
  }): Promise<RideRequest[]> {
    const query = new URLSearchParams();
    if (params?.origin) query.set('origin', params.origin);
    if (params?.destination) query.set('destination', params.destination);
    if (params?.originLocationId) query.set('originLocationId', params.originLocationId);
    if (params?.destinationLocationId) query.set('destinationLocationId', params.destinationLocationId);
    if (params?.date) query.set('date', params.date);
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    const { data } = await apiRequest<{ rideRequests: RideRequest[] }>(
      `/ride-requests${qs ? `?${qs}` : ''}`
    );
    return data.rideRequests;
  },

  async listMine(): Promise<RideRequest[]> {
    const { data } = await apiRequest<{ rideRequests: RideRequest[] }>('/ride-requests/me');
    return data.rideRequests;
  },

  async create(payload: {
    originLocationId?: string | null;
    destinationLocationId?: string | null;
    originName?: string;
    originLat?: number;
    originLng?: number;
    destinationName?: string;
    destinationLat?: number;
    destinationLng?: number;
    travelDate: string;
    preferredTimeWindow?: string | null;
    seatsNeeded: number;
    maxPricePerSeatRwf?: number | null;
    notes?: string | null;
  }): Promise<RideRequest> {
    const { data } = await apiRequest<{ rideRequest: RideRequest }>('/ride-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.rideRequest;
  },

  async cancel(id: string): Promise<RideRequest> {
    const { data } = await apiRequest<{ rideRequest: RideRequest }>(`/ride-requests/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return data.rideRequest;
  },

  async offerJourney(requestId: string, journeyId: string): Promise<RideRequest> {
    const { data } = await apiRequest<{ rideRequest: RideRequest }>(
      `/ride-requests/${requestId}/offer`,
      {
        method: 'POST',
        body: JSON.stringify({ journeyId }),
      }
    );
    return data.rideRequest;
  },
};
