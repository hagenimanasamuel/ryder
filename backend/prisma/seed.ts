import 'dotenv/config';
import { PrismaClient, LocationCategory } from '@prisma/client';

const prisma = new PrismaClient();

export const RWANDA_REFERENCE_LOCATIONS = [
  {
    name: 'INES-Ruhengeri Campus',
    slug: 'ines-ruhengeri',
    district: 'Musanze',
    category: LocationCategory.CAMPUS,
    latitude: -1.4998,
    longitude: 29.6088,
    isDefaultReference: true,
  },
  {
    name: 'Musanze Town Center',
    slug: 'musanze-town',
    district: 'Musanze',
    category: LocationCategory.TOWN,
    latitude: -1.4983,
    longitude: 29.6349,
    isDefaultReference: false,
  },
  {
    name: 'Musanze Bus Park',
    slug: 'musanze-car-park',
    district: 'Musanze',
    category: LocationCategory.PICKUP_POINT,
    latitude: -1.5008,
    longitude: 29.6358,
    isDefaultReference: false,
  },
  {
    name: 'Kigali Nyabugogo',
    slug: 'kigali-nyabugogo',
    district: 'Kigali',
    category: LocationCategory.PICKUP_POINT,
    latitude: -1.9397,
    longitude: 30.0445,
    isDefaultReference: false,
  },
  {
    name: 'Kigali City Center',
    slug: 'kigali-city-center',
    district: 'Kigali',
    category: LocationCategory.CITY,
    latitude: -1.9441,
    longitude: 30.0619,
    isDefaultReference: false,
  },
  {
    name: 'Rubavu (Gisenyi) Waterfront',
    slug: 'rubavu-gisenyi',
    district: 'Rubavu',
    category: LocationCategory.CITY,
    latitude: -1.7028,
    longitude: 29.2564,
    isDefaultReference: false,
  },
  {
    name: 'Kigali Kimironko',
    slug: 'kigali-kimironko',
    district: 'Kigali',
    category: LocationCategory.PICKUP_POINT,
    latitude: -1.9347,
    longitude: 30.1257,
    isDefaultReference: false,
  },
  {
    name: 'University of Rwanda - Huye',
    slug: 'huye-ur',
    district: 'Huye',
    category: LocationCategory.CAMPUS,
    latitude: -2.6122,
    longitude: 29.7406,
    isDefaultReference: false,
  },
] as const;

export async function seedReferenceLocations(client: PrismaClient = prisma) {
  for (const loc of RWANDA_REFERENCE_LOCATIONS) {
    await client.location.upsert({
      where: { slug: loc.slug },
      update: {
        name: loc.name,
        district: loc.district,
        category: loc.category,
        latitude: loc.latitude,
        longitude: loc.longitude,
        isDefaultReference: loc.isDefaultReference,
      },
      create: {
        name: loc.name,
        slug: loc.slug,
        district: loc.district,
        category: loc.category,
        latitude: loc.latitude,
        longitude: loc.longitude,
        isDefaultReference: loc.isDefaultReference,
      },
    });
  }
}

async function main() {
  await seedReferenceLocations(prisma);
  console.log(`Seeded ${RWANDA_REFERENCE_LOCATIONS.length} Rwanda reference locations.`);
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
