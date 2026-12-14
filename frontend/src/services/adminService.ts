import type {
  AccountStatus,
  Booking,
  DriverVerificationStatus,
  Journey,
  ReportStatus,
  UserReport,
  UserRole,
  Vehicle,
  WithdrawalRequest,
} from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export interface AdminOverview {
  usersCount: number;
  pendingVerificationsCount: number;
  scheduledJourneysCount: number;
  bookingsCount: number;
  openReportsCount: number;
  openDisputesCount: number;
}

export interface AdminFinancialsResponse {
  rates: {
    processingFeeBps: number;
    ryderCommissionBps: number;
    totalWithdrawalDeductionBps: number;
  };
  summary: {
    grossEnteredRwf: number;
    enteredBookingsCount: number;
    escrowHeldRwf: number;
    escrowHeldCount: number;
    releasedGrossRwf: number;
    releasedCount: number;
    driverPendingTotalRwf: number;
    driverAvailableTotalRwf: number;
    projectedProcessingFeeRwf: number;
    projectedRyderInterestRwf: number;
    projectedTotalDeductionRwf: number;
    projectedDriverNetRwf: number;
    realizedProcessingFeeRwf: number;
    realizedRyderCommissionRwf: number;
    realizedNetPayoutRwf: number;
    pendingWithdrawalGrossRwf: number;
    pendingWithdrawalsCount: number;
    openDisputesCount: number;
  };
  withdrawals: WithdrawalRequest[];
  disputes: Booking[];
}

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  status: AccountStatus;
  preferredLocale: string;
  createdAt: string;
  driverProfile: {
    id: string;
    verificationStatus: DriverVerificationStatus;
    licenseNumber: string;
  } | null;
}

export interface AdminDriverProfileRow {
  id: string;
  licenseNumber: string;
  licenseExpiry: string;
  nationalIdLast4: string | null;
  bio: string | null;
  languagesSpoken: string[];
  verificationStatus: DriverVerificationStatus;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    status: AccountStatus;
  };
  vehicles: Vehicle[];
  verifications: Array<{
    id: string;
    status: string;
    submittedNotes: string | null;
    reviewNotes: string | null;
    createdAt: string;
  }>;
}

export const adminService = {
  async getOverview(): Promise<AdminOverview> {
    const { data } = await apiRequest<{ overview: AdminOverview }>('/admin/overview');
    return data.overview;
  },

  async getFinancials(): Promise<AdminFinancialsResponse> {
    return (await apiRequest<AdminFinancialsResponse>('/admin/financials')).data;
  },

  async processWithdrawal(
    id: string,
    payload: {
      status: 'APPROVED' | 'PAID' | 'REJECTED';
      referenceCode?: string;
      notes?: string;
      disburseViaKeyypress?: boolean;
    }
  ): Promise<WithdrawalRequest> {
    const { data } = await apiRequest<{ withdrawal: WithdrawalRequest }>(
      `/admin/withdrawals/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return data.withdrawal;
  },

  async resolveDispute(
    bookingId: string,
    payload: {
      resolution: 'RELEASE_TO_DRIVER' | 'REFUND_PASSENGER';
      notes?: string;
    }
  ): Promise<Booking> {
    const { data } = await apiRequest<{ booking: Booking }>(
      `/admin/disputes/${bookingId}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return data.booking;
  },

  async listUsers(): Promise<AdminUserRow[]> {
    const { data } = await apiRequest<{ users: AdminUserRow[] }>('/admin/users');
    return data.users;
  },

  async updateUserStatus(id: string, status: AccountStatus): Promise<void> {
    await apiRequest(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async listVerifications(): Promise<AdminDriverProfileRow[]> {
    const { data } = await apiRequest<{ driverProfiles: AdminDriverProfileRow[] }>(
      '/admin/verifications'
    );
    return data.driverProfiles;
  },

  async reviewVerification(
    driverProfileId: string,
    decision: 'APPROVE' | 'REJECT',
    reviewNotes?: string
  ): Promise<void> {
    await apiRequest(`/admin/verifications/${driverProfileId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, reviewNotes }),
    });
  },

  async listVehicles(): Promise<
    Array<
      Vehicle & {
        driverProfile: {
          id: string;
          verificationStatus: DriverVerificationStatus;
          user: { id: string; fullName: string; email: string };
        };
      }
    >
  > {
    const { data } = await apiRequest<{
      vehicles: Array<
        Vehicle & {
          driverProfile: {
            id: string;
            verificationStatus: DriverVerificationStatus;
            user: { id: string; fullName: string; email: string };
          };
        }
      >;
    }>('/admin/vehicles');
    return data.vehicles;
  },

  async listJourneys(): Promise<Journey[]> {
    const { data } = await apiRequest<{ journeys: Journey[] }>('/admin/journeys');
    return data.journeys;
  },

  async cancelJourney(id: string, reason?: string): Promise<void> {
    await apiRequest(`/admin/journeys/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  async listBookings(): Promise<Booking[]> {
    const { data } = await apiRequest<{ bookings: Booking[] }>('/admin/bookings');
    return data.bookings;
  },

  async listReports(): Promise<UserReport[]> {
    const { data } = await apiRequest<{ reports: UserReport[] }>('/admin/reports');
    return data.reports;
  },

  async resolveReport(id: string, status: ReportStatus, adminNotes?: string): Promise<void> {
    await apiRequest(`/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes }),
    });
  },
};
