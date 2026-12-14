import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import {
  RWANDA_REFERENCE_LOCATIONS,
  seedReferenceLocations,
} from '../src/config/referenceLocations.js';
import { seedSampleRides } from '../src/scripts/seedDemoRides.js';

export { RWANDA_REFERENCE_LOCATIONS, seedReferenceLocations, seedSampleRides };

const prisma = new PrismaClient();

async function main() {
  await seedReferenceLocations(prisma);
  console.log(`Seeded ${RWANDA_REFERENCE_LOCATIONS.length} Rwanda reference locations.`);
  await seedSampleRides(prisma);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('seed.ts')) {
  main()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
