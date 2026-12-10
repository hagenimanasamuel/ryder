import type { NextFunction, Request, Response } from 'express';
import { bookingService } from '../services/booking.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  bookingLocationSchema,
  cancelBookingSchema,
  createBookingSchema,
  disputeBookingSchema,
  driverCompleteSchema,
  respondBookingSchema,
} from '../validators/booking.validator.js';

export const bookingController = {
  async listMine(req: Request, res: Response, next: NextFunction) {
    try {
      const bookings = await bookingService.listMine(req.user!.id);
      sendSuccess(res, { bookings });
    } catch (err) {
      next(err);
    }
  },

  async listDriverRequests(req: Request, res: Response, next: NextFunction) {
    try {
      const bookings = await bookingService.listDriverRequests(req.user!.id);
      sendSuccess(res, { bookings });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const booking = await bookingService.getById(
        String(req.params.id),
        req.user!.id,
        req.user!.role
      );
      sendSuccess(res, { booking });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const input = createBookingSchema.parse(req.body);
      const booking = await bookingService.createRequest(req.user!.id, input);
      sendSuccess(res, { booking }, 201);
    } catch (err) {
      next(err);
    }
  },

  async respond(req: Request, res: Response, next: NextFunction) {
    try {
      const input = respondBookingSchema.parse(req.body);
      const booking = await bookingService.respond(
        req.user!.id,
        String(req.params.id),
        input.action
      );
      sendSuccess(res, { booking });
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const input = cancelBookingSchema.parse(req.body ?? {});
      const booking = await bookingService.cancel(
        req.user!.id,
        String(req.params.id),
        input.reason
      );
      sendSuccess(res, { booking });
    } catch (err) {
      next(err);
    }
  },

  async requestStart(req: Request, res: Response, next: NextFunction) {
    try {
      const booking = await bookingService.requestStart(req.user!.id, String(req.params.id));
      sendSuccess(res, { booking });
    } catch (err) {
      next(err);
    }
  },

  async confirmStart(req: Request, res: Response, next: NextFunction) {
    try {
      const booking = await bookingService.confirmStart(req.user!.id, String(req.params.id));
      sendSuccess(res, { booking });
    } catch (err) {
      next(err);
    }
  },

  async updateLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const input = bookingLocationSchema.parse(req.body);
      const result = await bookingService.updateLocation(
        req.user!.id,
        String(req.params.id),
        input
      );
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },

  async passengerComplete(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await bookingService.passengerComplete(req.user!.id, String(req.params.id));
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },

  async driverComplete(req: Request, res: Response, next: NextFunction) {
    try {
      const input = driverCompleteSchema.parse(req.body ?? {});
      const booking = await bookingService.driverComplete(
        req.user!.id,
        String(req.params.id),
        input
      );
      sendSuccess(res, { booking });
    } catch (err) {
      next(err);
    }
  },

  async dispute(req: Request, res: Response, next: NextFunction) {
    try {
      const input = disputeBookingSchema.parse(req.body);
      const booking = await bookingService.dispute(
        req.user!.id,
        String(req.params.id),
        input.reason
      );
      sendSuccess(res, { booking });
    } catch (err) {
      next(err);
    }
  },
};
