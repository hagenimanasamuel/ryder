import type { Booking, PaymentMethod, UserReport } from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export const bookingsService = {
  async listMine(): Promise<Booking[]> {
    const { data } = await apiRequest<{ bookings: Booking[] }>('/bookings/me');
    return data.bookings;
  },

  async listDriverRequests(): Promise<Booking[]> {
    const { data } = await apiRequest<{ bookings: Booking[] }>('/driver/bookings');
    return data.bookings;
  },

  async getById(id: string): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}`);
    return data.booking;
  },

  async requestSeats(payload: {
    journeyId: string;
    seatsRequested: number;
    pickupNote?: string;
    passengerPickupLat?: number | null;
    passengerPickupLng?: number | null;
    paymentMethod?: PaymentMethod;
  }): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.booking;
  },

  async respond(id: string, action: 'ACCEPT' | 'REJECT'): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    return data.booking;
  },

  async cancel(id: string, reason?: string): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return data.booking;
  },

  async submitReport(payload: {
    reportedUserId?: string;
    journeyId?: string;
    bookingId?: string;
    reason: string;
    details: string;
  }): Promise<UserReport> {
    const { data } = await apiRequest<{ report: UserReport }>('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.report;
  },
};
