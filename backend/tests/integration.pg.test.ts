import 'dotenv/config';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { seedReferenceLocations } from '../prisma/seed.js';
import { hashPassword } from '../src/utils/password.js';

const hasDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDatabase)('Live PostgreSQL end-to-end & concurrency integration', () => {
  const app = createApp();
  const suffix = `${Date.now()}`;
  const driverEmail = `driver.${suffix}@ryder.test`;
  const passenger1Email = `p1.${suffix}@ryder.test`;
  const passenger2Email = `p2.${suffix}@ryder.test`;
  const adminEmail = `admin.${suffix}@ryder.test`;
  const plate = `RAE${suffix.slice(-4)}Z`;

  let driverCookie = '';
  let p1Cookie = '';
  let p2Cookie = '';
  let adminCookie = '';
  let driverUserId = '';
  let p1UserId = '';
  let p2UserId = '';
  let adminUserId = '';
  let vehicleId = '';
  let journeyId = '';

  beforeAll(async () => {
    await seedReferenceLocations(prisma);

    // Create test admin directly for integration verification
    const adminPasswordHash = await hashPassword('AdminStrongPass123!');
    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: adminPasswordHash,
        fullName: 'Integration Admin',
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });
    adminUserId = adminUser.id;
  });

  afterAll(async () => {
    const userIds = [driverUserId, p1UserId, p2UserId, adminUserId].filter(Boolean);
    if (journeyId) {
      await prisma.booking.deleteMany({ where: { journeyId } });
      await prisma.journey.deleteMany({ where: { id: journeyId } });
    }
    if (vehicleId) {
      await prisma.vehicle.deleteMany({ where: { id: vehicleId } });
    }
    if (userIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
  });

  it('completes full driver verification, journey publishing, ride discovery, and concurrent booking protection', async () => {
    // 1. Register driver and two passengers
    const drvReg = await request(app).post('/api/auth/register').send({
      email: driverEmail,
      password: 'DriverPass123!',
      fullName: 'Jean Bosco Driver',
      role: 'DRIVER',
      preferredLocale: 'rw',
    });
    expect(drvReg.status).toBe(201);
    driverUserId = drvReg.body.data.user.id;
    driverCookie = drvReg.headers['set-cookie'][0];

    const p1Reg = await request(app).post('/api/auth/register').send({
      email: passenger1Email,
      password: 'PassengerPass123!',
      fullName: 'Amina Student',
      role: 'PASSENGER',
      preferredLocale: 'en',
    });
    expect(p1Reg.status).toBe(201);
    p1UserId = p1Reg.body.data.user.id;
    p1Cookie = p1Reg.headers['set-cookie'][0];

    const p2Reg = await request(app).post('/api/auth/register').send({
      email: passenger2Email,
      password: 'PassengerPass123!',
      fullName: 'Omar Student',
      role: 'PASSENGER',
      preferredLocale: 'ar',
    });
    expect(p2Reg.status).toBe(201);
    p2UserId = p2Reg.body.data.user.id;
    p2Cookie = p2Reg.headers['set-cookie'][0];

    // 2. Admin logs in
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: adminEmail,
      password: 'AdminStrongPass123!',
    });
    expect(adminLogin.status).toBe(200);
    adminCookie = adminLogin.headers['set-cookie'][0];

    // 3. Driver completes profile and submits verification
    const profRes = await request(app)
      .put('/api/driver/profile')
      .set('Cookie', driverCookie)
      .send({
        licenseNumber: `DL-${suffix}`,
        licenseExpiry: '2029-12-31',
        nationalIdLast4: '4321',
        languagesSpoken: ['en', 'rw'],
        bio: 'Daily Musanze to Kigali commuter',
      });
    expect(profRes.status).toBe(200);
    const driverProfileId = profRes.body.data.driverProfile.id;
    expect(profRes.body.data.driverProfile.verificationStatus).toBe('UNVERIFIED');

    const verSubmit = await request(app)
      .post('/api/driver/verification')
      .set('Cookie', driverCookie)
      .send({ submittedNotes: 'License attached for review' });
    expect(verSubmit.status).toBe(201);

    // 4. Admin approves driver verification
    const approveRes = await request(app)
      .post(`/api/admin/verifications/${driverProfileId}/review`)
      .set('Cookie', adminCookie)
      .send({ decision: 'APPROVE', reviewNotes: 'Verified valid license' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.profile.verificationStatus).toBe('VERIFIED');

    // 5. Driver adds vehicle
    const vehRes = await request(app)
      .post('/api/driver/vehicles')
      .set('Cookie', driverCookie)
      .send({
        make: 'Toyota',
        model: 'Corolla',
        year: 2019,
        color: 'White',
        plateNumber: plate,
        seatCapacity: 4,
      });
    expect(vehRes.status).toBe(201);
    vehicleId = vehRes.body.data.vehicle.id;

    // 6. Fetch seeded INES-Ruhengeri and Kigali Nyabugogo locations
    const locRes = await request(app).get('/api/locations');
    expect(locRes.status).toBe(200);
    const locations = locRes.body.data.locations as Array<{ id: string; slug: string }>;
    const ines = locations.find((l) => l.slug === 'ines-ruhengeri');
    const kigali = locations.find((l) => l.slug === 'kigali-nyabugogo');
    expect(ines).toBeTruthy();
    expect(kigali).toBeTruthy();

    // 7. Driver publishes a flexible 3-seat trip (no fixed date/time, optional pickup description, 8 km range)
    const jrnRes = await request(app)
      .post('/api/journeys')
      .set('Cookie', driverCookie)
      .send({
        vehicleId,
        originLocationId: ines!.id,
        destinationLocationId: kigali!.id,
        areaName: 'Musanze Sub',
        pickupRadiusKm: 8,
        isFlexibleDeparture: true,
        totalSeats: 3,
        pricePerSeatRwf: 3500,
      });
    expect(jrnRes.status).toBe(201);
    expect(jrnRes.body.data.journey.departureAt).toBeNull();
    expect(jrnRes.body.data.journey.pickupRadiusKm).toBe(8);
    journeyId = jrnRes.body.data.journey.id;

    // 7b. Passenger cannot message the driver before booking the ride
    const earlyMsgRes = await request(app)
      .post('/api/messages')
      .set('Cookie', p1Cookie)
      .send({
        journeyId,
        body: 'Muraho, ndi ku irembo',
      });
    expect(earlyMsgRes.status).toBe(403);
    expect(earlyMsgRes.body.error.code).toBe('BOOKING_REQUIRED');

    // 8. Public ride discovery finds the journey
    const searchRes = await request(app).get('/api/journeys?destination=Kigali');
    expect(searchRes.status).toBe(200);
    const found = (searchRes.body.data.journeys as Array<{ id: string }>).find(
      (j) => j.id === journeyId
    );
    expect(found).toBeTruthy();

    // 9. Driver cannot book their own journey
    const selfBookRes = await request(app)
      .post('/api/bookings')
      .set('Cookie', driverCookie)
      .send({ journeyId, seatsRequested: 1 });
    expect(selfBookRes.status).toBe(400);
    expect(selfBookRes.body.error.code).toBe('CANNOT_BOOK_OWN_JOURNEY');

    // 10. Two passengers each request 2 seats (total 4 > 3 available)
    const b1Res = await request(app)
      .post('/api/bookings')
      .set('Cookie', p1Cookie)
      .send({ journeyId, seatsRequested: 2, pickupNote: 'Near gate' });
    expect(b1Res.status).toBe(201);
    const booking1Id = b1Res.body.data.booking.id;

    // 10b. After booking, the passenger sends a Kinyarwanda message and the driver uses Understand
    const msgRes = await request(app)
      .post('/api/messages')
      .set('Cookie', p1Cookie)
      .send({
        journeyId,
        body: 'Muraho, ndi ku irembo',
        sourceLocale: 'rw',
      });
    expect(msgRes.status).toBe(201);
    const messageId = msgRes.body.data.message.id;

    const understandRes = await request(app)
      .post(`/api/messages/${messageId}/understand`)
      .set('Cookie', driverCookie)
      .send({ targetLocale: 'en' });
    expect(understandRes.status).toBe(200);
    expect(understandRes.body.data.translation.translatedText.toLowerCase()).toContain('gate');

    const b2Res = await request(app)
      .post('/api/bookings')
      .set('Cookie', p2Cookie)
      .send({ journeyId, seatsRequested: 2 });
    expect(b2Res.status).toBe(201);
    const booking2Id = b2Res.body.data.booking.id;

    // 11. Driver concurrently attempts to ACCEPT both 2-seat requests on a 3-seat journey
    const [acc1, acc2] = await Promise.all([
      request(app)
        .post(`/api/bookings/${booking1Id}/respond`)
        .set('Cookie', driverCookie)
        .send({ action: 'ACCEPT' }),
      request(app)
        .post(`/api/bookings/${booking2Id}/respond`)
        .set('Cookie', driverCookie)
        .send({ action: 'ACCEPT' }),
    ]);

    const statuses = [acc1.status, acc2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const confirmedBookingId = acc1.status === 200 ? booking1Id : booking2Id;
    const afterAccept = await request(app).get(`/api/journeys/${journeyId}`);
    expect(afterAccept.body.data.journey.availableSeats).toBe(1);

    // 12. Cancelling the confirmed booking restores the 2 seats back to 3
    const winnerCookie = confirmedBookingId === booking1Id ? p1Cookie : p2Cookie;
    const cancelRes = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/cancel`)
      .set('Cookie', winnerCookie)
      .send({ reason: 'Schedule changed' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('CANCELLED');

    const afterCancel = await request(app).get(`/api/journeys/${journeyId}`);
    expect(afterCancel.body.data.journey.availableSeats).toBe(3);
  });
});
