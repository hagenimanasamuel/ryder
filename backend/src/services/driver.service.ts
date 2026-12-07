import { driverRepository } from '../repositories/driver.repository.js';
import { AppError } from '../utils/appError.js';
import type {
  CreateVehicleInput,
  SubmitVerificationInput,
  UpdateVehicleInput,
  UpsertDriverProfileInput,
} from '../validators/driver.validator.js';

export const driverService = {
  async getProfile(userId: string) {
    return driverRepository.findProfileByUserId(userId);
  },

  async upsertProfile(userId: string, input: UpsertDriverProfileInput) {
    return driverRepository.upsertProfile(userId, input);
  },

  async submitVerification(userId: string, input: SubmitVerificationInput) {
    const profile = await driverRepository.findProfileByUserId(userId);
    if (!profile) {
      throw new AppError(
        400,
        'DRIVER_PROFILE_REQUIRED',
        'Complete your driver profile before requesting verification'
      );
    }

    if (profile.verificationStatus === 'VERIFIED') {
      throw new AppError(400, 'ALREADY_VERIFIED', 'Your driver profile is already verified');
    }

    return driverRepository.submitVerification(profile.id, input.submittedNotes);
  },

  async listVehicles(userId: string) {
    const profile = await driverRepository.findProfileByUserId(userId);
    if (!profile) {
      return [];
    }
    return driverRepository.listVehicles(profile.id);
  },

  async addVehicle(userId: string, input: CreateVehicleInput) {
    const profile = await driverRepository.findProfileByUserId(userId);
    if (!profile) {
      throw new AppError(
        400,
        'DRIVER_PROFILE_REQUIRED',
        'Complete your driver profile before adding a vehicle'
      );
    }

    const existingPlate = await driverRepository.findVehicleByPlate(input.plateNumber);
    if (existingPlate) {
      throw new AppError(409, 'PLATE_EXISTS', 'A vehicle with this plate number is already registered');
    }

    return driverRepository.createVehicle(profile.id, input);
  },

  async updateVehicle(userId: string, vehicleId: string, input: UpdateVehicleInput) {
    const profile = await driverRepository.findProfileByUserId(userId);
    if (!profile) {
      throw new AppError(404, 'DRIVER_PROFILE_NOT_FOUND', 'Driver profile not found');
    }

    const vehicle = await driverRepository.findVehicleById(vehicleId);
    if (!vehicle || vehicle.driverProfileId !== profile.id) {
      throw new AppError(404, 'VEHICLE_NOT_FOUND', 'Vehicle not found');
    }

    if (input.plateNumber && input.plateNumber !== vehicle.plateNumber) {
      const existingPlate = await driverRepository.findVehicleByPlate(input.plateNumber);
      if (existingPlate) {
        throw new AppError(
          409,
          'PLATE_EXISTS',
          'A vehicle with this plate number is already registered'
        );
      }
    }

    return driverRepository.updateVehicle(vehicleId, input);
  },
};
