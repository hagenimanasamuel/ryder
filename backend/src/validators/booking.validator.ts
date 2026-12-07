import { z } from 'zod';

export const createBookingSchema = z.object({
  journeyId: z.string().uuid(),
  seatsRequested: z.coerce.number().int().min(1).max(14),
  pickupNote: z.string().trim().max(300).optional().nullable(),
});

export const respondBookingSchema = z.object({
  action: z.enum(['ACCEPT', 'REJECT']),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(300).optional().nullable(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type RespondBookingInput = z.infer<typeof respondBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
