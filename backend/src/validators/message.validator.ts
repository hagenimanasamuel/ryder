import { z } from 'zod';

export const createMessageSchema = z.object({
  journeyId: z.string().uuid(),
  bookingId: z.string().uuid().optional().nullable(),
  recipientId: z.string().uuid().optional(),
  body: z.string().trim().min(1).max(1500),
  sourceLocale: z.enum(['en', 'rw', 'ar']).optional(),
});

export const understandMessageSchema = z.object({
  targetLocale: z.enum(['en', 'rw', 'ar']),
});

export const threadQuerySchema = z.object({
  journeyId: z.string().uuid(),
  peerUserId: z.string().uuid().optional(),
});
