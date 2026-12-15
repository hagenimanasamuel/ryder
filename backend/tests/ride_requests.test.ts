import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('Passenger ride requests and driver client matching', () => {
  const app = createApp();

  it('allows passengers to post a ride request, drivers to discover open clients, and matches on trip publish', async () => {
    const suffix = randomUUID().slice(0, 8);

    // 1. Register passenger
    const passengerReg = await request(app)
      .post('/api/auth/register')
      .send({
        email: `req-pass-${suffix}@ryder.rw`,
        password: 'Password123!',
        fullName: 'Client Passenger',
        phone: '+250788311111',
        role: 'PASSENGER',
        preferredLocale: 'en',
      });
    expect(passengerReg.status).toBe(201);
    const passengerToken = passengerReg.body.data.token as string;
    expect(passengerToken).toBeTruthy();

    // 2. Passenger creates a ride request
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const createReqRes = await request(app)
      .post('/api/ride-requests')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        originName: 'Kigali Kimironko',
        originLat: -1.9347,
        originLng: 30.1257,
        destinationName: 'Musanze Town Center',
        destinationLat: -1.4983,
        destinationLng: 29.6349,
        travelDate: tomorrow,
        preferredTimeWindow: 'Morning (06:00 - 10:00)',
        seatsNeeded: 2,
        maxPricePerSeatRwf: 1500,
        notes: 'Near Kimironko market',
      });
    expect(createReqRes.status).toBe(201);
    const rideRequestId = createReqRes.body.data.rideRequest.id as string;

    // 3. Public / driver discovery feed lists the open client request
    const openListRes = await request(app).get('/api/ride-requests?destination=Musanze');
    expect(openListRes.status).toBe(200);
    expect(
      openListRes.body.data.rideRequests.some((r: { id: string }) => r.id === rideRequestId)
    ).toBe(true);

    // 4. Register driver, save profile, add vehicle, and publish matching trip with fulfillRequestId
    const driverReg = await request(app)
      .post('/api/auth/register')
      .send({
        email: `req-drv-${suffix}@ryder.rw`,
        password: 'Password123!',
        fullName: 'Matching Driver',
        phone: '+250788322222',
        role: 'DRIVER',
        preferredLocale: 'en',
      });
    expect(driverReg.status).toBe(201);
    const driverToken = driverReg.body.data.token as string;

    await request(app)
      .put('/api/driver/profile')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        licenseNumber: `RW-DL-${suffix}`,
        licenseExpiry: '2029-12-31',
        languagesSpoken: ['en', 'rw'],
      })
      .expect(200);

    const vehRes = await request(app)
      .post('/api/driver/vehicles')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        make: 'Toyota',
        model: 'RAV4',
        year: 2021,
        color: 'White',
        plateNumber: `RAA ${suffix.slice(0, 3).toUpperCase()} Z`,
        seatCapacity: 4,
      });
    expect(vehRes.status).toBe(201);
    const vehicleId = vehRes.body.data.vehicle.id as string;

    const publishRes = await request(app)
      .post('/api/journeys')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        vehicleId,
        originName: 'Kigali Kimironko',
        originLat: -1.9347,
        originLng: 30.1257,
        destinationName: 'Musanze Town Center',
        destinationLat: -1.4983,
        destinationLng: 29.6349,
        isFlexibleDeparture: true,
        instantBook: true,
        totalSeats: 3,
        pricePerSeatRwf: 1500,
        fulfillRequestId: rideRequestId,
      });
    expect(publishRes.status).toBe(201);
    const journeyId = publishRes.body.data.journey.id as string;

    // 5. Passenger's /api/ride-requests/me now shows MATCHED with matchedJourneyId!
    const mineRes = await request(app)
      .get('/api/ride-requests/me')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(mineRes.status).toBe(200);
    const matched = mineRes.body.data.rideRequests.find(
      (r: { id: string }) => r.id === rideRequestId
    );
    expect(matched.status).toBe('MATCHED');
    expect(matched.matchedJourneyId).toBe(journeyId);
  });
});
