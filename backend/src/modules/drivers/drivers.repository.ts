import { prisma } from '../../config/database.js';
import type {
  CreateVehicleInput,
  UpdateVehicleInput,
  UpsertDriverProfileInput,
} from './drivers.dto.js';

export const driverRepository = {
  findProfileByUserId(userId: string) {
    return prisma.driverProfile.findUnique({
      where: { userId },
      include: {
        vehicles: {
          orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
        },
        verifications: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });
  },

  upsertProfile(userId: string, input: UpsertDriverProfileInput) {
    const licenseExpiry = new Date(`${input.licenseExpiry}T00:00:00.000Z`);
    return prisma.driverProfile.upsert({
      where: { userId },
      create: {
        userId,
        licenseNumber: input.licenseNumber,
        licenseExpiry,
        nationalIdLast4: input.nationalIdLast4 || null,
        bio: input.bio ?? null,
        languagesSpoken: input.languagesSpoken,
        verificationStatus: 'UNVERIFIED',
      },
      update: {
        licenseNumber: input.licenseNumber,
        licenseExpiry,
        nationalIdLast4: input.nationalIdLast4 || null,
        bio: input.bio ?? null,
        languagesSpoken: input.languagesSpoken,
      },
      include: {
        vehicles: true,
        verifications: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });
  },

  async submitVerification(driverProfileId: string, submittedNotes?: string | null) {
    return prisma.$transaction(async (tx) => {
      const verification = await tx.driverVerification.create({
        data: {
          driverProfileId,
          status: 'PENDING',
          submittedNotes: submittedNotes ?? null,
        },
      });

      const profile = await tx.driverProfile.update({
        where: { id: driverProfileId },
        data: {
          verificationStatus: 'PENDING',
          verifiedAt: null,
        },
      });

      return { profile, verification };
    });
  },

  listVehicles(driverProfileId: string) {
    return prisma.vehicle.findMany({
      where: { driverProfileId },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
  },

  findVehicleById(vehicleId: string) {
    return prisma.vehicle.findUnique({ where: { id: vehicleId } });
  },

  findVehicleByPlate(plateNumber: string) {
    return prisma.vehicle.findUnique({ where: { plateNumber } });
  },

  createVehicle(driverProfileId: string, input: CreateVehicleInput) {
    return prisma.vehicle.create({
      data: {
        driverProfileId,
        make: input.make,
        model: input.model,
        year: input.year,
        color: input.color,
        plateNumber: input.plateNumber,
        seatCapacity: input.seatCapacity,
        photoUrls: input.photoUrls ?? [],
      },
    });
  },

  updateVehicle(vehicleId: string, input: UpdateVehicleInput) {
    return prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        ...(input.make !== undefined ? { make: input.make } : {}),
        ...(input.model !== undefined ? { model: input.model } : {}),
        ...(input.year !== undefined ? { year: input.year } : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
        ...(input.plateNumber !== undefined ? { plateNumber: input.plateNumber } : {}),
        ...(input.seatCapacity !== undefined ? { seatCapacity: input.seatCapacity } : {}),
        ...(input.photoUrls !== undefined ? { photoUrls: input.photoUrls } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  },
};
