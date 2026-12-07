import type { AccountStatus, ReportStatus } from '@prisma/client';
import { prisma } from '../config/database.js';
import { journeyInclude, serializeJourney } from './journey.repository.js';

export const adminRepository = {
  async getOverview() {
    const [
      usersCount,
      pendingVerificationsCount,
      scheduledJourneysCount,
      bookingsCount,
      openReportsCount,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.driverProfile.count({ where: { verificationStatus: 'PENDING' } }),
      prisma.journey.count({ where: { status: 'SCHEDULED' } }),
      prisma.booking.count(),
      prisma.userReport.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
    ]);

    return {
      usersCount,
      pendingVerificationsCount,
      scheduledJourneysCount,
      bookingsCount,
      openReportsCount,
    };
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
      orderBy: { departureAt: 'desc' },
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
    return rows.map((row) => ({
      ...row,
      journey: serializeJourney(row.journey),
    }));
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
