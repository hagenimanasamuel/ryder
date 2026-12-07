import { z } from 'zod';

const rwandaCoordLat = z.coerce.number().min(-3.0).max(-1.0);
const rwandaCoordLng = z.coerce.number().min(28.8).max(31.0);

export const listJourneysQuerySchema = z.object({
  originLocationId: z.string().uuid().optional(),
  destination: z.string().trim().max(120).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .optional(),
  minSeats: z.coerce.number().int().min(1).max(14).optional(),
  sort: z.enum(['soonest', 'cheapest']).default('soonest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createJourneySchema = z.object({
  vehicleId: z.string().uuid(),
  originLocationId: z.string().uuid().optional().nullable(),
  destinationLocationId: z.string().uuid().optional().nullable(),
  originName: z.string().trim().min(2).max(120).optional(),
  originLat: rwandaCoordLat.optional(),
  originLng: rwandaCoordLng.optional(),
  destinationName: z.string().trim().min(2).max(120).optional(),
  destinationLat: rwandaCoordLat.optional(),
  destinationLng: rwandaCoordLng.optional(),
  pickupDescription: z.string().trim().min(3).max(250),
  departureAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
  totalSeats: z.coerce.number().int().min(1).max(14),
  pricePerSeatRwf: z.coerce.number().int().min(100).max(500000),
  description: z.string().trim().max(600).optional().nullable(),
});

export const updateJourneySchema = z.object({
  pickupDescription: z.string().trim().min(3).max(250).optional(),
  departureAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
  pricePerSeatRwf: z.coerce.number().int().min(100).max(500000).optional(),
  totalSeats: z.coerce.number().int().min(1).max(14).optional(),
  description: z.string().trim().max(600).optional().nullable(),
});

export const cancelJourneySchema = z.object({
  reason: z.string().trim().max(300).optional().nullable(),
});

export const updateJourneyStatusSchema = z.object({
  status: z.enum(['IN_PROGRESS', 'COMPLETED']),
});

export type ListJourneysQuery = z.infer<typeof listJourneysQuerySchema>;
export type CreateJourneyInput = z.infer<typeof createJourneySchema>;
export type UpdateJourneyInput = z.infer<typeof updateJourneySchema>;
