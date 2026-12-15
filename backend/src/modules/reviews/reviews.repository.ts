import { prisma } from '../../config/database.js';
import type { CreateReviewInput } from './reviews.dto.js';

const reviewInclude = {
  passenger: {
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
    },
  },
} as const;

export const reviewsRepository = {
  findByBookingId(bookingId: string) {
    return prisma.driverReview.findUnique({
      where: { bookingId },
      include: reviewInclude,
    });
  },

  create(input: {
    bookingId: string;
    driverProfileId: string;
    passengerId: string;
    review: CreateReviewInput;
  }) {
    return prisma.driverReview.create({
      data: {
        bookingId: input.bookingId,
        driverProfileId: input.driverProfileId,
        passengerId: input.passengerId,
        rating: input.review.rating,
        comment: input.review.comment ?? null,
      },
      include: reviewInclude,
    });
  },

  async listForDriver(driverProfileId: string) {
    const [reviews, aggregate] = await prisma.$transaction([
      prisma.driverReview.findMany({
        where: { driverProfileId },
        include: reviewInclude,
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.driverReview.aggregate({
        where: { driverProfileId },
        _avg: { rating: true },
        _count: { _all: true },
      }),
    ]);

    return {
      reviews,
      averageRating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(2)) : null,
      totalReviews: aggregate._count._all,
    };
  },
};
