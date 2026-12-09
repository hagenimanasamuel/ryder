import type { JourneyStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import type { ListJourneysQuery } from '../validators/journey.validator.js';

export const journeyInclude = {
  driverProfile: {
    select: {
      id: true,
      userId: true,
      verificationStatus: true,
      languagesSpoken: true,
      bio: true,
      user: {
        select: {
          id: true,
          fullName: true,
          phone: true,
        },
      },
    },
  },
  vehicle: {
    select: {
      id: true,
      make: true,
      model: true,
      year: true,
      color: true,
      plateNumber: true,
      seatCapacity: true,
    },
  },
} as const;

type JourneyWithRelations = Prisma.JourneyGetPayload<{
  include: typeof journeyInclude;
}>;

export function serializeJourney(journey: JourneyWithRelations) {
  return {
    ...journey,
    originLat: Number(journey.originLat),
    originLng: Number(journey.originLng),
    destinationLat: Number(journey.destinationLat),
    destinationLng: Number(journey.destinationLng),
  };
}

export const journeyRepository = {
  async listPublic(query: ListJourneysQuery) {
    const andConditions: Prisma.JourneyWhereInput[] = [
      { status: 'SCHEDULED' },
      { availableSeats: { gte: query.minSeats ?? 1 } },
    ];

    if (query.originLocationId) {
      andConditions.push({ originLocationId: query.originLocationId });
    }

    if (query.area) {
      andConditions.push({
        OR: [
          { areaName: { contains: query.area, mode: 'insensitive' } },
          { originName: { contains: query.area, mode: 'insensitive' } },
        ],
      });
    }

    if (query.destination) {
      andConditions.push({
        OR: [
          { destinationName: { contains: query.destination, mode: 'insensitive' } },
          { areaName: { contains: query.destination, mode: 'insensitive' } },
        ],
      });
    }

    if (query.date) {
      const start = new Date(`${query.date}T00:00:00+02:00`);
      const end = new Date(`${query.date}T23:59:59.999+02:00`);
      const now = new Date();
      andConditions.push({
        OR: [
          {
            departureAt: {
              gte: start > now ? start : now,
              lte: end,
            },
          },
          { isFlexibleDeparture: true, departureAt: null },
        ],
      });
    } else {
      andConditions.push({
        OR: [{ departureAt: null }, { departureAt: { gte: new Date() } }],
      });
    }

    const where: Prisma.JourneyWhereInput = { AND: andConditions };

    const orderBy: Prisma.JourneyOrderByWithRelationInput[] =
      query.sort === 'cheapest'
        ? [{ pricePerSeatRwf: 'asc' }, { createdAt: 'desc' }]
        : [{ departureAt: 'asc' }, { createdAt: 'desc' }];

    const skip = (query.page - 1) * query.limit;

    const [rows, total] = await Promise.all([
      prisma.journey.findMany({
        where,
        include: journeyInclude,
        orderBy,
        skip,
        take: query.limit,
      }),
      prisma.journey.count({ where }),
    ]);

    return {
      journeys: rows.map(serializeJourney),
      total,
      page: query.page,
      limit: query.limit,
    };
  },

  async findById(id: string) {
    const row = await prisma.journey.findUnique({
      where: { id },
      include: journeyInclude,
    });
    return row ? serializeJourney(row) : null;
  },

  async listByDriverProfile(driverProfileId: string) {
    const rows = await prisma.journey.findMany({
      where: { driverProfileId },
      include: {
        ...journeyInclude,
        _count: {
          select: { bookings: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
    return rows.map((row) => ({
      ...serializeJourney(row),
      bookingCount: row._count.bookings,
    }));
  },

  async create(data: Prisma.JourneyUncheckedCreateInput) {
    const row = await prisma.journey.create({
      data,
      include: journeyInclude,
    });
    return serializeJourney(row);
  },

  async update(id: string, data: Prisma.JourneyUpdateInput) {
    const row = await prisma.journey.update({
      where: { id },
      data,
      include: journeyInclude,
    });
    return serializeJourney(row);
  },

  async cancelWithBookings(id: string, reason?: string | null) {
    return prisma.$transaction(async (tx) => {
      const journey = await tx.journey.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          cancelledReason: reason ?? null,
        },
        include: journeyInclude,
      });

      await tx.booking.updateMany({
        where: {
          journeyId: id,
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason: reason || 'Journey cancelled by driver',
        },
      });

      return serializeJourney(journey);
    });
  },

  async updateStatus(id: string, status: JourneyStatus) {
    return prisma.$transaction(async (tx) => {
      const journey = await tx.journey.update({
        where: { id },
        data: { status },
        include: journeyInclude,
      });

      if (status === 'COMPLETED') {
        await tx.booking.updateMany({
          where: {
            journeyId: id,
            status: 'CONFIRMED',
          },
          data: { status: 'COMPLETED' },
        });
      }

      return serializeJourney(journey);
    });
  },
};
