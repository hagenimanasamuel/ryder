import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import {
  RWANDA_REFERENCE_LOCATIONS,
  seedReferenceLocations,
} from '../src/config/referenceLocations.js';

export { RWANDA_REFERENCE_LOCATIONS, seedReferenceLocations };

const prisma = new PrismaClient();

async function seedSampleRides() {
  const passwordHash = await bcrypt.hash('RyderDemo123!', 10);

  const drivers = [
    {
      email: 'bosco.driver@ryder.rw',
      fullName: 'Jean Bosco Habimana',
      phone: '+250788100001',
      licenseNumber: 'RW-DL-2026-001',
      bio: 'Daily commuter between Musanze and Kigali. Punctual and smooth ride.',
      languagesSpoken: ['en', 'rw'],
      verificationStatus: 'VERIFIED' as const,
      vehicle: {
        make: 'Toyota',
        model: 'Corolla',
        year: 2019,
        color: 'Silver',
        plateNumber: 'RAE 412 B',
        seatCapacity: 4,
      },
    },
    {
      email: 'aline.driver@ryder.rw',
      fullName: 'Aline Uwimana',
      phone: '+250788100002',
      licenseNumber: 'RW-DL-2026-002',
      bio: 'Clean SUV with AC and space for luggage. Happy to pick up along the main road.',
      languagesSpoken: ['en', 'rw'],
      verificationStatus: 'VERIFIED' as const,
      vehicle: {
        make: 'Toyota',
        model: 'RAV4',
        year: 2021,
        color: 'White',
        plateNumber: 'RAF 889 C',
        seatCapacity: 4,
      },
    },
    {
      email: 'eric.driver@ryder.rw',
      fullName: 'Eric Ndayisaba',
      phone: '+250788100003',
      licenseNumber: 'RW-DL-2026-003',
      bio: 'INES alumnus driving Kigali <-> Musanze and Rubavu routes.',
      languagesSpoken: ['en', 'rw'],
      verificationStatus: 'VERIFIED' as const,
      vehicle: {
        make: 'Hyundai',
        model: 'Tucson',
        year: 2020,
        color: 'Dark Blue',
        plateNumber: 'RAG 204 A',
        seatCapacity: 4,
      },
    },
    {
      email: 'claudine.driver@ryder.rw',
      fullName: 'Claudine Mukamana',
      phone: '+250788100004',
      licenseNumber: 'RW-DL-2026-004',
      bio: 'Weekend trips between Kigali, Kimironko, and Huye.',
      languagesSpoken: ['en', 'rw'],
      verificationStatus: 'PENDING' as const,
      vehicle: {
        make: 'Kia',
        model: 'Sportage',
        year: 2018,
        color: 'Black',
        plateNumber: 'RAE 771 D',
        seatCapacity: 4,
      },
    },
  ];

  const locationRows = await prisma.location.findMany();
  const bySlug = new Map(locationRows.map((l) => [l.slug, l]));

  const driverRecords = [];
  for (const d of drivers) {
    const user = await prisma.user.upsert({
      where: { email: d.email },
      update: { fullName: d.fullName, phone: d.phone, role: 'DRIVER' },
      create: {
        email: d.email,
        passwordHash,
        fullName: d.fullName,
        phone: d.phone,
        phoneVerified: true,
        role: 'DRIVER',
      },
    });

    const profile = await prisma.driverProfile.upsert({
      where: { userId: user.id },
      update: {
        verificationStatus: d.verificationStatus,
        verifiedAt: d.verificationStatus === 'VERIFIED' ? new Date() : null,
      },
      create: {
        userId: user.id,
        licenseNumber: d.licenseNumber,
        licenseExpiry: new Date('2029-12-31'),
        bio: d.bio,
        languagesSpoken: d.languagesSpoken,
        verificationStatus: d.verificationStatus,
        verifiedAt: d.verificationStatus === 'VERIFIED' ? new Date() : null,
      },
    });

    const vehicle = await prisma.vehicle.upsert({
      where: { plateNumber: d.vehicle.plateNumber },
      update: { isActive: true },
      create: {
        driverProfileId: profile.id,
        ...d.vehicle,
      },
    });

    driverRecords.push({ profile, vehicle });
  }

  const now = new Date();
  const futureDate = (daysAhead: number, hour: number, minute: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  const sampleJourneys = [
    {
      driverIdx: 0,
      originSlug: 'ines-ruhengeri',
      destSlug: 'kigali-nyabugogo',
      areaName: 'INES-Ruhengeri Campus',
      pickupDescription: 'Main gate & Musanze-Kigali highway',
      pickupRadiusKm: 5,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      departureAt: futureDate(1, 7, 30),
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 3500,
      description: 'Direct morning ride to Nyabugogo via Base.',
    },
    {
      driverIdx: 1,
      originSlug: 'musanze-town',
      destSlug: 'kigali-city-center',
      areaName: 'Musanze Town Center',
      pickupDescription: 'Near Goico Plaza or Musanze Bus Park',
      pickupRadiusKm: 6,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      departureAt: futureDate(1, 9, 0),
      totalSeats: 4,
      availableSeats: 2,
      pricePerSeatRwf: 4000,
      description: 'Comfortable SUV with AC. Drop-off around CBD or Muhima.',
    },
    {
      driverIdx: 2,
      originSlug: 'kigali-kimironko',
      destSlug: 'musanze-town',
      areaName: 'Kigali Kimironko',
      pickupDescription: 'Kimironko Market or Remera Giporoso',
      pickupRadiusKm: 7,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      departureAt: futureDate(1, 14, 30),
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 3800,
      description: 'Afternoon return trip to Musanze.',
    },
    {
      driverIdx: 0,
      originSlug: 'kigali-nyabugogo',
      destSlug: 'ines-ruhengeri',
      areaName: 'Kigali Nyabugogo',
      pickupDescription: 'Nyabugogo Total station',
      pickupRadiusKm: 4,
      acceptsEnRoutePickups: false,
      isFlexibleDeparture: false,
      departureAt: futureDate(1, 17, 0),
      totalSeats: 3,
      availableSeats: 2,
      pricePerSeatRwf: 3500,
      description: 'Express evening ride straight to INES.',
    },
    {
      driverIdx: 1,
      originSlug: 'musanze-car-park',
      destSlug: 'rubavu-gisenyi',
      areaName: 'Musanze Bus Park',
      pickupDescription: 'Musanze main road toward Rubavu',
      pickupRadiusKm: 5,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      departureAt: futureDate(2, 8, 15),
      totalSeats: 4,
      availableSeats: 4,
      pricePerSeatRwf: 2500,
      description: 'Scenic morning drive to Lake Kivu waterfront.',
    },
    {
      driverIdx: 2,
      originSlug: 'rubavu-gisenyi',
      destSlug: 'kigali-city-center',
      areaName: 'Rubavu Waterfront',
      pickupDescription: 'Near Serena / Petite Barrière',
      pickupRadiusKm: 6,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      departureAt: futureDate(2, 11, 0),
      totalSeats: 3,
      availableSeats: 2,
      pricePerSeatRwf: 5500,
      description: 'Rubavu to Kigali via Musanze. 10 min stop in Musanze.',
    },
    {
      driverIdx: 3,
      originSlug: 'kigali-city-center',
      destSlug: 'huye-ur',
      areaName: 'Kigali City Center',
      pickupDescription: 'Downtown / CHUK / Nyabugogo junction',
      pickupRadiusKm: 6,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      departureAt: futureDate(2, 13, 0),
      totalSeats: 4,
      availableSeats: 3,
      pricePerSeatRwf: 4500,
      description: 'Heading to Huye campus, can drop off in Muhanga or Nyanza.',
    },
    {
      driverIdx: 0,
      originSlug: 'ines-ruhengeri',
      destSlug: 'rubavu-gisenyi',
      areaName: 'INES-Ruhengeri Campus',
      pickupDescription: 'Flexible pickup around Muhoza & INES',
      pickupRadiusKm: 8,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: true,
      departureAt: null,
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 2200,
      description: 'Flexible departure once 2+ seats are booked.',
    },
    {
      driverIdx: 1,
      originSlug: 'kigali-kimironko',
      destSlug: 'kigali-nyabugogo',
      areaName: 'Kigali Kimironko',
      pickupDescription: 'Kimironko, Chez Lando, or Kacyiru',
      pickupRadiusKm: 5,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: true,
      departureAt: null,
      totalSeats: 3,
      availableSeats: 2,
      pricePerSeatRwf: 1500,
      description: 'Quick cross-town Kigali ride, flexible morning/afternoon.',
    },
    {
      driverIdx: 2,
      originSlug: 'huye-ur',
      destSlug: 'kigali-kimironko',
      areaName: 'University of Rwanda - Huye',
      pickupDescription: 'UR Huye main gate or Mukoni',
      pickupRadiusKm: 5,
      acceptsEnRoutePickups: false,
      isFlexibleDeparture: false,
      departureAt: futureDate(3, 10, 0),
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 4500,
      description: 'Direct Sunday ride from Huye to Kimironko.',
    },
  ];

  let createdCount = 0;
  for (const item of sampleJourneys) {
    const { profile, vehicle } = driverRecords[item.driverIdx];
    const origin = bySlug.get(item.originSlug);
    const dest = bySlug.get(item.destSlug);
    if (!origin || !dest) continue;

    const exists = await prisma.journey.findFirst({
      where: {
        driverProfileId: profile.id,
        originLocationId: origin.id,
        destinationLocationId: dest.id,
        pricePerSeatRwf: item.pricePerSeatRwf,
        status: 'SCHEDULED',
      },
    });
    if (exists) continue;

    await prisma.journey.create({
      data: {
        driverProfileId: profile.id,
        vehicleId: vehicle.id,
        originLocationId: origin.id,
        destinationLocationId: dest.id,
        areaName: item.areaName,
        originName: origin.name,
        originLat: origin.latitude,
        originLng: origin.longitude,
        destinationName: dest.name,
        destinationLat: dest.latitude,
        destinationLng: dest.longitude,
        pickupDescription: item.pickupDescription,
        pickupRadiusKm: item.pickupRadiusKm,
        acceptsEnRoutePickups: item.acceptsEnRoutePickups,
        isFlexibleDeparture: item.isFlexibleDeparture,
        departureAt: item.departureAt,
        currentLat: origin.latitude,
        currentLng: origin.longitude,
        currentLocationName: item.areaName,
        totalSeats: item.totalSeats,
        availableSeats: item.availableSeats,
        pricePerSeatRwf: item.pricePerSeatRwf,
        description: item.description,
        status: 'SCHEDULED',
      },
    });
    createdCount += 1;
  }

  console.log(`Seeded ${createdCount} sample journeys across Rwanda.`);
}

async function main() {
  await seedReferenceLocations(prisma);
  console.log(`Seeded ${RWANDA_REFERENCE_LOCATIONS.length} Rwanda reference locations.`);
  await seedSampleRides();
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
