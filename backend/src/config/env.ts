import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  // Comma-separated list of allowed frontend origins (e.g. "https://ryder-frontend.onrender.com,https://ryder.app")
  // In production, this MUST be set to your actual frontend URL(s). Do not use "*".
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  // Must be 'true' when running behind a proxy (e.g. Render, Heroku, nginx) to trust X-Forwarded-* headers
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16).default('dev-only-jwt-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_NAME: z.string().default('ryder_session'),
  DESTINATION_GEOFENCE_METERS: z.coerce.number().int().min(50).max(2000).default(200),
  COMPLETION_GRACE_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  PROCESSING_FEE_BPS: z.coerce.number().int().min(0).max(2000).default(500),
  RYDER_COMMISSION_BPS: z.coerce.number().int().min(0).max(2000).default(500),
  AUTO_MIGRATE_ON_STARTUP: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  AUTO_SEED_ON_STARTUP: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  ADMIN_EMAIL: z.string().trim().email().toLowerCase().optional().or(z.literal('')),
  ADMIN_PASSWORD: z.string().min(8).optional().or(z.literal('')),
  ADMIN_NAME: z.string().trim().min(2).default('Ryder Administrator'),
  TRANSLATE_API_URL: z.string().url().optional().or(z.literal('')),
  FRONTEND_URL: z.string().url().optional().or(z.literal('')),
  GOOGLE_CLIENT_ID: z.string().optional().or(z.literal('')),
  GOOGLE_CLIENT_SECRET: z.string().optional().or(z.literal('')),
  GOOGLE_REDIRECT_URI: z.string().url().optional().or(z.literal('')),
  KEYYPRESS_PAY_BASE_URL: z.string().trim().optional().default(''),
  KEYYPRESS_PAY_API_KEY: z.string().trim().optional().default(''),
  KEYYPRESS_PAY_WEBHOOK_SECRET: z.string().trim().optional().default(''),
  KEYYPRESS_PAY_TIMEOUT_MS: z.coerce.number().int().min(2000).max(60000).default(15000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

if (
  parsed.data.NODE_ENV === 'production' &&
  parsed.data.JWT_SECRET === 'dev-only-jwt-secret-change-in-production'
) {
  throw new Error('JWT_SECRET must be set explicitly in production');
}

export const env = {
  ...parsed.data,
  AUTO_MIGRATE_ON_STARTUP:
    parsed.data.AUTO_MIGRATE_ON_STARTUP ?? parsed.data.NODE_ENV !== 'test',
};
