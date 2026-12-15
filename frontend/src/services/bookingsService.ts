import type { AuthUser, Booking, PaymentMethod, UserReport } from '../types/api.ts';
import { apiRequest, setStoredAuthToken } from './apiClient.ts';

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

  /** Asks the provider for the latest mobile-money status while the PIN prompt is open. */
  async refreshPayment(id: string): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}/payment`);
    return data.booking;
  },

  async requestSeats(payload: {
    journeyId: string;
    seatsRequested: number;
    preferredDepartureTime?: string;
    pickupNote?: string;
    passengerPickupLat?: number | null;
    passengerPickupLng?: number | null;
    passengerDropoffLat?: number | null;
    passengerDropoffLng?: number | null;
    passengerDropoffName?: string | null;
    paymentMethod?: PaymentMethod;
    payerPhone?: string;
  }): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.booking;
  },

  /** Books seats with no account. Creates a passenger account with the given email and starts a session. */
  async requestGuestSeats(payload: {
    journeyId: string;
    seatsRequested: number;
    passengerName: string;
    passengerEmail: string;
    passengerPhone: string;
    preferredLocale?: 'en' | 'rw' | 'ar';
    preferredDepartureTime?: string;
    pickupNote?: string;
    passengerPickupLat?: number | null;
    passengerPickupLng?: number | null;
    paymentMethod?: PaymentMethod;
    payerPhone?: string;
  }): Promise<{ booking: Booking; user: AuthUser }> {
    const { data } = await apiRequest<{ booking: Booking; user: AuthUser; token?: string }>(
      '/bookings/guest',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    if (data.token) setStoredAuthToken(data.token);
    return { booking: data.booking, user: data.user };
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

  async requestStart(id: string): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}/request-start`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return data.booking;
  },

  async confirmStart(id: string): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}/confirm-start`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return data.booking;
  },

  async updateLocation(
    id: string,
    payload: { lat: number; lng: number; accuracyM?: number | null }
  ): Promise<{ booking: Booking; ignoredInaccurate: boolean; arrived: boolean }> {
    const { data } = await apiRequest<{
      booking: Booking;
      ignoredInaccurate: boolean;
      arrived: boolean;
    }>(`/bookings/${id}/location`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  },

  async passengerComplete(id: string): Promise<{ booking: Booking; alreadyCompleted: boolean }> {
    const { data } = await apiRequest<{ booking: Booking; alreadyCompleted: boolean }>(
      `/bookings/${id}/passenger-complete`,
      {
        method: 'POST',
        body: JSON.stringify({}),
      }
    );
    return data;
  },

  async driverComplete(
    id: string,
    payload: {
      manualFallback?: boolean;
      lat?: number | null;
      lng?: number | null;
      accuracyM?: number | null;
    } = {}
  ): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}/driver-complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.booking;
  },

  async dispute(id: string, reason: string): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}/dispute`, {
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
