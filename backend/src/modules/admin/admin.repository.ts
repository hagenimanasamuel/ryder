import type { AccountStatus, ReportStatus } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/appError.js';
import { serializeBooking } from '../bookings/bookings.repository.js';
import { journeyInclude, serializeJourney } from '../journeys/journeys.repository.js';
import { walletRepository } from '../wallet/wallet.repository.js';

export const adminRepository = {
  async getOverview() {
    const [
      usersCount,
      pendingVerificationsCount,
      scheduledJourneysCount,
      bookingsCount,
      openReportsCount,
      openDisputesCount,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.driverProfile.count({ where: { verificationStatus: 'PENDING' } }),
      prisma.journey.count({ where: { status: { in: ['SCHEDULED', 'IN_PROGRESS'] } } }),
      prisma.booking.count(),
      prisma.userReport.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
      prisma.booking.count({ where: { status: 'DISPUTED' } }),
    ]);

    return {
      usersCount,
      pendingVerificationsCount,
      scheduledJourneysCount,
      bookingsCount,
      openReportsCount,
      openDisputesCount,
    };
  },

  async getFinancialSummary() {
    const [
      enteredAgg,
      heldAgg,
      releasedAgg,
      walletAgg,
      paidWithdrawalsAgg,
      pendingWithdrawalsAgg,
      withdrawals,
      disputes,
    ] = await Promise.all([
      prisma.booking.aggregate({
        where: { paymentStatus: { in: ['HELD', 'RELEASED'] } },
        _sum: { totalPriceRwf: true },
        _count: { id: true },
      }),
      prisma.booking.aggregate({
        where: { paymentStatus: 'HELD' },
        _sum: { totalPriceRwf: true },
        _count: { id: true },
      }),
      prisma.booking.aggregate({
        where: { paymentStatus: 'RELEASED' },
        _sum: { totalPriceRwf: true },
        _count: { id: true },
      }),
      prisma.driverWallet.aggregate({
        _sum: {
          pendingBalanceRwf: true,
          availableBalanceRwf: true,
          totalEarnedRwf: true,
          totalWithdrawnRwf: true,
        },
      }),
      prisma.withdrawalRequest.aggregate({
        where: { status: { in: ['APPROVED', 'PAID'] } },
        _sum: {
          grossAmountRwf: true,
          processingFeeRwf: true,
          ryderCommissionRwf: true,
          netPayoutRwf: true,
        },
        _count: { id: true },
      }),
      prisma.withdrawalRequest.aggregate({
        where: { status: 'PENDING' },
        _sum: {
          grossAmountRwf: true,
          processingFeeRwf: true,
          ryderCommissionRwf: true,
          netPayoutRwf: true,
        },
        _count: { id: true },
      }),
      prisma.withdrawalRequest.findMany({
        include: {
          wallet: {
            include: {
              driverProfile: {
                include: {
                  user: {
                    select: { id: true, fullName: true, email: true, phone: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.booking.findMany({
        where: { status: 'DISPUTED' },
        include: {
          journey: { include: journeyInclude },
          passenger: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
        },
        orderBy: { disputedAt: 'desc' },
        take: 50,
      }),
    ]);

    const grossEnteredRwf = enteredAgg._sum.totalPriceRwf ?? 0;
    const projectedProcessingFeeRwf = Math.round(
      (grossEnteredRwf * env.PROCESSING_FEE_BPS) / 10000
    );
    const projectedRyderInterestRwf = Math.round(
      (grossEnteredRwf * env.RYDER_COMMISSION_BPS) / 10000
    );
    const projectedTotalDeductionRwf = projectedProcessingFeeRwf + projectedRyderInterestRwf;

    return {
      rates: {
        processingFeeBps: env.PROCESSING_FEE_BPS,
        ryderCommissionBps: env.RYDER_COMMISSION_BPS,
        totalWithdrawalDeductionBps: env.PROCESSING_FEE_BPS + env.RYDER_COMMISSION_BPS,
      },
      summary: {
        grossEnteredRwf,
        enteredBookingsCount: enteredAgg._count.id,
        escrowHeldRwf: heldAgg._sum.totalPriceRwf ?? 0,
        escrowHeldCount: heldAgg._count.id,
        releasedGrossRwf: releasedAgg._sum.totalPriceRwf ?? 0,
        releasedCount: releasedAgg._count.id,
        driverPendingTotalRwf: walletAgg._sum.pendingBalanceRwf ?? 0,
        driverAvailableTotalRwf: walletAgg._sum.availableBalanceRwf ?? 0,
        projectedProcessingFeeRwf,
        projectedRyderInterestRwf,
        projectedTotalDeductionRwf,
        projectedDriverNetRwf: Math.max(0, grossEnteredRwf - projectedTotalDeductionRwf),
        realizedProcessingFeeRwf: paidWithdrawalsAgg._sum.processingFeeRwf ?? 0,
        realizedRyderCommissionRwf: paidWithdrawalsAgg._sum.ryderCommissionRwf ?? 0,
        realizedNetPayoutRwf: paidWithdrawalsAgg._sum.netPayoutRwf ?? 0,
        pendingWithdrawalGrossRwf: pendingWithdrawalsAgg._sum.grossAmountRwf ?? 0,
        pendingWithdrawalsCount: pendingWithdrawalsAgg._count.id,
        openDisputesCount: disputes.length,
      },
      withdrawals,
      disputes: disputes.map(serializeBooking),
    };
  },

  async resolveDispute(input: {
    bookingId: string;
    adminId: string;
    resolution: 'RELEASE_TO_DRIVER' | 'REFUND_PASSENGER';
    notes?: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{
          booking_id: string;
          booking_status: string;
          payment_status: string;
          total_price_rwf: number;
          dispute_reason: string | null;
          driver_profile_id: string;
          seats_requested: number;
          journey_id: string;
          journey_status: string;
          accepts_en_route_pickups: boolean;
          total_seats: number;
          available_seats: number;
        }>
      >`
        SELECT
          b.id AS booking_id,
          b.status::text AS booking_status,
          b.payment_status::text AS payment_status,
          b.total_price_rwf,
          b.dispute_reason,
          j.driver_profile_id,
          b.seats_requested,
          j.id AS journey_id,
          j.status::text AS journey_status,
          j.accepts_en_route_pickups,
          j.total_seats,
          j.available_seats
        FROM bookings b
        JOIN journeys j ON j.id = b.journey_id
        WHERE b.id = ${input.bookingId}::uuid
        FOR UPDATE OF b, j
      `;

      const row = locked[0];
      if (!row) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }
      if (row.booking_status !== 'DISPUTED') {
        throw new AppError(400, 'BOOKING_NOT_DISPUTED', 'Only disputed bookings can be resolved');
      }

      const now = new Date();
      if (input.resolution === 'RELEASE_TO_DRIVER') {
        if (row.payment_status === 'HELD') {
          await walletRepository.releaseBookingToAvailableTx(tx, {
            driverProfileId: row.driver_profile_id,
            bookingId: row.booking_id,
            amountRwf: row.total_price_rwf,
          });
        }

        if (row.journey_status === 'IN_PROGRESS' && row.accepts_en_route_pickups) {
          const nextAvailable = Math.min(row.total_seats, row.available_seats + row.seats_requested);
          await tx.journey.update({
            where: { id: row.journey_id },
            data: { availableSeats: nextAvailable },
          });
        }

        const updated = await tx.booking.update({
          where: { id: row.booking_id },
          data: {
            status: 'COMPLETED',
            completedAt: now,
            completedBy: `ADMIN:${input.adminId}`,
            autoCompleteAt: null,
            paymentStatus: row.payment_status === 'HELD' ? 'RELEASED' : undefined,
            paymentReleasedAt: row.payment_status === 'HELD' ? now : undefined,
            disputeReason: input.notes
              ? `${row.dispute_reason ?? ''} | Resolution: ${input.notes}`.trim()
              : undefined,
          },
          include: {
            journey: { include: journeyInclude },
            passenger: { select: { id: true, fullName: true, email: true, phone: true } },
          },
        });
        return serializeBooking(updated);
      }

      if (row.payment_status === 'HELD') {
        await walletRepository.reverseHoldForRefundTx(tx, {
          driverProfileId: row.driver_profile_id,
          bookingId: row.booking_id,
          amountRwf: row.total_price_rwf,
        });
      }

      if (row.journey_status === 'IN_PROGRESS' && row.accepts_en_route_pickups) {
        const nextAvailable = Math.min(row.total_seats, row.available_seats + row.seats_requested);
        await tx.journey.update({
          where: { id: row.journey_id },
          data: { availableSeats: nextAvailable },
        });
      }

      const updated = await tx.booking.update({
        where: { id: row.booking_id },
        data: {
          status: 'REFUNDED',
          paymentStatus: row.payment_status === 'HELD' ? 'REFUNDED' : undefined,
          cancelledAt: now,
          autoCompleteAt: null,
          cancellationReason: input.notes || 'Refunded following admin dispute review',
        },
        include: {
          journey: { include: journeyInclude },
          passenger: { select: { id: true, fullName: true, email: true, phone: true } },
        },
      });

      return serializeBooking(updated);
    });
  },

  listUsers() {
    return prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        status: true,
        preferredLocale: true,
        createdAt: true,
        driverProfile: {
          select: {
            id: true,
            verificationStatus: true,
            licenseNumber: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  },

  updateUserStatus(userId: string, status: AccountStatus) {
    return prisma.user.update({
      where: { id: userId },
      data: { status },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
      },
    });
  },

  listDriverVerifications() {
    return prisma.driverProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            status: true,
          },
        },
        vehicles: true,
        verifications: {
          orderBy: { createdAt: 'desc' },
          take: 3,
        },
      },
      orderBy: [{ verificationStatus: 'asc' }, { updatedAt: 'desc' }],
    });
  },

  async reviewDriverVerification(input: {
    driverProfileId: string;
    reviewerId: string;
    decision: 'APPROVE' | 'REJECT';
    reviewNotes?: string | null;
  }) {
    const nextStatus = input.decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED';
    return prisma.$transaction(async (tx) => {
      const profile = await tx.driverProfile.update({
        where: { id: input.driverProfileId },
        data: {
          verificationStatus: nextStatus,
          verifiedAt: input.decision === 'APPROVE' ? new Date() : null,
        },
      });

      const verification = await tx.driverVerification.create({
        data: {
          driverProfileId: input.driverProfileId,
          status: nextStatus,
          reviewerId: input.reviewerId,
          reviewNotes: input.reviewNotes ?? null,
          reviewedAt: new Date(),
        },
      });

      return { profile, verification };
    });
  },

  listVehicles() {
    return prisma.vehicle.findMany({
      include: {
        driverProfile: {
          select: {
            id: true,
            verificationStatus: true,
            user: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  },

  async listJourneys() {
    const rows = await prisma.journey.findMany({
      include: journeyInclude,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map(serializeJourney);
  },

  async listBookings() {
    const rows = await prisma.booking.findMany({
      include: {
        journey: { include: journeyInclude },
        passenger: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map(serializeBooking);
  },

  listReports() {
    return prisma.userReport.findMany({
      include: {
        reporter: { select: { id: true, fullName: true, email: true } },
        reportedUser: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  },

  resolveReport(input: {
    reportId: string;
    resolverId: string;
    status: ReportStatus;
    adminNotes?: string | null;
  }) {
    return prisma.userReport.update({
      where: { id: input.reportId },
      data: {
        status: input.status,
        adminNotes: input.adminNotes ?? null,
        resolvedById: input.resolverId,
        resolvedAt: new Date(),
      },
    });
  },
};
