import { z } from 'zod';

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'DEACTIVATED']),
});

export const reviewVerificationSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  reviewNotes: z.string().trim().max(500).optional().nullable(),
});

export const resolveReportSchema = z.object({
  status: z.enum(['IN_REVIEW', 'RESOLVED', 'DISMISSED']),
  adminNotes: z.string().trim().max(500).optional().nullable(),
});

export const processWithdrawalSchema = z.object({
  status: z.enum(['APPROVED', 'PAID', 'REJECTED']),
  referenceCode: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const resolveDisputeSchema = z.object({
  resolution: z.enum(['RELEASE_TO_DRIVER', 'REFUND_PASSENGER']),
  notes: z.string().trim().max(500).optional().nullable(),
});
