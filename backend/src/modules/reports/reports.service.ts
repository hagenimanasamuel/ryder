import { prisma } from '../../config/database.js';
import type { CreateReportInput } from './reports.dto.js';

export const reportsService = {
  create(reporterId: string, input: CreateReportInput) {
    return prisma.userReport.create({
      data: {
        reporterId,
        reportedUserId: input.reportedUserId ?? null,
        journeyId: input.journeyId ?? null,
        bookingId: input.bookingId ?? null,
        reason: input.reason,
        details: input.details,
      },
    });
  },

  listMine(reporterId: string) {
    return prisma.userReport.findMany({
      where: { reporterId },
      orderBy: { createdAt: 'desc' },
    });
  },
};
