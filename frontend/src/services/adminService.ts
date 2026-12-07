import type {
  AccountStatus,
  Booking,
  DriverVerificationStatus,
  Journey,
  ReportStatus,
  UserReport,
  UserRole,
  Vehicle,
} from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export interface AdminOverview {
  usersCount: number;
  pendingVerificationsCount: number;
  scheduledJourneysCount: number;
  bookingsCount: number;
  openReportsCount: number;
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
