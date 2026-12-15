export type UserRole = 'PASSENGER' | 'DRIVER' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  phone: string | null;
  role: UserRole;
  status: string;
  preferredLocale: string;
  driverProfile?: { id: string; verificationStatus: string } | null;
  passengerProfile?: { id: string } | null;
}

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  seatCapacity: number;
  photoUrls?: string[];
}

export interface Journey {
  id: string;
  driverProfileId: string;
  areaName: string | null;
  originName: string;
  destinationName: string;
  pickupDescription: string | null;
  pickupRadiusKm: number;
  acceptsEnRoutePickups: boolean;
  isFlexibleDeparture: boolean;
  instantBook?: boolean;
  departureAt: string | null;
  totalSeats: number;
  availableSeats: number;
  pricePerSeatRwf: number;
  description: string | null;
  status: string;
  driverProfile: {
    id: string;
    userId: string;
    verificationStatus: string;
    bio: string | null;
    user: { id: string; fullName: string; phone: string | null };
  };
  vehicle: Vehicle;
}

export interface Booking {
  id: string;
  journeyId: string;
  seatsRequested: number;
  totalPriceRwf: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  createdAt: string;
  pickupNote: string | null;
  journey?: Journey;
  passenger?: { id: string; fullName: string; email: string; phone: string | null };
}

export interface WithdrawalRequest {
  id: string;
  grossAmountRwf: number;
  processingFeeRwf: number;
  ryderCommissionRwf: number;
  netPayoutRwf: number;
  payoutMethod: string;
  payoutDestination: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
  referenceCode: string | null;
  createdAt: string;
}

export interface DriverWallet {
  id: string;
  pendingBalanceRwf: number;
  availableBalanceRwf: number;
  totalEarnedRwf: number;
  totalWithdrawnRwf: number;
  withdrawals: WithdrawalRequest[];
}

export interface RideRequest {
  id: string;
  originName: string;
  destinationName: string;
  travelDate: string;
  preferredTimeWindow: string | null;
  seatsNeeded: number;
  maxPricePerSeatRwf: number | null;
  notes: string | null;
  status: string;
  passenger: { id: string; fullName: string };
}
