import 'dotenv/config';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { seedReferenceLocations } from '../prisma/seed.js';
import { bookingService } from '../src/modules/bookings/bookings.service.js';
import {
  calculateSegmentPricePerSeatRwf,
  calculateWithdrawalDeductions,
} from '../src/utils/finance.js';
import { hashPassword } from '../src/utils/password.js';

describe('Finance & segment calculation unit logic', () => {
  it('calculates 5% processing fee + 5% Ryder commission = 10% total on withdrawal without double deduction', () => {
    const res = calculateWithdrawalDeductions(10_000);
    expect(res.grossAmountRwf).toBe(10_000);
    expect(res.processingFeeRwf).toBe(500);
    expect(res.ryderCommissionRwf).toBe(500);
    expect(res.totalDeductionsRwf).toBe(1_000);
    expect(res.netPayoutRwf).toBe(9_000);
  });

  it('reduces per-seat fare proportionally for shorter en-route segments like Rulindo to Shyorongi', () => {
    // Full Musanze (-1.50, 29.63) -> Kigali (-1.94, 30.06) at 4000 RWF
    const segmentFare = calculateSegmentPricePerSeatRwf({
      basePricePerSeatRwf: 4000,
      originLat: -1.5,
      originLng: 29.63,
      destinationLat: -1.94,
      destinationLng: 30.06,
      pickupLat: -1.73,
      pickupLng: 29.88,
      dropoffLat: -1.86,
      dropoffLng: 29.98,
    });
    expect(segmentFare).toBeLessThan(4000);
    expect(segmentFare).toBeGreaterThanOrEqual(1200);
  });
});

const hasDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDatabase)('Ride tracking, geofence completion, escrow wallet & admin financials', () => {
  const app = createApp();
  const suffix = `fl-${Date.now()}`;
  const driverEmail = `driver.${suffix}@ryder.test`;
  const otherDriverEmail = `otherdrv.${suffix}@ryder.test`;
  const p1Email = `p1.${suffix}@ryder.test`;
  const p2Email = `p2.${suffix}@ryder.test`;
  const adminEmail = `admin.${suffix}@ryder.test`;

  let driverCookie = '';
  let otherDriverCookie = '';
  let p1Cookie = '';
  let p2Cookie = '';
  let adminCookie = '';

  let driverUserId = '';
  let otherDriverUserId = '';
  let p1UserId = '';
  let p2UserId = '';
  let adminUserId = '';
  let driverProfileId = '';
  let vehicleId = '';
  let journeyId = '';

  beforeAll(async () => {
    await seedReferenceLocations(prisma);
    const adminHash = await hashPassword('AdminStrongPass123!');
    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: adminHash,
        fullName: 'Financial Admin',
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });
    adminUserId = adminUser.id;
  });

  afterAll(async () => {
    const userIds = [driverUserId, otherDriverUserId, p1UserId, p2UserId, adminUserId].filter(Boolean);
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

  it('executes full trip lifecycle, geofencing, idempotency, dispute, auto-completion, withdrawal, and en-route re-booking', async () => {
    const drvReg = await request(app).post('/api/auth/register').send({
      email: driverEmail,
      password: 'DriverPass123!',
      fullName: 'Escrow Driver',
      role: 'DRIVER',
      preferredLocale: 'en',
    });
    expect(drvReg.status).toBe(201);
    driverUserId = drvReg.body.data.user.id;
    driverCookie = drvReg.headers['set-cookie'][0];

    const otherReg = await request(app).post('/api/auth/register').send({
      email: otherDriverEmail,
      password: 'DriverPass123!',
      fullName: 'Other Driver',
      role: 'DRIVER',
      preferredLocale: 'en',
    });
    expect(otherReg.status).toBe(201);
    otherDriverUserId = otherReg.body.data.user.id;
    otherDriverCookie = otherReg.headers['set-cookie'][0];

    const p1Reg = await request(app).post('/api/auth/register').send({
      email: p1Email,
      password: 'PassengerPass123!',
      fullName: 'Passenger One',
      role: 'PASSENGER',
      preferredLocale: 'en',
    });
    p1UserId = p1Reg.body.data.user.id;
    p1Cookie = p1Reg.headers['set-cookie'][0];

    const p2Reg = await request(app).post('/api/auth/register').send({
      email: p2Email,
      password: 'PassengerPass123!',
      fullName: 'Passenger Two',
      role: 'PASSENGER',
      preferredLocale: 'en',
    });
    p2UserId = p2Reg.body.data.user.id;
    p2Cookie = p2Reg.headers['set-cookie'][0];

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: adminEmail,
      password: 'AdminStrongPass123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const profRes = await request(app)
      .put('/api/driver/profile')
      .set('Cookie', driverCookie)
      .send({
        licenseNumber: `DL-${suffix}`,
        licenseExpiry: '2030-01-01',
        languagesSpoken: ['en', 'rw'],
      });
    driverProfileId = profRes.body.data.driverProfile.id;

    await request(app)
      .post(`/api/admin/verifications/${driverProfileId}/review`)
      .set('Cookie', adminCookie)
      .send({ decision: 'APPROVE' });

    const vehRes = await request(app)
      .post('/api/driver/vehicles')
      .set('Cookie', driverCookie)
      .send({
        make: 'Toyota',
        model: 'RAV4',
        year: 2020,
        color: 'Silver',
        plateNumber: `RFL${Date.now().toString().slice(-4)}A`,
        seatCapacity: 4,
      });
    vehicleId = vehRes.body.data.vehicle.id;

    const locRes = await request(app).get('/api/locations');
    const locations = locRes.body.data.locations as Array<{
      id: string;
      slug: string;
      latitude: number;
      longitude: number;
    }>;
    const musanze = locations.find((l) => l.slug === 'ines-ruhengeri')!;
    const kigali = locations.find((l) => l.slug === 'kigali-nyabugogo')!;

    const jrnRes = await request(app)
      .post('/api/journeys')
      .set('Cookie', driverCookie)
      .send({
        vehicleId,
        originLocationId: musanze.id,
        destinationLocationId: kigali.id,
        areaName: 'Musanze to Kigali Corridor',
        pickupRadiusKm: 8,
        isFlexibleDeparture: true,
        acceptsEnRoutePickups: true,
        totalSeats: 2,
        pricePerSeatRwf: 5000,
      });
    expect(jrnRes.status).toBe(201);
    journeyId = jrnRes.body.data.journey.id;

    // Booking 1: Passenger 1 gets dropped off en route at Rulindo (-1.735, 29.885)
    const b1Res = await request(app)
      .post('/api/bookings')
      .set('Cookie', p1Cookie)
      .send({
        journeyId,
        seatsRequested: 2,
        paymentMethod: 'MOMO',
        passengerDropoffLat: -1.735,
        passengerDropoffLng: 29.885,
        passengerDropoffName: 'Rulindo Base',
      });
    expect(b1Res.status).toBe(201);
    const b1 = b1Res.body.data.booking;
    expect(b1.receiptNumber).toMatch(/^RYD-/);
    expect(b1.paymentStatus).toBe('HELD');
    expect(b1.totalPriceRwf).toBeLessThan(10000); // Segment fare discount applied!

    const acc1 = await request(app)
      .post(`/api/bookings/${b1.id}/respond`)
      .set('Cookie', driverCookie)
      .send({ action: 'ACCEPT' });
    expect(acc1.status).toBe(200);
    expect(acc1.body.data.booking.status).toBe('CONFIRMED');

    // Wallet pending hold reflects accepted booking
    const wPendingRes = await request(app).get('/api/driver/wallet').set('Cookie', driverCookie);
    expect(wPendingRes.status).toBe(200);
    expect(wPendingRes.body.data.wallet.pendingBalanceRwf).toBe(b1.totalPriceRwf);
    expect(wPendingRes.body.data.wallet.availableBalanceRwf).toBe(0);

    // GPS location ping rejected BEFORE ride starts
    const preStartGps = await request(app)
      .post(`/api/bookings/${b1.id}/location`)
      .set('Cookie', p1Cookie)
      .send({ lat: -1.735, lng: 29.885, accuracyM: 10 });
    expect(preStartGps.status).toBe(400);
    expect(preStartGps.body.error.code).toBe('RIDE_NOT_STARTED');

    // Other driver cannot start/complete someone else's ride
    const hijackStart = await request(app)
      .post(`/api/bookings/${b1.id}/request-start`)
      .set('Cookie', otherDriverCookie)
      .send({});
    expect(hijackStart.status).toBe(404);

    // Driver requests start -> Passenger confirms start
    const reqStart = await request(app)
      .post(`/api/bookings/${b1.id}/request-start`)
      .set('Cookie', driverCookie)
      .send({});
    expect(reqStart.status).toBe(200);
    expect(reqStart.body.data.booking.status).toBe('AWAITING_START_CONFIRMATION');

    const confStart = await request(app)
      .post(`/api/bookings/${b1.id}/confirm-start`)
      .set('Cookie', p1Cookie)
      .send({});
    expect(confStart.status).toBe(200);
    expect(confStart.body.data.booking.status).toBe('IN_PROGRESS');

    // Inaccurate GPS report near dropoff is ignored
    const badGps = await request(app)
      .post(`/api/bookings/${b1.id}/location`)
      .set('Cookie', p1Cookie)
      .send({ lat: -1.735, lng: 29.885, accuracyM: 450 });
    expect(badGps.status).toBe(200);
    expect(badGps.body.data.ignoredInaccurate).toBe(true);
    expect(badGps.body.data.arrived).toBe(false);

    // Accurate GPS within 200m geofence marks ARRIVED_AT_DESTINATION
    const goodGps = await request(app)
      .post(`/api/bookings/${b1.id}/location`)
      .set('Cookie', p1Cookie)
      .send({ lat: -1.7351, lng: 29.8851, accuracyM: 15 });
    expect(goodGps.status).toBe(200);
    expect(goodGps.body.data.arrived).toBe(true);
    expect(goodGps.body.data.booking.status).toBe('ARRIVED_AT_DESTINATION');
    expect(goodGps.body.data.booking.arrivalVerifiedByGps).toBe(true);

    // Passenger confirms completion twice (verifies idempotent release!)
    const comp1 = await request(app)
      .post(`/api/bookings/${b1.id}/passenger-complete`)
      .set('Cookie', p1Cookie)
      .send({});
    expect(comp1.status).toBe(200);
    expect(comp1.body.data.booking.status).toBe('COMPLETED');
    expect(comp1.body.data.booking.paymentStatus).toBe('RELEASED');

    const comp1Dup = await request(app)
      .post(`/api/bookings/${b1.id}/passenger-complete`)
      .set('Cookie', p1Cookie)
      .send({});
    expect(comp1Dup.status).toBe(200);
    expect(comp1Dup.body.data.alreadyCompleted).toBe(true);

    const wReleasedRes = await request(app).get('/api/driver/wallet').set('Cookie', driverCookie);
    expect(wReleasedRes.body.data.wallet.pendingBalanceRwf).toBe(0);
    expect(wReleasedRes.body.data.wallet.availableBalanceRwf).toBe(b1.totalPriceRwf);

    // En-route re-booking: seats were restored while journey stayed IN_PROGRESS!
    const afterDropJrn = await request(app).get(`/api/journeys/${journeyId}`);
    expect(afterDropJrn.body.data.journey.status).toBe('IN_PROGRESS');
    expect(afterDropJrn.body.data.journey.availableSeats).toBe(2);

    // Passenger 2 joins en route for 2 seats -> Kigali
    const b2Res = await request(app)
      .post('/api/bookings')
      .set('Cookie', p2Cookie)
      .send({
        journeyId,
        seatsRequested: 2,
        paymentMethod: 'CARD',
        passengerPickupLat: -1.735,
        passengerPickupLng: 29.885,
        pickupNote: 'Waiting at Rulindo Base',
      });
    expect(b2Res.status).toBe(201);
    const b2 = b2Res.body.data.booking;

    await request(app)
      .post(`/api/bookings/${b2.id}/respond`)
      .set('Cookie', driverCookie)
      .send({ action: 'ACCEPT' });
    await request(app)
      .post(`/api/bookings/${b2.id}/request-start`)
      .set('Cookie', driverCookie)
      .send({});
    await request(app)
      .post(`/api/bookings/${b2.id}/confirm-start`)
      .set('Cookie', p2Cookie)
      .send({});

    // Driver completes with manual fallback (passenger phone off / no GPS) -> 15 min timer starts
    const drvComp = await request(app)
      .post(`/api/bookings/${b2.id}/driver-complete`)
      .set('Cookie', driverCookie)
      .send({ manualFallback: true });
    expect(drvComp.status).toBe(200);
    expect(drvComp.body.data.booking.status).toBe('AWAITING_COMPLETION_CONFIRMATION');
    expect(drvComp.body.data.booking.manualFallbackUsed).toBe(true);

    // Not yet expired -> processAutoCompletions does nothing
    const earlySweep = await bookingService.processAutoCompletions(new Date());
    expect(earlySweep.find((x) => x.id === b2.id)).toBeUndefined();

    // After 16 minutes -> processAutoCompletions finalizes b2 and releases payment
    const afterGrace = new Date(Date.now() + 16 * 60 * 1000);
    const expiredSweep = await bookingService.processAutoCompletions(afterGrace);
    const autoDone = expiredSweep.find((x) => x.id === b2.id);
    expect(autoDone).toBeTruthy();
    expect(autoDone!.status).toBe('COMPLETED');
    expect(autoDone!.completedBy).toBe('AUTO_GRACE_TIMEOUT');

    // Driver requests withdrawal of full available balance
    const wAfterAuto = await request(app).get('/api/driver/wallet').set('Cookie', driverCookie);
    const grossAvail = wAfterAuto.body.data.wallet.availableBalanceRwf;
    expect(grossAvail).toBe(b1.totalPriceRwf + b2.totalPriceRwf);

    const wdRes = await request(app)
      .post('/api/driver/wallet/withdraw')
      .set('Cookie', driverCookie)
      .send({
        grossAmountRwf: grossAvail,
        payoutMethod: 'MOMO',
        payoutDestination: '0788000111',
      });
    expect(wdRes.status).toBe(201);
    const wd = wdRes.body.data.withdrawal;
    const expectedBreakdown = calculateWithdrawalDeductions(grossAvail);
    expect(wd.processingFeeRwf).toBe(expectedBreakdown.processingFeeRwf);
    expect(wd.ryderCommissionRwf).toBe(expectedBreakdown.ryderCommissionRwf);
    expect(wd.netPayoutRwf).toBe(expectedBreakdown.netPayoutRwf);

    // Admin inspects financials and marks withdrawal PAID
    const adminFin = await request(app).get('/api/admin/financials').set('Cookie', adminCookie);
    expect(adminFin.status).toBe(200);
    expect(adminFin.body.data.summary.grossEnteredRwf).toBeGreaterThanOrEqual(grossAvail);

    const markPaid = await request(app)
      .patch(`/api/admin/withdrawals/${wd.id}`)
      .set('Cookie', adminCookie)
      .send({ status: 'PAID', referenceCode: `MOMO-TX-${suffix}` });
    expect(markPaid.status).toBe(200);
    expect(markPaid.body.data.withdrawal.status).toBe('PAID');
  });

  it('prevents auto-completion when passenger raises a dispute and allows admin refund resolution', async () => {
    const j2Res = await request(app)
      .post('/api/journeys')
      .set('Cookie', driverCookie)
      .send({
        vehicleId,
        originLocationId: (await request(app).get('/api/locations')).body.data.locations[0].id,
        destinationLocationId: (await request(app).get('/api/locations')).body.data.locations[1].id,
        isFlexibleDeparture: true,
        totalSeats: 1,
        pricePerSeatRwf: 6000,
      });
    const j2Id = j2Res.body.data.journey.id;

    try {
      const bRes = await request(app)
        .post('/api/bookings')
        .set('Cookie', p1Cookie)
        .send({ journeyId: j2Id, seatsRequested: 1, paymentMethod: 'MOMO' });
      const bId = bRes.body.data.booking.id;

      await request(app)
        .post(`/api/bookings/${bId}/respond`)
        .set('Cookie', driverCookie)
        .send({ action: 'ACCEPT' });
      await request(app)
        .post(`/api/bookings/${bId}/request-start`)
        .set('Cookie', driverCookie)
        .send({});
      await request(app)
        .post(`/api/bookings/${bId}/confirm-start`)
        .set('Cookie', p1Cookie)
        .send({});
      await request(app)
        .post(`/api/bookings/${bId}/driver-complete`)
        .set('Cookie', driverCookie)
        .send({ manualFallback: true });

      const dispRes = await request(app)
        .post(`/api/bookings/${bId}/dispute`)
        .set('Cookie', p1Cookie)
        .send({ reason: 'Driver dropped me 4km before destination' });
      expect(dispRes.status).toBe(200);
      expect(dispRes.body.data.booking.status).toBe('DISPUTED');

      // Grace timeout expiry MUST NOT release disputed payment
      const futureSweep = await bookingService.processAutoCompletions(
        new Date(Date.now() + 30 * 60 * 1000)
      );
      expect(futureSweep.find((x) => x.id === bId)).toBeUndefined();

      // Admin refunds passenger
      const refundRes = await request(app)
        .post(`/api/admin/disputes/${bId}/resolve`)
        .set('Cookie', adminCookie)
        .send({ resolution: 'REFUND_PASSENGER', notes: 'Confirmed early dropoff distance' });
      expect(refundRes.status).toBe(200);
      expect(refundRes.body.data.booking.status).toBe('REFUNDED');
      expect(refundRes.body.data.booking.paymentStatus).toBe('REFUNDED');
    } finally {
      await prisma.booking.deleteMany({ where: { journeyId: j2Id } });
      await prisma.journey.deleteMany({ where: { id: j2Id } });
    }
  });
});
