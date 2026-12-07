import { PrismaClient } from '@prisma/client';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { env } from './env.js';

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

/**
 * Verifies PostgreSQL connectivity and optionally runs `prisma migrate deploy`
 * guarded by a PostgreSQL transaction-level/session advisory lock so concurrent
 * startup instances cannot race on schema initialization.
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

  if (!env.AUTO_MIGRATE_ON_STARTUP) {
    return;
  }

  if (env.NODE_ENV === 'production') {
    console.info('AUTO_MIGRATE_ON_STARTUP is enabled: acquiring advisory lock for prisma migrate deploy.');
  }

  await prisma.$executeRaw`SELECT pg_advisory_lock(${SCHEMA_INIT_LOCK_KEY})`;
  try {
    const npmBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    await execFileAsync(npmBin, ['prisma', 'migrate', 'deploy'], {
      env: process.env,
    });
  } finally {
    await prisma.$executeRaw`SELECT pg_advisory_unlock(${SCHEMA_INIT_LOCK_KEY})`;
  }
}
