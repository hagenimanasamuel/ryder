import type { PaymentMethod, Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/appError.js';
import {
  calculateSegmentPricePerSeatRwf,
  generateReceiptNumber,
  haversineKm,
  haversineMeters,
} from '../../utils/finance.js';
import { journeyInclude, serializeJourney } from '../journeys/journeys.repository.js';
import { walletRepository } from '../wallet/wallet.repository.js';
import { isKeyypressPayConfigured } from '../payments/keyypress-pay.service.js';

const MAX_ACCEPTED_GPS_ACCURACY_M = 150;

const bookingInclude = {
  journey: {
    include: journeyInclude,
  },
  passenger: {
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
    },
  },
} as const;

function toNum(v: unknown): number | null {
  return v !== null && v !== undefined ? Number(v) : null;
}

type BookingWithRelations = Prisma.BookingGetPayload<{
  include: typeof bookingInclude;
}>;

export function serializeBooking(row: BookingWithRelations) {
  return {
    ...row,
    passengerPickupLat: toNum(row.passengerPickupLat),
    passengerPickupLng: toNum(row.passengerPickupLng),
    passengerDropoffLat: toNum(row.passengerDropoffLat),
    passengerDropoffLng: toNum(row.passengerDropoffLng),
    lastPassengerLat: toNum(row.lastPassengerLat),
    lastPassengerLng: toNum(row.lastPassengerLng),
    journey: serializeJourney(row.journey),
  };
}

async function releaseEnRouteSeatsIfOngoingTx(
  tx: Prisma.TransactionClient,
  input: {
    journeyId: string;
    journeyStatus: string;
    acceptsEnRoutePickups: boolean;
    totalSeats: number;
    availableSeats: number;
    seatsRequested: number;
  }
) {
  if (input.journeyStatus === 'IN_PROGRESS' && input.acceptsEnRoutePickups) {
    const nextAvailable = Math.min(input.totalSeats, input.availableSeats + input.seatsRequested);
    await tx.journey.update({
      where: { id: input.journeyId },
      data: { availableSeats: nextAvailable },
    });
  }
}

export const bookingRepository = {
  async listByPassenger(passengerId: string) {
    const rows = await prisma.booking.findMany({
      where: { passengerId },
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(serializeBooking);
  },

  async listByDriverUser(userId: string) {
    const rows = await prisma.booking.findMany({
      where: {
        // Bookings still waiting for the passenger's PIN are not requests yet.
        status: { not: 'PENDING_PAYMENT' },
        journey: {
          driverProfile: { userId },
        },
      },
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(serializeBooking);
  },

  /** Bookings whose MoMo prompt was never approved within the window. */
  async listStalePendingPayments(olderThan: Date) {
    return prisma.booking.findMany({
      where: { status: 'PENDING_PAYMENT', createdAt: { lt: olderThan } },
      select: { id: true, passengerId: true },
      take: 50,
    });
  },

  async findById(id: string) {
    const row = await prisma.booking.findUnique({
      where: { id },
      include: bookingInclude,
    });
    return row ? serializeBooking(row) : null;
  },

  async createRequest(input: {
    journeyId: string;
    passengerId: string;
    seatsRequested: number;
    preferredDepartureTime?: string | null;
    pickupNote?: string | null;
    passengerPickupLat?: number | null;
    passengerPickupLng?: number | null;
    passengerDropoffLat?: number | null;
    passengerDropoffLng?: number | null;
    passengerDropoffName?: string | null;
    paymentMethod: PaymentMethod;
  }) {
    return prisma.$transaction(async (tx) => {
      const lockedJourneys = await tx.$queryRaw<
        Array<{
          id: string;
          status: string;
          available_seats: number;
          price_per_seat_rwf: number;
          departure_at: Date | null;
          origin_lat: number;
          origin_lng: number;
          destination_lat: number;
          destination_lng: number;
          pickup_radius_km: number;
          accepts_en_route_pickups: boolean;
          instant_book: boolean;
          driver_profile_id: string;
          driver_user_id: string;
        }>
      >`
        SELECT
          j.id,
          j.status::text,
          j.available_seats,
          j.price_per_seat_rwf,
          j.departure_at,
          j.origin_lat::float8,
          j.origin_lng::float8,
          j.destination_lat::float8,
          j.destination_lng::float8,
          j.pickup_radius_km,
          j.accepts_en_route_pickups,
          j.instant_book,
          j.driver_profile_id,
          dp.user_id AS driver_user_id
        FROM journeys j
        JOIN driver_profiles dp ON dp.id = j.driver_profile_id
        WHERE j.id = ${input.journeyId}::uuid
        FOR UPDATE OF j
      `;

      const journey = lockedJourneys[0];
      if (!journey) {
        throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
      }

      if (journey.driver_user_id === input.passengerId) {
        throw new AppError(400, 'CANNOT_BOOK_OWN_JOURNEY', 'You cannot book your own journey');
      }

      const canJoinEnRoute = journey.status === 'IN_PROGRESS' && journey.accepts_en_route_pickups;
      if (journey.status !== 'SCHEDULED' && !canJoinEnRoute) {
        throw new AppError(400, 'JOURNEY_NOT_AVAILABLE', 'This trip is no longer accepting requests');
      }

      if (journey.status === 'SCHEDULED' && journey.departure_at && new Date(journey.departure_at) <= new Date()) {
        throw new AppError(400, 'JOURNEY_DEPARTED', 'This trip has already departed');
      }

      if (input.seatsRequested > journey.available_seats) {
        throw new AppError(
          409,
          'INSUFFICIENT_SEATS',
          `Only ${journey.available_seats} seat(s) are currently available`
        );
      }

      const existingActive = await tx.booking.findFirst({
        where: {
          journeyId: input.journeyId,
          passengerId: input.passengerId,
          status: {
            in: [
              'PENDING_PAYMENT',
              'PENDING',
              'CONFIRMED',
              'AWAITING_START_CONFIRMATION',
              'IN_PROGRESS',
              'ARRIVED_AT_DESTINATION',
              'AWAITING_COMPLETION_CONFIRMATION',
            ],
          },
        },
      });
      if (existingActive) {
        throw new AppError(
          409,
          'DUPLICATE_BOOKING',
          'You already have an active booking request for this trip'
        );
      }

      let withinPickupRadius: boolean | null = null;
      if (
        input.passengerPickupLat !== null &&
        input.passengerPickupLat !== undefined &&
        input.passengerPickupLng !== null &&
        input.passengerPickupLng !== undefined
      ) {
        const dist = haversineKm(
          journey.origin_lat,
          journey.origin_lng,
          input.passengerPickupLat,
          input.passengerPickupLng
        );
        withinPickupRadius = dist <= journey.pickup_radius_km;
      }

      const unitPriceRwf = calculateSegmentPricePerSeatRwf({
        basePricePerSeatRwf: journey.price_per_seat_rwf,
        originLat: journey.origin_lat,
        originLng: journey.origin_lng,
        destinationLat: journey.destination_lat,
        destinationLng: journey.destination_lng,
        pickupLat: input.passengerPickupLat,
        pickupLng: input.passengerPickupLng,
        dropoffLat: input.passengerDropoffLat,
        dropoffLng: input.passengerDropoffLng,
      });

      // Live mobile money is only "held" after KEYYPRESS confirms it. Without
      // live keys (dev, test) the old prepaid behaviour is kept.
      const isPrepaidOnline =
        input.paymentMethod === 'CARD' ||
        (input.paymentMethod === 'MOMO' && !isKeyypressPayConfigured());
      // A real MoMo prompt is going out: the booking must wait, unconfirmed and
      // invisible to the driver, until the payer approves it with their PIN.
      const awaitingOnlinePayment = input.paymentMethod === 'MOMO' && isKeyypressPayConfigured();
      const now = new Date();
      const shouldAutoConfirm =
        !awaitingOnlinePayment &&
        Boolean(journey.instant_book) &&
        (input.paymentMethod === 'PAY_ON_MEET' || isPrepaidOnline);

      const created = await tx.booking.create({
        data: {
          journeyId: input.journeyId,
          passengerId: input.passengerId,
          seatsRequested: input.seatsRequested,
          totalPriceRwf: input.seatsRequested * unitPriceRwf,
          preferredDepartureTime: input.preferredDepartureTime ?? null,
          pickupNote: input.pickupNote ?? null,
          passengerPickupLat: input.passengerPickupLat ?? null,
          passengerPickupLng: input.passengerPickupLng ?? null,
          passengerDropoffLat: input.passengerDropoffLat ?? null,
          passengerDropoffLng: input.passengerDropoffLng ?? null,
          passengerDropoffName: input.passengerDropoffName ?? null,
          withinPickupRadius,
          paymentMethod: input.paymentMethod,
          paymentStatus: isPrepaidOnline ? 'HELD' : 'PENDING',
          paidAt: isPrepaidOnline ? now : null,
          receiptNumber: isPrepaidOnline ? generateReceiptNumber() : null,
          paymentArrangementNote: null,
          status: awaitingOnlinePayment
            ? 'PENDING_PAYMENT'
            : shouldAutoConfirm
              ? 'CONFIRMED'
              : 'PENDING',
          respondedAt: shouldAutoConfirm ? now : null,
        },
        include: bookingInclude,
      });

      if (shouldAutoConfirm) {
        await tx.journey.update({
          where: { id: input.journeyId },
          data: { availableSeats: { decrement: input.seatsRequested } },
        });

        if (isPrepaidOnline) {
          await walletRepository.recordPendingHoldTx(tx, {
            driverProfileId: journey.driver_profile_id,
            bookingId: created.id,
            amountRwf: created.totalPriceRwf,
          });
        }
      }

      return serializeBooking(created);
    });
  },

  async respondToRequest(input: {
    bookingId: string;
    driverUserId: string;
    action: 'ACCEPT' | 'REJECT';
  }) {
    return prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<
        Array<{
          booking_id: string;
          booking_status: string;
          payment_status: string;
          total_price_rwf: number;
          seats_requested: number;
          journey_id: string;
          journey_status: string;
          available_seats: number;
          accepts_en_route_pickups: boolean;
          driver_profile_id: string;
          driver_user_id: string;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.status::text AS booking_status,
          b.payment_status::text AS payment_status,
          b.total_price_rwf,
          b.seats_requested,
          j.id AS journey_id,
          j.status::text AS journey_status,
          j.available_seats,
          j.accepts_en_route_pickups,
          dp.id AS driver_profile_id,
          dp.user_id AS driver_user_id
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        JOIN driver_profiles dp ON dp.id = j.driver_profile_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b, j
      `;

      const row = lockedRows[0];
      if (!row || row.driver_user_id !== input.driverUserId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking request not found');
      }

      if (row.booking_status !== 'PENDING') {
        throw new AppError(400, 'BOOKING_ALREADY_PROCESSED', 'This booking request has already been handled');
      }

      if (input.action === 'ACCEPT') {
        const canAcceptEnRoute = row.journey_status === 'IN_PROGRESS' && row.accepts_en_route_pickups;
        if (row.journey_status !== 'SCHEDULED' && !canAcceptEnRoute) {
          throw new AppError(400, 'JOURNEY_NOT_SCHEDULED', 'Cannot accept bookings for this trip status');
        }

        if (row.available_seats < row.seats_requested) {
          throw new AppError(
            409,
            'INSUFFICIENT_SEATS',
            `Cannot accept ${row.seats_requested} seat(s); only ${row.available_seats} seat(s) remain`
          );
        }

        await tx.journey.update({
          where: { id: row.journey_id },
          data: {
            availableSeats: { decrement: row.seats_requested },
          },
        });

        if (row.payment_status === 'HELD') {
          await walletRepository.recordPendingHoldTx(tx, {
            driverProfileId: row.driver_profile_id,
            bookingId: row.booking_id,
            amountRwf: row.total_price_rwf,
          });
        }
      }

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: input.action === 'ACCEPT' ? 'CONFIRMED' : 'REJECTED',
          paymentStatus: input.action === 'REJECT' && row.payment_status === 'HELD' ? 'REFUNDED' : undefined,
          respondedAt: new Date(),
        },
        include: bookingInclude,
      });

      return serializeBooking(updated);
    });
  },

  async cancelBooking(input: {
    bookingId: string;
    passengerId: string;
    reason?: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<
        Array<{
          booking_id: string;
          passenger_id: string;
          booking_status: string;
          payment_status: string;
          total_price_rwf: number;
          seats_requested: number;
          journey_id: string;
          journey_status: string;
          total_seats: number;
          available_seats: number;
          driver_profile_id: string;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.passenger_id,
          b.status::text AS booking_status,
          b.payment_status::text AS payment_status,
          b.total_price_rwf,
          b.seats_requested,
          j.id AS journey_id,
          j.status::text AS journey_status,
          j.total_seats,
          j.available_seats,
          j.driver_profile_id
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b, j
      `;

      const row = lockedRows[0];
      if (!row || row.passenger_id !== input.passengerId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (
        row.booking_status !== 'PENDING' &&
        row.booking_status !== 'PENDING_PAYMENT' &&
        row.booking_status !== 'CONFIRMED' &&
        row.booking_status !== 'AWAITING_START_CONFIRMATION'
      ) {
        throw new AppError(400, 'CANNOT_CANCEL_BOOKING', 'This booking cannot be cancelled once started');
      }

      if (row.journey_status === 'COMPLETED' || row.journey_status === 'CANCELLED') {
        throw new AppError(
          400,
          'JOURNEY_CLOSED',
          'Bookings cannot be cancelled after a trip is completed or cancelled'
        );
      }

      const wasConfirmed =
        row.booking_status === 'CONFIRMED' || row.booking_status === 'AWAITING_START_CONFIRMATION';

      if (wasConfirmed) {
        const nextAvailable = Math.min(row.total_seats, row.available_seats + row.seats_requested);
        await tx.journey.update({
          where: { id: row.journey_id },
          data: { availableSeats: nextAvailable },
        });

        if (row.payment_status === 'HELD') {
          await walletRepository.reverseHoldForRefundTx(tx, {
            driverProfileId: row.driver_profile_id,
            bookingId: row.booking_id,
            amountRwf: row.total_price_rwf,
          });
        }
      }

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: 'CANCELLED',
          paymentStatus: row.payment_status === 'HELD' ? 'REFUNDED' : undefined,
          cancelledAt: new Date(),
          cancellationReason: input.reason ?? null,
        },
        include: bookingInclude,
      });

      return serializeBooking(updated);
    });
  },

  async requestStart(input: { bookingId: string; driverUserId: string }) {
    return prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          booking_id: string;
          booking_status: string;
          journey_id: string;
          journey_status: string;
          driver_user_id: string;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.status::text AS booking_status,
          j.id AS journey_id,
          j.status::text AS journey_status,
          dp.user_id AS driver_user_id
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        JOIN driver_profiles dp ON dp.id = j.driver_profile_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b, j
      `;

      const row = locked[0];
      if (!row || row.driver_user_id !== input.driverUserId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (row.booking_status === 'AWAITING_START_CONFIRMATION') {
        const existing = await tx.booking.findUniqueOrThrow({
          where: { id: row.booking_id },
          include: bookingInclude,
        });
        return serializeBooking(existing);
      }

      if (row.booking_status !== 'CONFIRMED') {
        throw new AppError(
          400,
          'INVALID_RIDE_TRANSITION',
          'Only confirmed bookings can be started'
        );
      }

      if (row.journey_status === 'CANCELLED' || row.journey_status === 'COMPLETED') {
        throw new AppError(400, 'JOURNEY_CLOSED', 'Cannot start a completed or cancelled journey');
      }

      if (row.journey_status === 'SCHEDULED') {
        await tx.journey.update({
          where: { id: row.journey_id },
          data: { status: 'IN_PROGRESS' },
        });
      }

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: 'AWAITING_START_CONFIRMATION',
          startRequestedAt: new Date(),
        },
        include: bookingInclude,
      });

      return serializeBooking(updated);
    });
  },

  async confirmStart(input: { bookingId: string; passengerId: string }) {
    return prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          booking_id: string;
          passenger_id: string;
          booking_status: string;
          journey_id: string;
          journey_status: string;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.passenger_id,
          b.status::text AS booking_status,
          j.id AS journey_id,
          j.status::text AS journey_status
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b, j
      `;

      const row = locked[0];
      if (!row || row.passenger_id !== input.passengerId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (row.booking_status === 'IN_PROGRESS') {
        const existing = await tx.booking.findUniqueOrThrow({
          where: { id: row.booking_id },
          include: bookingInclude,
        });
        return serializeBooking(existing);
      }

      if (row.booking_status !== 'AWAITING_START_CONFIRMATION') {
        throw new AppError(
          400,
          'START_NOT_REQUESTED',
          'The driver must initiate Start Ride before you can confirm boarding'
        );
      }

      if (row.journey_status === 'SCHEDULED') {
        await tx.journey.update({
          where: { id: row.journey_id },
          data: { status: 'IN_PROGRESS' },
        });
      }

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: 'IN_PROGRESS',
          startedAt: new Date(),
        },
        include: bookingInclude,
      });

      return serializeBooking(updated);
    });
  },

  async updatePassengerLocation(input: {
    bookingId: string;
    passengerId: string;
    lat: number;
    lng: number;
    accuracyM?: number | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          booking_id: string;
          passenger_id: string;
          booking_status: string;
          destination_lat: number;
          destination_lng: number;
          passenger_dropoff_lat: number | null;
          passenger_dropoff_lng: number | null;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.passenger_id,
          b.status::text AS booking_status,
          j.destination_lat::float8,
          j.destination_lng::float8,
          b.passenger_dropoff_lat::float8,
          b.passenger_dropoff_lng::float8
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b
      `;

      const row = locked[0];
      if (!row || row.passenger_id !== input.passengerId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (
        row.booking_status !== 'IN_PROGRESS' &&
        row.booking_status !== 'ARRIVED_AT_DESTINATION' &&
        row.booking_status !== 'AWAITING_COMPLETION_CONFIRMATION'
      ) {
        throw new AppError(
          400,
          'RIDE_NOT_STARTED',
          'Location tracking and arrival detection require an active started ride'
        );
      }

      const accuracyM = input.accuracyM ?? null;
      if (accuracyM !== null && accuracyM > MAX_ACCEPTED_GPS_ACCURACY_M) {
        const current = await tx.booking.findUniqueOrThrow({
          where: { id: row.booking_id },
          include: bookingInclude,
        });
        return {
          booking: serializeBooking(current),
          ignoredInaccurate: true,
          arrived: false,
        };
      }

      const targetLat = row.passenger_dropoff_lat ?? row.destination_lat;
      const targetLng = row.passenger_dropoff_lng ?? row.destination_lng;
      const distanceM = Math.round(haversineMeters(input.lat, input.lng, targetLat, targetLng));
      const withinGeofence = distanceM <= env.DESTINATION_GEOFENCE_METERS;
      const now = new Date();
      const transitionToArrived = withinGeofence && row.booking_status === 'IN_PROGRESS';

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          lastPassengerLat: input.lat,
          lastPassengerLng: input.lng,
          lastPassengerAccuracyM: accuracyM !== null ? Math.round(accuracyM) : null,
          lastPassengerLocationAt: now,
          distanceToDestinationM: distanceM,
          ...(transitionToArrived
            ? {
                status: 'ARRIVED_AT_DESTINATION',
                arrivedAt: now,
                arrivalVerifiedByGps: true,
              }
            : {}),
        },
        include: bookingInclude,
      });

      return {
        booking: serializeBooking(updated),
        ignoredInaccurate: false,
        arrived: transitionToArrived,
      };
    });
  },

  async passengerComplete(input: { bookingId: string; passengerId: string }) {
    return prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          booking_id: string;
          passenger_id: string;
          booking_status: string;
          payment_status: string;
          total_price_rwf: number;
          seats_requested: number;
          journey_id: string;
          journey_status: string;
          accepts_en_route_pickups: boolean;
          total_seats: number;
          available_seats: number;
          driver_profile_id: string;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.passenger_id,
          b.status::text AS booking_status,
          b.payment_status::text AS payment_status,
          b.total_price_rwf,
          b.seats_requested,
          j.id AS journey_id,
          j.status::text AS journey_status,
          j.accepts_en_route_pickups,
          j.total_seats,
          j.available_seats,
          j.driver_profile_id
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b, j
      `;

      const row = locked[0];
      if (!row || row.passenger_id !== input.passengerId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (row.booking_status === 'COMPLETED') {
        const existing = await tx.booking.findUniqueOrThrow({
          where: { id: row.booking_id },
          include: bookingInclude,
        });
        return { booking: serializeBooking(existing), alreadyCompleted: true, released: false };
      }

      if (
        row.booking_status !== 'IN_PROGRESS' &&
        row.booking_status !== 'ARRIVED_AT_DESTINATION' &&
        row.booking_status !== 'AWAITING_COMPLETION_CONFIRMATION'
      ) {
        throw new AppError(
          400,
          'INVALID_RIDE_TRANSITION',
          'Ride must be in progress or arrived before completion'
        );
      }

      const now = new Date();
      let released = false;
      if (row.payment_status === 'HELD') {
        released = await walletRepository.releaseBookingToAvailableTx(tx, {
          driverProfileId: row.driver_profile_id,
          bookingId: row.booking_id,
          amountRwf: row.total_price_rwf,
        });
      }

      await releaseEnRouteSeatsIfOngoingTx(tx, {
        journeyId: row.journey_id,
        journeyStatus: row.journey_status,
        acceptsEnRoutePickups: row.accepts_en_route_pickups,
        totalSeats: row.total_seats,
        availableSeats: row.available_seats,
        seatsRequested: row.seats_requested,
      });

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: 'COMPLETED',
          completedAt: now,
          completedBy: 'PASSENGER',
          autoCompleteAt: null,
          paymentStatus: row.payment_status === 'HELD' ? 'RELEASED' : undefined,
          paymentReleasedAt: row.payment_status === 'HELD' ? now : undefined,
        },
        include: bookingInclude,
      });

      return { booking: serializeBooking(updated), alreadyCompleted: false, released };
    });
  },

  async driverComplete(input: {
    bookingId: string;
    driverUserId: string;
    manualFallback?: boolean;
    lat?: number | null;
    lng?: number | null;
    accuracyM?: number | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          booking_id: string;
          booking_status: string;
          arrival_verified_by_gps: boolean;
          driver_user_id: string;
          destination_lat: number;
          destination_lng: number;
          passenger_dropoff_lat: number | null;
          passenger_dropoff_lng: number | null;
          journey_current_lat: number | null;
          journey_current_lng: number | null;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.status::text AS booking_status,
          b.arrival_verified_by_gps,
          dp.user_id AS driver_user_id,
          j.destination_lat::float8,
          j.destination_lng::float8,
          b.passenger_dropoff_lat::float8,
          b.passenger_dropoff_lng::float8,
          j.current_lat::float8 AS journey_current_lat,
          j.current_lng::float8 AS journey_current_lng
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        JOIN driver_profiles dp ON dp.id = j.driver_profile_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b
      `;

      const row = locked[0];
      if (!row || row.driver_user_id !== input.driverUserId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (
        row.booking_status === 'AWAITING_COMPLETION_CONFIRMATION' ||
        row.booking_status === 'COMPLETED'
      ) {
        const existing = await tx.booking.findUniqueOrThrow({
          where: { id: row.booking_id },
          include: bookingInclude,
        });
        return serializeBooking(existing);
      }

      if (
        row.booking_status !== 'IN_PROGRESS' &&
        row.booking_status !== 'ARRIVED_AT_DESTINATION'
      ) {
        throw new AppError(
          400,
          'RIDE_NOT_STARTED',
          'Ride must have started before initiating completion'
        );
      }

      const targetLat = row.passenger_dropoff_lat ?? row.destination_lat;
      const targetLng = row.passenger_dropoff_lng ?? row.destination_lng;
      let arrivalVerifiedByGps =
        row.arrival_verified_by_gps || row.booking_status === 'ARRIVED_AT_DESTINATION';

      const driverLat = input.lat ?? row.journey_current_lat;
      const driverLng = input.lng ?? row.journey_current_lng;
      if (
        !arrivalVerifiedByGps &&
        driverLat !== null &&
        driverLng !== null &&
        (input.accuracyM === null || input.accuracyM === undefined || input.accuracyM <= MAX_ACCEPTED_GPS_ACCURACY_M)
      ) {
        const distM = haversineMeters(driverLat, driverLng, targetLat, targetLng);
        if (distM <= env.DESTINATION_GEOFENCE_METERS * 2) {
          arrivalVerifiedByGps = true;
        }
      }

      if (!arrivalVerifiedByGps && input.manualFallback === false) {
        throw new AppError(
          400,
          'ARRIVAL_NOT_GPS_VERIFIED',
          'Destination arrival could not be GPS verified and manual fallback was disabled'
        );
      }

      const now = new Date();
      const autoCompleteAt = new Date(now.getTime() + env.COMPLETION_GRACE_MINUTES * 60 * 1000);

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: 'AWAITING_COMPLETION_CONFIRMATION',
          driverCompletedAt: now,
          autoCompleteAt,
          arrivedAt: row.booking_status === 'ARRIVED_AT_DESTINATION' ? undefined : now,
          arrivalVerifiedByGps,
          manualFallbackUsed: !arrivalVerifiedByGps,
        },
        include: bookingInclude,
      });

      return serializeBooking(updated);
    });
  },

  async disputeBooking(input: { bookingId: string; passengerId: string; reason: string }) {
    return prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          booking_id: string;
          passenger_id: string;
          booking_status: string;
        }>
      >`
        SELECT id AS booking_id, passenger_id, status::text AS booking_status
        FROM bookings
        WHERE id = ${input.bookingId}::uuid
        FOR UPDATE
      `;

      const row = locked[0];
      if (!row || row.passenger_id !== input.passengerId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (
        row.booking_status !== 'IN_PROGRESS' &&
        row.booking_status !== 'ARRIVED_AT_DESTINATION' &&
        row.booking_status !== 'AWAITING_COMPLETION_CONFIRMATION'
      ) {
        throw new AppError(
          400,
          'CANNOT_DISPUTE_BOOKING',
          'Disputes can only be raised during an active trip or pending completion review'
        );
      }

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: 'DISPUTED',
          disputedAt: new Date(),
          disputeReason: input.reason,
          autoCompleteAt: null,
        },
        include: bookingInclude,
      });

      return serializeBooking(updated);
    });
  },

  async processAutoCompletions(referenceNow: Date = new Date()) {
    const due = await prisma.booking.findMany({
      where: {
        status: 'AWAITING_COMPLETION_CONFIRMATION',
        autoCompleteAt: { lte: referenceNow },
      },
      select: { id: true },
      take: 50,
    });

    const completed: Array<ReturnType<typeof serializeBooking>> = [];

    for (const item of due) {
      const result = await prisma.$transaction(async (tx) => {
        const locked = await tx.$queryRaw<
          Array<{
            booking_id: string;
            booking_status: string;
            auto_complete_at: Date | null;
            payment_status: string;
            total_price_rwf: number;
            seats_requested: number;
            journey_id: string;
            journey_status: string;
            accepts_en_route_pickups: boolean;
            total_seats: number;
            available_seats: number;
            driver_profile_id: string;
          }>
        >`
          SELECT
            b.id AS booking_id,
            b.status::text AS booking_status,
            b.auto_complete_at,
            b.payment_status::text AS payment_status,
            b.total_price_rwf,
            b.seats_requested,
            j.id AS journey_id,
            j.status::text AS journey_status,
            j.accepts_en_route_pickups,
            j.total_seats,
            j.available_seats,
            j.driver_profile_id
          FROM bookings b
          JOIN journeys j ON j.id = b.journey_id
          WHERE b.id = ${item.id}::uuid
          FOR UPDATE OF b, j
        `;

        const row = locked[0];
        if (
          !row ||
          row.booking_status !== 'AWAITING_COMPLETION_CONFIRMATION' ||
          !row.auto_complete_at ||
          new Date(row.auto_complete_at) > referenceNow
        ) {
          return null;
        }

        if (row.payment_status === 'HELD') {
          await walletRepository.releaseBookingToAvailableTx(tx, {
            driverProfileId: row.driver_profile_id,
            bookingId: row.booking_id,
            amountRwf: row.total_price_rwf,
          });
        }

        await releaseEnRouteSeatsIfOngoingTx(tx, {
          journeyId: row.journey_id,
          journeyStatus: row.journey_status,
          acceptsEnRoutePickups: row.accepts_en_route_pickups,
          totalSeats: row.total_seats,
          availableSeats: row.available_seats,
          seatsRequested: row.seats_requested,
        });

        const updated = await tx.booking.update({
          where: { id: row.booking_id },
          data: {
            status: 'COMPLETED',
            completedAt: referenceNow,
            completedBy: 'AUTO_GRACE_TIMEOUT',
            autoCompleteAt: null,
            paymentStatus: row.payment_status === 'HELD' ? 'RELEASED' : undefined,
            paymentReleasedAt: row.payment_status === 'HELD' ? referenceNow : undefined,
          },
          include: bookingInclude,
        });

        return serializeBooking(updated);
      });

      if (result) {
        completed.push(result);
      }
    }

    return completed;
  },
};
