import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email().max(255).toLowerCase(),
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{9,15}$/, 'Enter a valid phone number')
    .optional()
    .or(z.literal('')),
  role: z.enum(['PASSENGER', 'DRIVER']).default('PASSENGER'),
  preferredLocale: z.enum(['en', 'rw', 'ar']).default('en'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(255).toLowerCase(),
  password: z.string().min(1).max(128),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{9,15}$/, 'Enter a valid phone number')
    .optional()
    .nullable()
    .or(z.literal('')),
  preferredLocale: z.enum(['en', 'rw', 'ar']).optional(),
  universityOrOrg: z.string().trim().max(150).optional().nullable(),
  emergencyContactName: z.string().trim().max(120).optional().nullable(),
  emergencyContactPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{9,15}$/, 'Enter a valid emergency phone number')
    .optional()
    .nullable()
    .or(z.literal('')),
  notes: z.string().trim().max(500).optional().nullable(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
