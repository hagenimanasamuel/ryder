import type { Booking, DriverWallet, Journey, RideRequest, WithdrawalRequest } from '../types';
import { apiRequest } from './api';

export async function listJourneys(filters: {
  destination?: string;
  date?: string;
  limit?: number;
} = {}): Promise<Journey[]> {
  const params = new URLSearchParams();
  if (filters.destination) params.set('destination', filters.destination);
  if (filters.date) params.set('date', filters.date);
  params.set('limit', String(filters.limit ?? 20));
  const query = params.toString();
  const { data } = await apiRequest<{ journeys: Journey[] }>(`/journeys?${query}`);
  return data.journeys;
}

export async function getJourney(id: string): Promise<Journey> {
  const { data } = await apiRequest<{ journey: Journey }>(`/journeys/${id}`);
  return data.journey;
}

export async function listMyBookings(): Promise<Booking[]> {
  const { data } = await apiRequest<{ bookings: Booking[] }>('/bookings/me');
  return data.bookings;
}

export async function listDriverBookings(): Promise<Booking[]> {
  const { data } = await apiRequest<{ bookings: Booking[] }>('/driver/bookings');
  return data.bookings;
}

export async function requestSeats(input: {
  journeyId: string;
  seatsRequested: number;
  pickupNote?: string;
  paymentMethod?: 'MOMO' | 'CASH';
}): Promise<Booking> {
  const { data } = await apiRequest<{ booking: Booking }>('/bookings', {
    method: 'POST',
    body: {
      journeyId: input.journeyId,
      seatsRequested: input.seatsRequested,
      pickupNote: input.pickupNote,
      paymentMethod: input.paymentMethod ?? 'CASH',
    },
  });
  return data.booking;
}

export async function respondToBooking(id: string, action: 'ACCEPT' | 'REJECT'): Promise<Booking> {
  const { data } = await apiRequest<{ booking: Booking }>(`/bookings/${id}/respond`, {
    method: 'POST',
    body: { action },
  });
  return data.booking;
}

export async function getDriverWallet(): Promise<DriverWallet | null> {
  const { data } = await apiRequest<{ wallet: DriverWallet | null }>('/driver/wallet');
  return data.wallet;
}

export async function requestDriverWithdrawal(input: {
  grossAmountRwf: number;
  payoutDestination: string;
}): Promise<WithdrawalRequest> {
  const { data } = await apiRequest<{ withdrawal: WithdrawalRequest }>('/driver/wallet/withdraw', {
    method: 'POST',
    body: {
      grossAmountRwf: input.grossAmountRwf,
      payoutMethod: 'MOMO',
      payoutDestination: input.payoutDestination,
    },
  });
  return data.withdrawal;
}

export async function listOpenRideRequests(): Promise<RideRequest[]> {
  const { data } = await apiRequest<{ rideRequests: RideRequest[] }>('/ride-requests?limit=25');
  return data.rideRequests;
}
