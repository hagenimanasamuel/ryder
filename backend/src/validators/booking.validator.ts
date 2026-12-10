import { z } from 'zod';

export const createBookingSchema = z.object({
  journeyId: z.string().uuid(),
  seatsRequested: z.coerce.number().int().min(1).max(14),
  pickupNote: z.string().trim().max(300).optional().nullable(),
  passengerPickupLat: z.coerce.number().min(-3.0).max(-1.0).optional().nullable(),
  passengerPickupLng: z.coerce.number().min(28.8).max(31.0).optional().nullable(),
  passengerDropoffLat: z.coerce.number().min(-3.0).max(-1.0).optional().nullable(),
  passengerDropoffLng: z.coerce.number().min(28.8).max(31.0).optional().nullable(),
  passengerDropoffName: z.string().trim().max(120).optional().nullable(),
  paymentMethod: z.enum(['CARD', 'MOMO', 'PAY_ON_MEET']).default('MOMO'),
});

export const respondBookingSchema = z.object({
  action: z.enum(['ACCEPT', 'REJECT']),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(300).optional().nullable(),
});

export const bookingLocationSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  accuracyM: z.coerce.number().min(0).max(100000).optional().nullable(),
});

export const driverCompleteSchema = z.object({
  manualFallback: z.boolean().optional().default(true),
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
  accuracyM: z.coerce.number().min(0).max(100000).optional().nullable(),
});

export const disputeBookingSchema = z.object({
  reason: z.string().trim().min(5).max(500),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type RespondBookingInput = z.infer<typeof respondBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type BookingLocationInput = z.infer<typeof bookingLocationSchema>;
export type DriverCompleteInput = z.infer<typeof driverCompleteSchema>;
export type DisputeBookingInput = z.infer<typeof disputeBookingSchema>;
