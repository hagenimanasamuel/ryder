import { z } from 'zod';

export const createReportSchema = z.object({
  reportedUserId: z.string().uuid().optional().nullable(),
  journeyId: z.string().uuid().optional().nullable(),
  bookingId: z.string().uuid().optional().nullable(),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().min(10).max(1500),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;
