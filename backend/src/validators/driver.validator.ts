import { z } from 'zod';

export const upsertDriverProfileSchema = z.object({
  licenseNumber: z.string().trim().min(4).max(60),
  licenseExpiry: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'License expiry must be YYYY-MM-DD')
    .refine((val) => {
      const date = new Date(`${val}T23:59:59Z`);
      return !Number.isNaN(date.getTime()) && date > new Date();
    }, 'Driving license must not be expired'),
  nationalIdLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Enter the last 4 digits of National ID or Passport')
    .optional()
    .or(z.literal('')),
  bio: z.string().trim().max(500).optional().nullable(),
  languagesSpoken: z.array(z.string().trim().min(2).max(20)).min(1).max(6).default(['en', 'rw']),
});

export const submitVerificationSchema = z.object({
  submittedNotes: z.string().trim().max(500).optional().nullable(),
});

export const createVehicleSchema = z.object({
  make: z.string().trim().min(2).max(60),
  model: z.string().trim().min(1).max(60),
  year: z.coerce.number().int().min(1985).max(new Date().getFullYear() + 1),
  color: z.string().trim().min(2).max(40),
  plateNumber: z.string().trim().min(4).max(20).toUpperCase(),
  seatCapacity: z.coerce.number().int().min(1).max(14),
});

export const updateVehicleSchema = createVehicleSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type UpsertDriverProfileInput = z.infer<typeof upsertDriverProfileSchema>;
export type SubmitVerificationInput = z.infer<typeof submitVerificationSchema>;
export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;
