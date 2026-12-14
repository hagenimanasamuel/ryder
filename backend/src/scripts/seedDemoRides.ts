import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import {
  RWANDA_REFERENCE_LOCATIONS,
  seedReferenceLocations,
} from '../config/referenceLocations.js';

export async function seedSampleRides(client: PrismaClient) {
  const passwordHash = await bcrypt.hash('RyderDemo123!', 10);

  const drivers = [
    {
      email: 'bosco.driver@ryder.rw',
      fullName: 'Jean Bosco Habimana',
      phone: '+250788100001',
      licenseNumber: 'RW-DL-2026-001',
      bio: 'Daily commuter between Musanze and Kigali. Punctual, clean car, smooth ride.',
      languagesSpoken: ['en', 'rw'],
      verificationStatus: 'VERIFIED' as const,
      vehicle: {
        make: 'Toyota',
        model: 'Corolla',
        year: 2020,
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
      bio: 'Clean RAV4 SUV with AC and luggage space. Instant booking enabled.',
      languagesSpoken: ['en', 'rw'],
      verificationStatus: 'VERIFIED' as const,
      vehicle: {
        make: 'Toyota',
        model: 'RAV4',
        year: 2022,
        color: 'Pearl White',
        plateNumber: 'RAF 889 C',
        seatCapacity: 4,
      },
    },
    {
      email: 'eric.driver@ryder.rw',
      fullName: 'Eric Ndayisaba',
      phone: '+250788100003',
      licenseNumber: 'RW-DL-2026-003',
      bio: 'INES alumnus driving Kigali <-> Musanze and Rubavu routes every week.',
      languagesSpoken: ['en', 'rw'],
      verificationStatus: 'VERIFIED' as const,
      vehicle: {
        make: 'Hyundai',
        model: 'Tucson',
        year: 2021,
        color: 'Midnight Blue',
        plateNumber: 'RAG 204 A',
        seatCapacity: 4,
      },
    },
    {
      email: 'claudine.driver@ryder.rw',
      fullName: 'Claudine Mukamana',
      phone: '+250788100004',
      licenseNumber: 'RW-DL-2026-004',
      bio: 'Spacious 6-seater Toyota Wish for Kigali cross-town and Huye campus trips.',
      languagesSpoken: ['en', 'rw'],
      verificationStatus: 'VERIFIED' as const,
      vehicle: {
        make: 'Toyota',
        model: 'Wish',
        year: 2019,
        color: 'Charcoal Grey',
        plateNumber: 'RAE 771 D',
        seatCapacity: 6,
      },
    },
  ];

  const locationRows = await client.location.findMany();
  const bySlug = new Map(locationRows.map((l) => [l.slug, l]));

  const driverRecords = [];
  for (const d of drivers) {
    const user = await client.user.upsert({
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

    const profile = await client.driverProfile.upsert({
      where: { userId: user.id },
      update: {
        bio: d.bio,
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

    const vehicle = await client.vehicle.upsert({
      where: { plateNumber: d.vehicle.plateNumber },
      update: {
        make: d.vehicle.make,
        model: d.vehicle.model,
        year: d.vehicle.year,
        color: d.vehicle.color,
        seatCapacity: d.vehicle.seatCapacity,
        isActive: true,
      },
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
      driverIdx: 1,
      originSlug: 'kigali-kimironko',
      destSlug: 'kigali-city-center',
      areaName: 'Kigali Kimironko',
      pickupDescription: 'Kimironko Market, Chez Lando, or Kacyiru',
      pickupRadiusKm: 6,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: true,
      instantBook: true,
      departureAt: null,
      totalSeats: 4,
      availableSeats: 3,
      pricePerSeatRwf: 200,
      description: 'Quick Kigali commuter ride (200 RWF instant-book payment demo).',
    },
    {
      driverIdx: 3,
      originSlug: 'kigali-kimironko',
      destSlug: 'kigali-nyabugogo',
      areaName: 'Kigali Kimironko',
      pickupDescription: 'Kimironko bus stop, Remera Giporoso, or Kinamba',
      pickupRadiusKm: 6,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: true,
      instantBook: true,
      departureAt: null,
      totalSeats: 5,
      availableSeats: 4,
      pricePerSeatRwf: 500,
      description: 'Cross-town Kigali ride in spacious Toyota Wish, instant confirmation.',
    },
    {
      driverIdx: 0,
      originSlug: 'ines-ruhengeri',
      destSlug: 'musanze-town',
      areaName: 'INES-Ruhengeri Campus',
      pickupDescription: 'INES Main Gate or Muhoza',
      pickupRadiusKm: 5,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: true,
      instantBook: true,
      departureAt: null,
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 500,
      description: 'Campus shuttle into Musanze Town Center, leaves right after booking.',
    },
    {
      driverIdx: 0,
      originSlug: 'ines-ruhengeri',
      destSlug: 'kigali-nyabugogo',
      areaName: 'INES-Ruhengeri Campus',
      pickupDescription: 'Main gate & Musanze-Kigali highway',
      pickupRadiusKm: 6,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      instantBook: true,
      departureAt: futureDate(1, 7, 30),
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 1500,
      description: 'Direct morning ride to Nyabugogo via Base with instant seat confirmation.',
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
      instantBook: true,
      departureAt: futureDate(1, 9, 0),
      totalSeats: 4,
      availableSeats: 3,
      pricePerSeatRwf: 2000,
      description: 'Comfortable RAV4 SUV with AC. Drop-off around CBD or Muhima.',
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
      instantBook: true,
      departureAt: futureDate(1, 14, 30),
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 1800,
      description: 'Afternoon return trip to Musanze in Hyundai Tucson.',
    },
    {
      driverIdx: 0,
      originSlug: 'kigali-nyabugogo',
      destSlug: 'ines-ruhengeri',
      areaName: 'Kigali Nyabugogo',
      pickupDescription: 'Nyabugogo Total station',
      pickupRadiusKm: 5,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      instantBook: true,
      departureAt: futureDate(1, 17, 0),
      totalSeats: 3,
      availableSeats: 2,
      pricePerSeatRwf: 1500,
      description: 'Express evening ride straight to INES-Ruhengeri.',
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
      instantBook: true,
      departureAt: futureDate(2, 8, 15),
      totalSeats: 4,
      availableSeats: 4,
      pricePerSeatRwf: 1200,
      description: 'Scenic morning drive to Lake Kivu waterfront.',
    },
    {
      driverIdx: 2,
      originSlug: 'rubavu-gisenyi',
      destSlug: 'kigali-city-center',
      areaName: 'Rubavu Waterfront',
      pickupDescription: 'Near Serena / Petite Barriere',
      pickupRadiusKm: 6,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      instantBook: true,
      departureAt: futureDate(2, 11, 0),
      totalSeats: 3,
      availableSeats: 2,
      pricePerSeatRwf: 2000,
      description: 'Rubavu to Kigali via Musanze with instant booking.',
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
      instantBook: true,
      departureAt: futureDate(2, 13, 0),
      totalSeats: 5,
      availableSeats: 4,
      pricePerSeatRwf: 2000,
      description: 'Heading to UR Huye campus, can drop off in Muhanga or Nyanza.',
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
      instantBook: true,
      departureAt: null,
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 1000,
      description: 'Flexible departure to Lake Kivu with auto-confirmation.',
    },
    {
      driverIdx: 2,
      originSlug: 'huye-ur',
      destSlug: 'kigali-kimironko',
      areaName: 'University of Rwanda - Huye',
      pickupDescription: 'UR Huye main gate or Mukoni',
      pickupRadiusKm: 5,
      acceptsEnRoutePickups: true,
      isFlexibleDeparture: false,
      instantBook: true,
      departureAt: futureDate(3, 10, 0),
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeatRwf: 1800,
      description: 'Direct ride from UR Huye to Kimironko.',
    },
  ];

  let count = 0;
  for (const item of sampleJourneys) {
    const { profile, vehicle } = driverRecords[item.driverIdx];
    const origin = bySlug.get(item.originSlug);
    const dest = bySlug.get(item.destSlug);
    if (!origin || !dest) continue;

    const existing = await client.journey.findFirst({
      where: {
        driverProfileId: profile.id,
        originLocationId: origin.id,
        destinationLocationId: dest.id,
        status: 'SCHEDULED',
      },
    });

    if (existing) {
      await client.journey.update({
        where: { id: existing.id },
        data: {
          vehicleId: vehicle.id,
          instantBook: item.instantBook,
          pricePerSeatRwf: item.pricePerSeatRwf,
          availableSeats: item.availableSeats,
          totalSeats: item.totalSeats,
          isFlexibleDeparture: item.isFlexibleDeparture,
          departureAt: item.departureAt,
          description: item.description,
        },
      });
    } else {
      await client.journey.create({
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
          instantBook: item.instantBook,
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
    }
    count += 1;
  }

  console.log(`Seeded ${count} instant-book sample journeys across Rwanda.`);

  // Seed realistic OPEN passenger ride requests so drivers see available clients
  const demoPassengers = [
    {
      email: 'nadine.client@ryder.rw',
      fullName: 'Nadine Ingabire',
      phone: '+250788200011',
    },
    {
      email: 'patrick.client@ryder.rw',
      fullName: 'Patrick Mugisha',
      phone: '+250788200012',
    },
    {
      email: 'grace.client@ryder.rw',
      fullName: 'Grace Uwase',
      phone: '+250788200013',
    },
  ];

  const passengerRecords = [];
  for (const p of demoPassengers) {
    const u = await client.user.upsert({
      where: { email: p.email },
      update: { fullName: p.fullName, phone: p.phone },
      create: {
        email: p.email,
        passwordHash,
        fullName: p.fullName,
        phone: p.phone,
        phoneVerified: true,
        role: 'PASSENGER',
      },
    });
    passengerRecords.push(u);
  }

  const sampleRequests = [
    {
      passengerIdx: 0,
      originSlug: 'ines-ruhengeri',
      destSlug: 'kigali-nyabugogo',
      travelDate: futureDate(1, 8, 0),
      preferredTimeWindow: 'Morning (06:00 - 10:00)',
      seatsNeeded: 2,
      maxPricePerSeatRwf: 1500,
      notes: '2 students with backpacks near INES main gate.',
    },
    {
      passengerIdx: 1,
      originSlug: 'kigali-kimironko',
      destSlug: 'musanze-town',
      travelDate: futureDate(1, 14, 0),
      preferredTimeWindow: 'Afternoon (14:00 - 18:00)',
      seatsNeeded: 1,
      maxPricePerSeatRwf: 1800,
      notes: 'Can meet at Kimironko bus park or Remera.',
    },
    {
      passengerIdx: 2,
      originSlug: 'kigali-city-center',
      destSlug: 'huye-ur',
      travelDate: futureDate(2, 9, 0),
      preferredTimeWindow: 'Morning (06:00 - 10:00)',
      seatsNeeded: 2,
      maxPricePerSeatRwf: 2000,
      notes: 'Heading to UR Huye campus with one small suitcase.',
    },
    {
      passengerIdx: 0,
      originSlug: 'kigali-kimironko',
      destSlug: 'kigali-city-center',
      travelDate: futureDate(0, 18, 0),
      preferredTimeWindow: 'Flexible anytime',
      seatsNeeded: 1,
      maxPricePerSeatRwf: 500,
      notes: 'Daily commute into downtown Kigali.',
    },
    {
      passengerIdx: 1,
      originSlug: 'musanze-town',
      destSlug: 'rubavu-gisenyi',
      travelDate: futureDate(2, 10, 0),
      preferredTimeWindow: 'Midday (10:00 - 14:00)',
      seatsNeeded: 3,
      maxPricePerSeatRwf: 1200,
      notes: 'Group of 3 friends going to Lake Kivu waterfront.',
    },
  ];

  let reqCount = 0;
  for (const r of sampleRequests) {
    const passenger = passengerRecords[r.passengerIdx];
    const origin = bySlug.get(r.originSlug);
    const dest = bySlug.get(r.destSlug);
    if (!origin || !dest) continue;

    const existingReq = await client.rideRequest.findFirst({
      where: {
        passengerId: passenger.id,
        originLocationId: origin.id,
        destinationLocationId: dest.id,
        status: 'OPEN',
      },
    });
    if (!existingReq) {
      await client.rideRequest.create({
        data: {
          passengerId: passenger.id,
          originLocationId: origin.id,
          destinationLocationId: dest.id,
          originName: origin.name,
          originLat: origin.latitude,
          originLng: origin.longitude,
          destinationName: dest.name,
          destinationLat: dest.latitude,
          destinationLng: dest.longitude,
          travelDate: r.travelDate,
          preferredTimeWindow: r.preferredTimeWindow,
          seatsNeeded: r.seatsNeeded,
          maxPricePerSeatRwf: r.maxPricePerSeatRwf,
          notes: r.notes,
          status: 'OPEN',
        },
      });
      reqCount += 1;
    }
  }
  console.log(`Seeded ${reqCount} open passenger ride requests.`);
}

async function runCli() {
  const client = new PrismaClient();
  try {
    await seedReferenceLocations(client);
    console.log(`Seeded ${RWANDA_REFERENCE_LOCATIONS.length} Rwanda reference locations.`);
    await seedSampleRides(client);
  } finally {
    await client.$disconnect();
  }
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('seedDemoRides.ts') ||
  process.argv[1]?.endsWith('seedDemoRides.js')
) {
  runCli().catch((err) => {
    console.error('Demo ride seeding failed:', err);
    process.exit(1);
  });
}
