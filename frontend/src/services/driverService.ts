import type {
  DriverProfileSummary,
  DriverWalletResponse,
  Journey,
  PaymentMethod,
  Vehicle,
  WithdrawalRequest,
} from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export interface DriverProfileResponse extends DriverProfileSummary {
  vehicles: Vehicle[];
  verifications: Array<{
    id: string;
    status: string;
    submittedNotes: string | null;
    reviewNotes: string | null;
    reviewedAt: string | null;
    createdAt: string;
  }>;
}

export const driverService = {
  async getProfile(): Promise<DriverProfileResponse | null> {
    const { data } = await apiRequest<{ driverProfile: DriverProfileResponse | null }>(
      '/driver/profile'
    );
    return data.driverProfile;
  },

  async saveProfile(payload: {
    licenseNumber: string;
    licenseExpiry: string;
    nationalIdLast4?: string;
    bio?: string | null;
    languagesSpoken: string[];
  }): Promise<DriverProfileResponse> {
    const { data } = await apiRequest<{ driverProfile: DriverProfileResponse }>('/driver/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.driverProfile;
  },

  async submitVerification(submittedNotes?: string): Promise<void> {
    await apiRequest('/driver/verification', {
      method: 'POST',
      body: JSON.stringify({ submittedNotes }),
    });
  },

  async listVehicles(): Promise<Vehicle[]> {
    const { data } = await apiRequest<{ vehicles: Vehicle[] }>('/driver/vehicles');
    return data.vehicles;
  },

  async addVehicle(payload: {
    make: string;
    model: string;
    year: number;
    color: string;
    plateNumber: string;
    seatCapacity: number;
    photoUrls: string[];
  }): Promise<Vehicle> {
    const { data } = await apiRequest<{ vehicle: Vehicle }>('/driver/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.vehicle;
  },

  async updateVehicle(
    id: string,
    payload: {
      make?: string;
      model?: string;
      year?: number;
      color?: string;
      plateNumber?: string;
      seatCapacity?: number;
      photoUrls?: string[];
      isActive?: boolean;
    }
  ): Promise<Vehicle> {
    const { data } = await apiRequest<{ vehicle: Vehicle }>(`/driver/vehicles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data.vehicle;
  },

  async toggleVehicleActive(id: string, isActive: boolean): Promise<Vehicle> {
    const { data } = await apiRequest<{ vehicle: Vehicle }>(`/driver/vehicles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
    return data.vehicle;
  },

  async listMyJourneys(): Promise<Array<Journey & { bookingCount?: number }>> {
    const { data } = await apiRequest<{ journeys: Array<Journey & { bookingCount?: number }> }>(
      '/driver/journeys'
    );
    return data.journeys;
  },

  async publishJourney(payload: {
    vehicleId: string;
    originLocationId?: string | null;
    destinationLocationId?: string | null;
    areaName?: string | null;
    originName?: string;
    originLat?: number;
    originLng?: number;
    destinationName?: string;
    destinationLat?: number;
    destinationLng?: number;
    pickupDescription?: string | null;
    pickupRadiusKm?: number;
    acceptsEnRoutePickups?: boolean;
    isFlexibleDeparture?: boolean;
    instantBook?: boolean;
    departureAt?: string | null;
    totalSeats: number;
    pricePerSeatRwf: number;
    description?: string | null;
    fulfillRequestId?: string | null;
  }): Promise<Journey> {
    const { data } = await apiRequest<{ journey: Journey }>('/journeys', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.journey;
  },

  async cancelJourney(id: string, reason?: string): Promise<Journey> {
    const { data } = await apiRequest<{ journey: Journey }>(`/journeys/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return data.journey;
  },

  async updateJourneyStatus(id: string, status: 'IN_PROGRESS' | 'COMPLETED'): Promise<Journey> {
    const { data } = await apiRequest<{ journey: Journey }>(`/journeys/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return data.journey;
  },

  async updateJourneyLocation(
    id: string,
    payload: { lat: number; lng: number; locationName?: string | null }
  ): Promise<Journey> {
    const { data } = await apiRequest<{ journey: Journey }>(`/journeys/${id}/location`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data.journey;
  },

  async getWallet(): Promise<DriverWalletResponse> {
    const { data } = await apiRequest<DriverWalletResponse>('/driver/wallet');
    return data;
  },

  async requestWithdrawal(payload: {
    grossAmountRwf: number;
    payoutMethod: PaymentMethod;
    payoutDestination: string;
  }): Promise<WithdrawalRequest> {
    const { data } = await apiRequest<{ withdrawal: WithdrawalRequest }>(
      '/driver/wallet/withdraw',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return data.withdrawal;
  },
};
