import dotenv from 'dotenv';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import { hashPassword } from '../utils/password.js';

dotenv.config();

const bootstrapSchema = z.object({
  ADMIN_EMAIL: z.string().trim().email().toLowerCase(),
  ADMIN_PASSWORD: z.string().min(12, 'ADMIN_PASSWORD must be at least 12 characters'),
  ADMIN_NAME: z.string().trim().min(2).default('Ryder Administrator'),
});

/**
 * Creates the initial ADMIN user securely from environment variables.
 * Usage: ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=... npm run admin:bootstrap
 */
async function main() {
  const parsed = bootstrapSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error(
      'Invalid admin bootstrap environment variables:',
      parsed.error.flatten().fieldErrors
    );
    process.exit(1);
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } });
  if (existing) {
    console.log(`Admin account for ${ADMIN_EMAIL} already exists (role=${existing.role}).`);
    return;
  }

  const passwordHash = await hashPassword(ADMIN_PASSWORD);
  await prisma.user.create({
    data: {
      email: ADMIN_EMAIL,
      passwordHash,
      fullName: ADMIN_NAME,
      role: 'ADMIN',
      status: 'ACTIVE',
      preferredLocale: 'en',
    },
  });

  console.log(`Created initial ADMIN account for ${ADMIN_EMAIL}.`);
}

main()
  .catch((err) => {
    console.error('Admin bootstrap failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
