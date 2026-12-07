import type { NextFunction, Request, Response } from 'express';
import { driverService } from '../services/driver.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createVehicleSchema,
  submitVerificationSchema,
  updateVehicleSchema,
  upsertDriverProfileSchema,
} from '../validators/driver.validator.js';

export const driverController = {
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await driverService.getProfile(req.user!.id);
      sendSuccess(res, { driverProfile: profile });
    } catch (err) {
      next(err);
    }
  },

  async upsertProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const input = upsertDriverProfileSchema.parse(req.body);
      const profile = await driverService.upsertProfile(req.user!.id, input);
      sendSuccess(res, { driverProfile: profile });
    } catch (err) {
      next(err);
    }
  },

  async submitVerification(req: Request, res: Response, next: NextFunction) {
    try {
      const input = submitVerificationSchema.parse(req.body ?? {});
      const result = await driverService.submitVerification(req.user!.id, input);
      sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  },

  async listVehicles(req: Request, res: Response, next: NextFunction) {
    try {
      const vehicles = await driverService.listVehicles(req.user!.id);
      sendSuccess(res, { vehicles });
    } catch (err) {
      next(err);
    }
  },

  async addVehicle(req: Request, res: Response, next: NextFunction) {
    try {
      const input = createVehicleSchema.parse(req.body);
      const vehicle = await driverService.addVehicle(req.user!.id, input);
      sendSuccess(res, { vehicle }, 201);
    } catch (err) {
      next(err);
    }
  },

  async updateVehicle(req: Request, res: Response, next: NextFunction) {
    try {
      const input = updateVehicleSchema.parse(req.body);
      const vehicle = await driverService.updateVehicle(
        req.user!.id,
        String(req.params.id),
        input
      );
      sendSuccess(res, { vehicle });
    } catch (err) {
      next(err);
    }
  },
};
