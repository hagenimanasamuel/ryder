import type { AppLocale } from '../i18n/index.ts';

export type UserRole = 'PASSENGER' | 'DRIVER' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
export type DriverVerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
export type JourneyStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
export type ReportStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';

export interface PassengerProfile {
  id: string;
  universityOrOrg: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  notes: string | null;
}

export interface DriverProfileSummary {
  id: string;
  nationalIdLast4: string | null;
  licenseNumber: string;
  licenseExpiry: string;
  bio: string | null;
  languagesSpoken: string[];
  verificationStatus: DriverVerificationStatus;
  verifiedAt: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  phoneVerified: boolean;
  preferredLocale: AppLocale;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
  passengerProfile: PassengerProfile | null;
  driverProfile: DriverProfileSummary | null;
}

export interface ReferenceLocation {
  id: string;
  name: string;
  slug: string;
  district: string;
  category: 'CAMPUS' | 'CITY' | 'TOWN' | 'PICKUP_POINT';
  latitude: number;
  longitude: number;
  isDefaultReference: boolean;
}

export interface Vehicle {
  id: string;
  driverProfileId: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  seatCapacity: number;
  isActive: boolean;
}

export interface Journey {
  id: string;
  driverProfileId: string;
  vehicleId: string;
  originLocationId: string | null;
  destinationLocationId: string | null;
  originName: string;
  originLat: number;
  originLng: number;
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  pickupDescription: string;
  departureAt: string;
  totalSeats: number;
  availableSeats: number;
  pricePerSeatRwf: number;
  description: string | null;
  status: JourneyStatus;
  cancelledReason: string | null;
  driverProfile: {
    id: string;
    userId: string;
    verificationStatus: DriverVerificationStatus;
    languagesSpoken: string[];
    bio: string | null;
    user: {
      id: string;
      fullName: string;
      phone: string | null;
    };
  };
  vehicle: {
    id: string;
    make: string;
    model: string;
    year: number;
    color: string;
    plateNumber: string;
    seatCapacity: number;
  };
}

export interface Booking {
  id: string;
  journeyId: string;
  passengerId: string;
  seatsRequested: number;
  totalPriceRwf: number;
  pickupNote: string | null;
  paymentArrangementNote: string;
  status: BookingStatus;
  respondedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  createdAt: string;
  journey?: Journey;
  passenger?: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
}

export interface UserReport {
  id: string;
  reporterId: string;
  reportedUserId: string | null;
  journeyId: string | null;
  bookingId: string | null;
  reason: string;
  details: string;
  status: ReportStatus;
  adminNotes: string | null;
  createdAt: string;
  reporter?: { id: string; fullName: string; email: string };
  reportedUser?: { id: string; fullName: string; email: string } | null;
}
