import { PrismaClient } from '@prisma/client';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { env } from './env.js';
import { seedReferenceLocations } from './referenceLocations.js';
import { hashPassword } from '../utils/password.js';

const execFileAsync = promisify(execFile);

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

const SCHEMA_INIT_LOCK_KEY = 92837461;

async function ensureDefaultDataAndAdmin(): Promise<void> {
  if (env.AUTO_SEED_ON_STARTUP) {
    const locationCount = await prisma.location.count();
    if (locationCount === 0) {
      await seedReferenceLocations(prisma);
      console.info('Auto-seeded Rwanda reference locations.');
    }
  }

  if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const existingAdmin = await prisma.user.findUnique({
      where: { email: env.ADMIN_EMAIL },
      select: { id: true },
    });
    if (!existingAdmin) {
      const passwordHash = await hashPassword(env.ADMIN_PASSWORD);
      await prisma.user.create({
        data: {
          email: env.ADMIN_EMAIL,
          passwordHash,
          fullName: env.ADMIN_NAME,
          role: 'ADMIN',
          status: 'ACTIVE',
          preferredLocale: 'en',
        },
      });
      console.info(`Auto-created initial ADMIN user (${env.ADMIN_EMAIL}).`);
    }
  }
}

/**
 * Verifies PostgreSQL connectivity, safely applies pending Prisma migrations under an
 * advisory lock when enabled, seeds reference locations on first run, and ensures the
 * configured ADMIN account exists when ADMIN_EMAIL and ADMIN_PASSWORD are provided.
 */
export async function initializeDatabase(): Promise<void> {
  if (!env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not configured. Set DATABASE_URL in backend/.env before starting the server.'
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown connection failure';
    throw new Error(`Unable to connect to PostgreSQL: ${message}`);
  }

  if (env.AUTO_MIGRATE_ON_STARTUP) {
    await prisma.$executeRaw`SELECT pg_advisory_lock(${SCHEMA_INIT_LOCK_KEY})`;
    try {
      const npmBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
      await execFileAsync(npmBin, ['prisma', 'migrate', 'deploy'], {
        env: process.env,
        shell: process.platform === 'win32',
      });
    } finally {
      await prisma.$executeRaw`SELECT pg_advisory_unlock(${SCHEMA_INIT_LOCK_KEY})`;
    }
  }

  await ensureDefaultDataAndAdmin();
}
