import request from 'supertest';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { driverRepository } from '../src/modules/drivers/drivers.repository.js';
import { journeyService } from '../src/modules/journeys/journeys.service.js';
import { adminService } from '../src/modules/admin/admin.service.js';
import { translateMessageText } from '../src/modules/messages/translation.service.js';
import { signAuthToken } from '../src/utils/jwt.js';

describe('Backend domain validation, RBAC, and business rules', () => {
  const app = createApp();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces RBAC on driver and admin routes', async () => {
    const passengerToken = signAuthToken({
      sub: '11111111-1111-1111-1111-111111111111',
      role: 'PASSENGER',
      email: 'passenger@ines.ac.rw',
    });

    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
      id: '11111111-1111-1111-1111-111111111111',
      email: 'passenger@ines.ac.rw',
      role: 'PASSENGER',
      status: 'ACTIVE',
    } as never);

    const driverRes = await request(app)
      .get('/api/driver/vehicles')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(driverRes.status).toBe(403);
    expect(driverRes.body.error.code).toBe('FORBIDDEN');

    const adminRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects suspended users even with a valid JWT', async () => {
    const token = signAuthToken({
      sub: '22222222-2222-2222-2222-222222222222',
      role: 'DRIVER',
      email: 'suspended@ines.ac.rw',
    });

    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
      id: '22222222-2222-2222-2222-222222222222',
      email: 'suspended@ines.ac.rw',
      role: 'DRIVER',
      status: 'SUSPENDED',
    } as never);

    const res = await request(app)
      .get('/api/driver/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
  });

  it('prevents journey publishing with past departure or seats exceeding vehicle capacity', async () => {
    vi.spyOn(driverRepository, 'findProfileByUserId').mockResolvedValue({
      id: 'dp-1',
      userId: 'u-1',
    } as never);

    vi.spyOn(driverRepository, 'findVehicleById').mockResolvedValue({
      id: 'veh-1',
      driverProfileId: 'dp-1',
      seatCapacity: 4,
      isActive: true,
    } as never);

    await expect(
      journeyService.create('u-1', {
        vehicleId: 'veh-1',
        originName: 'INES-Ruhengeri',
        originLat: -1.4998,
        originLng: 29.6088,
        destinationName: 'Kigali Nyabugogo',
        destinationLat: -1.9397,
        destinationLng: 30.0445,
        pickupDescription: 'Main Gate',
        pickupRadiusKm: 5,
        isFlexibleDeparture: false,
        departureAt: new Date(Date.now() + 3600_000).toISOString(),
        totalSeats: 6,
        pricePerSeatRwf: 3000,
      })
    ).rejects.toThrow(/cannot exceed vehicle capacity/);

    await expect(
      journeyService.create('u-1', {
        vehicleId: 'veh-1',
        originName: 'INES-Ruhengeri',
        originLat: -1.4998,
        originLng: 29.6088,
        destinationName: 'Kigali Nyabugogo',
        destinationLat: -1.9397,
        destinationLng: 30.0445,
        pickupDescription: 'Main Gate',
        pickupRadiusKm: 5,
        isFlexibleDeparture: false,
        departureAt: new Date(Date.now() - 3600_000).toISOString(),
        totalSeats: 3,
        pricePerSeatRwf: 3000,
      })
    ).rejects.toThrow(/must be in the future/);
  });

  it('translates Kinyarwanda and Arabic ride messages via Understand service', async () => {
    const rwToEn = await translateMessageText('Muraho, ndi ku irembo, ndagutegereje', 'rw', 'en');
    expect(rwToEn.detectedSourceLocale).toBe('rw');
    expect(rwToEn.translatedText.toLowerCase()).toContain('gate');

    const arToEn = await translateMessageText('أين أنت؟ أنا عند البوابة', 'ar', 'en');
    expect(arToEn.detectedSourceLocale).toBe('ar');
    expect(arToEn.translatedText.toLowerCase()).toContain('where are you');
  });

  it('prevents admin from suspending or deactivating their own account', async () => {
    await expect(adminService.updateUserStatus('admin-1', 'admin-1', 'SUSPENDED')).rejects.toThrow(
      /cannot suspend or deactivate your own/
    );
  });

  it('validates booking request payloads on POST /api/bookings', async () => {
    const token = signAuthToken({
      sub: '33333333-3333-3333-3333-333333333333',
      role: 'PASSENGER',
      email: 'p@ines.ac.rw',
    });

    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
      id: '33333333-3333-3333-3333-333333333333',
      email: 'p@ines.ac.rw',
      role: 'PASSENGER',
      status: 'ACTIVE',
    } as never);

    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({ journeyId: 'not-a-uuid', seatsRequested: -1 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
