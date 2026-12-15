import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';

const rideRequestInclude = {
  passenger: {
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
    },
  },
  matchedJourney: {
    select: {
      id: true,
      originName: true,
      destinationName: true,
      areaName: true,
      departureAt: true,
      isFlexibleDeparture: true,
      instantBook: true,
      availableSeats: true,
      totalSeats: true,
      pricePerSeatRwf: true,
      status: true,
      driverProfile: {
        select: {
          id: true,
          verificationStatus: true,
          user: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.RideRequestInclude;

type RideRequestRow = Prisma.RideRequestGetPayload<{ include: typeof rideRequestInclude }>;

export function serializeRideRequest(row: RideRequestRow) {
  return {
    id: row.id,
    passengerId: row.passengerId,
    originLocationId: row.originLocationId,
    destinationLocationId: row.destinationLocationId,
    originName: row.originName,
    originLat: Number(row.originLat),
    originLng: Number(row.originLng),
    destinationName: row.destinationName,
    destinationLat: Number(row.destinationLat),
    destinationLng: Number(row.destinationLng),
    travelDate: row.travelDate.toISOString(),
    preferredTimeWindow: row.preferredTimeWindow,
    seatsNeeded: row.seatsNeeded,
    maxPricePerSeatRwf: row.maxPricePerSeatRwf,
    notes: row.notes,
    status: row.status,
    matchedJourneyId: row.matchedJourneyId,
    matchedAt: row.matchedAt ? row.matchedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    passenger: row.passenger,
    matchedJourney: row.matchedJourney
      ? {
          ...row.matchedJourney,
          departureAt: row.matchedJourney.departureAt
            ? row.matchedJourney.departureAt.toISOString()
            : null,
        }
      : null,
  };
}

export const rideRequestsRepository = {
  async listOpen(filters: {
    origin?: string;
    destination?: string;
    originLocationId?: string;
    destinationLocationId?: string;
    date?: string;
    limit?: number;
  }) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const where: Prisma.RideRequestWhereInput = {
      status: 'OPEN',
      travelDate: { gte: startOfToday },
    };

    if (filters.originLocationId) {
      where.originLocationId = filters.originLocationId;
    } else if (filters.origin) {
      where.originName = { contains: filters.origin, mode: 'insensitive' };
    }

    if (filters.destinationLocationId) {
      where.destinationLocationId = filters.destinationLocationId;
    } else if (filters.destination) {
      where.destinationName = { contains: filters.destination, mode: 'insensitive' };
    }

    if (filters.date) {
      const dayStart = new Date(`${filters.date}T00:00:00.000Z`);
      const dayEnd = new Date(`${filters.date}T23:59:59.999Z`);
      where.travelDate = { gte: dayStart, lte: dayEnd };
    }

    const rows = await prisma.rideRequest.findMany({
      where,
      include: rideRequestInclude,
      orderBy: [{ travelDate: 'asc' }, { createdAt: 'desc' }],
      take: filters.limit ?? 30,
    });

    return rows.map(serializeRideRequest);
  },

  async listByPassenger(passengerId: string) {
    const rows = await prisma.rideRequest.findMany({
      where: { passengerId },
      include: rideRequestInclude,
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return rows.map(serializeRideRequest);
  },

  async findById(id: string) {
    const row = await prisma.rideRequest.findUnique({
      where: { id },
      include: rideRequestInclude,
    });
    return row ? serializeRideRequest(row) : null;
  },

  async create(data: {
    passengerId: string;
    originLocationId: string | null;
    destinationLocationId: string | null;
    originName: string;
    originLat: number;
    originLng: number;
    destinationName: string;
    destinationLat: number;
    destinationLng: number;
    travelDate: Date;
    preferredTimeWindow: string | null;
    seatsNeeded: number;
    maxPricePerSeatRwf: number | null;
    notes: string | null;
  }) {
    const row = await prisma.rideRequest.create({
      data,
      include: rideRequestInclude,
    });
    return serializeRideRequest(row);
  },

  async updateStatus(
    id: string,
    data: {
      status: 'OPEN' | 'MATCHED' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';
      matchedJourneyId?: string | null;
      matchedAt?: Date | null;
    }
  ) {
    const row = await prisma.rideRequest.update({
      where: { id },
      data,
      include: rideRequestInclude,
    });
    return serializeRideRequest(row);
  },

  async findCandidateOpenRequestsForJourney(input: {
    maxSeats: number;
  }) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const rows = await prisma.rideRequest.findMany({
      where: {
        status: 'OPEN',
        seatsNeeded: { lte: input.maxSeats },
        travelDate: { gte: startOfToday },
      },
      include: rideRequestInclude,
      take: 100,
    });
    return rows.map(serializeRideRequest);
  },
};
