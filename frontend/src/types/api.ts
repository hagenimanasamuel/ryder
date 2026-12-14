import type { AppLocale } from '../i18n/index.ts';

export type UserRole = 'PASSENGER' | 'DRIVER' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
export type DriverVerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
export type JourneyStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'AWAITING_START_CONFIRMATION'
  | 'IN_PROGRESS'
  | 'ARRIVED_AT_DESTINATION'
  | 'AWAITING_COMPLETION_CONFIRMATION'
  | 'COMPLETED'
  | 'DISPUTED'
  | 'CANCELLED'
  | 'REFUNDED';
export type PaymentMethod = 'CARD' | 'MOMO' | 'PAY_ON_MEET';
export type PaymentStatus =
  | 'DEMO_UNAVAILABLE'
  | 'PENDING'
  | 'HELD'
  | 'PAID'
  | 'RELEASED'
  | 'REFUNDED';
export type ReportStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';
export type WithdrawalStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
export type WalletTransactionType =
  | 'TRIP_PENDING_HOLD'
  | 'TRIP_EARNING_RELEASED'
  | 'WITHDRAWAL_REQUEST'
  | 'WITHDRAWAL_PROCESSING_FEE'
  | 'WITHDRAWAL_COMMISSION'
  | 'REFUND_REVERSAL';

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
  avatarUrl?: string | null;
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
  photoUrls: string[];
  isActive: boolean;
}

export interface DriverReview {
  id: string;
  bookingId: string;
  driverProfileId: string;
  passengerId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  passenger: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
}

export interface DriverReviewSummary {
  reviews: DriverReview[];
  averageRating: number | null;
  totalReviews: number;
}

export interface Journey {
  id: string;
  driverProfileId: string;
  vehicleId: string;
  originLocationId: string | null;
  destinationLocationId: string | null;
  areaName: string | null;
  originName: string;
  originLat: number;
  originLng: number;
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  pickupDescription: string | null;
  pickupRadiusKm: number;
  acceptsEnRoutePickups: boolean;
  currentLat: number | null;
  currentLng: number | null;
  currentLocationName: string | null;
  locationUpdatedAt: string | null;
  isFlexibleDeparture: boolean;
  instantBook?: boolean;
  departureAt: string | null;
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
    photoUrls?: string[];
  };
}

export interface Booking {
  id: string;
  journeyId: string;
  passengerId: string;
  seatsRequested: number;
  totalPriceRwf: number;
  preferredDepartureTime?: string | null;
  pickupNote: string | null;
  passengerPickupLat: number | null;
  passengerPickupLng: number | null;
  passengerDropoffLat: number | null;
  passengerDropoffLng: number | null;
  passengerDropoffName: string | null;
  withinPickupRadius: boolean | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentArrangementNote: string | null;
  receiptNumber: string | null;
  paidAt: string | null;
  status: BookingStatus;
  respondedAt: string | null;
  startRequestedAt: string | null;
  startedAt: string | null;
  arrivedAt: string | null;
  driverCompletedAt: string | null;
  autoCompleteAt: string | null;
  completedAt: string | null;
  completedBy: string | null;
  disputedAt: string | null;
  disputeReason: string | null;
  lastPassengerLat: number | null;
  lastPassengerLng: number | null;
  lastPassengerAccuracyM: number | null;
  lastPassengerLocationAt: string | null;
  distanceToDestinationM: number | null;
  arrivalVerifiedByGps: boolean;
  manualFallbackUsed: boolean;
  paymentReleasedAt: string | null;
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

export interface WalletTransaction {
  id: string;
  walletId: string;
  bookingId: string | null;
  withdrawalId: string | null;
  type: WalletTransactionType;
  amountRwf: number;
  description: string;
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  walletId: string;
  grossAmountRwf: number;
  processingFeeRwf: number;
  ryderCommissionRwf: number;
  netPayoutRwf: number;
  payoutMethod: PaymentMethod;
  payoutDestination: string;
  status: WithdrawalStatus;
  referenceCode: string | null;
  notes: string | null;
  processedAt: string | null;
  createdAt: string;
  wallet?: {
    driverProfile: {
      id: string;
      user: {
        id: string;
        fullName: string;
        email: string;
        phone: string | null;
      };
    };
  };
}

export interface DriverWalletResponse {
  wallet: {
    id: string;
    driverProfileId: string;
    pendingBalanceRwf: number;
    availableBalanceRwf: number;
    totalEarnedRwf: number;
    totalWithdrawnRwf: number;
    transactions: WalletTransaction[];
    withdrawals: WithdrawalRequest[];
  } | null;
  rates: {
    processingFeeBps: number;
    ryderCommissionBps: number;
    totalWithdrawalDeductionBps: number;
  };
}

export type RideRequestStatus = 'OPEN' | 'MATCHED' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';

export interface RideRequest {
  id: string;
  passengerId: string;
  originLocationId: string | null;
  destinationLocationId: string | null;
  originName: string;
  originLat: number;
  originLng: number;
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  travelDate: string;
  preferredTimeWindow: string | null;
  seatsNeeded: number;
  maxPricePerSeatRwf: number | null;
  notes: string | null;
  status: RideRequestStatus;
  matchedJourneyId: string | null;
  matchedAt: string | null;
  createdAt: string;
  passenger: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
  };
  matchedJourney?: {
    id: string;
    originName: string;
    destinationName: string;
    areaName: string | null;
    departureAt: string | null;
    isFlexibleDeparture: boolean;
    instantBook: boolean;
    availableSeats: number;
    totalSeats: number;
    pricePerSeatRwf: number;
    status: JourneyStatus;
    driverProfile: {
      id: string;
      verificationStatus: DriverVerificationStatus;
      user: {
        id: string;
        fullName: string;
      };
    };
  } | null;
}

export interface ChatMessage {
  id: string;
  journeyId: string;
  bookingId: string | null;
  senderId: string;
  recipientId: string;
  body: string;
  sourceLocale: AppLocale;
  readAt: string | null;
  createdAt: string;
  sender: {
    id: string;
    fullName: string;
    preferredLocale: AppLocale;
    role: UserRole;
  };
  recipient: {
    id: string;
    fullName: string;
    preferredLocale: AppLocale;
    role: UserRole;
  };
  journey: {
    id: string;
    originName: string;
    destinationName: string;
    areaName: string | null;
  };
}

export interface MessageThreadSummary {
  journeyId: string;
  journey: {
    id: string;
    originName: string;
    destinationName: string;
    areaName: string | null;
  };
  peerUser: {
    id: string;
    fullName: string;
    preferredLocale: AppLocale;
    role: UserRole;
  };
  lastMessage: ChatMessage;
  unreadCount: number;
}

export interface MessageTranslation {
  messageId: string;
  originalText: string;
  sourceLocale: AppLocale;
  targetLocale: AppLocale;
  translatedText: string;
  provider: 'external' | 'built-in';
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
