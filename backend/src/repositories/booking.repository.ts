import type { PaymentMethod } from '@prisma/client';
import { prisma } from '../config/database.js';
import { AppError } from '../utils/appError.js';
import { journeyInclude, serializeJourney } from './journey.repository.js';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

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

function serializeBooking<
  T extends {
    journey: Parameters<typeof serializeJourney>[0];
    passengerPickupLat?: unknown;
    passengerPickupLng?: unknown;
  },
>(row: T) {
  return {
    ...row,
    passengerPickupLat:
      row.passengerPickupLat !== null && row.passengerPickupLat !== undefined
        ? Number(row.passengerPickupLat)
        : null,
    passengerPickupLng:
      row.passengerPickupLng !== null && row.passengerPickupLng !== undefined
        ? Number(row.passengerPickupLng)
        : null,
    journey: serializeJourney(row.journey),
  };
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
        journey: {
          driverProfile: { userId },
        },
      },
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(serializeBooking);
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
    pickupNote?: string | null;
    passengerPickupLat?: number | null;
    passengerPickupLng?: number | null;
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
          pickup_radius_km: number;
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
          j.pickup_radius_km,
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

      if (journey.status !== 'SCHEDULED') {
        throw new AppError(400, 'JOURNEY_NOT_AVAILABLE', 'This trip is no longer accepting requests');
      }

      if (journey.departure_at && new Date(journey.departure_at) <= new Date()) {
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
          status: { in: ['PENDING', 'CONFIRMED'] },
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

      const created = await tx.booking.create({
        data: {
          journeyId: input.journeyId,
          passengerId: input.passengerId,
          seatsRequested: input.seatsRequested,
          totalPriceRwf: input.seatsRequested * journey.price_per_seat_rwf,
          pickupNote: input.pickupNote ?? null,
          passengerPickupLat: input.passengerPickupLat ?? null,
          passengerPickupLng: input.passengerPickupLng ?? null,
          withinPickupRadius,
          paymentMethod: input.paymentMethod,
          paymentStatus: input.paymentMethod === 'PAY_ON_MEET' ? 'PENDING' : 'DEMO_UNAVAILABLE',
          paymentArrangementNote: null,
          status: 'PENDING',
        },
        include: bookingInclude,
      });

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
          seats_requested: number;
          journey_id: string;
          journey_status: string;
          available_seats: number;
          driver_user_id: string;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.status::text AS booking_status,
          b.seats_requested,
          j.id AS journey_id,
          j.status::text AS journey_status,
          j.available_seats,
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
        if (row.journey_status !== 'SCHEDULED') {
          throw new AppError(400, 'JOURNEY_NOT_SCHEDULED', 'Cannot accept bookings for a non-scheduled trip');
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
      }

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: input.action === 'ACCEPT' ? 'CONFIRMED' : 'REJECTED',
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
          seats_requested: number;
          journey_id: string;
          journey_status: string;
          total_seats: number;
          available_seats: number;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.passenger_id,
          b.status::text AS booking_status,
          b.seats_requested,
          j.id AS journey_id,
          j.status::text AS journey_status,
          j.total_seats,
          j.available_seats
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b, j
      `;

      const row = lockedRows[0];
      if (!row || row.passenger_id !== input.passengerId) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (row.booking_status !== 'PENDING' && row.booking_status !== 'CONFIRMED') {
        throw new AppError(400, 'CANNOT_CANCEL_BOOKING', 'This booking cannot be cancelled');
      }

      if (row.journey_status === 'COMPLETED' || row.journey_status === 'CANCELLED') {
        throw new AppError(
          400,
          'JOURNEY_CLOSED',
          'Bookings cannot be cancelled after a trip is completed or cancelled'
        );
      }

      if (row.booking_status === 'CONFIRMED') {
        const nextAvailable = Math.min(row.total_seats, row.available_seats + row.seats_requested);
        await tx.journey.update({
          where: { id: row.journey_id },
          data: { availableSeats: nextAvailable },
        });
      }

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason: input.reason ?? null,
        },
        include: bookingInclude,
      });

      return serializeBooking(updated);
    });
  },
};
