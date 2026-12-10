import type { NextFunction, Request, Response } from 'express';
import { adminService } from '../services/admin.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  processWithdrawalSchema,
  resolveDisputeSchema,
  resolveReportSchema,
  reviewVerificationSchema,
  updateUserStatusSchema,
} from '../validators/admin.validator.js';
import { cancelJourneySchema } from '../validators/journey.validator.js';

export const adminController = {
  async overview(_req: Request, res: Response, next: NextFunction) {
    try {
      const overview = await adminService.getOverview();
      sendSuccess(res, { overview });
    } catch (err) {
      next(err);
    }
  },

  async financials(_req: Request, res: Response, next: NextFunction) {
    try {
      const financials = await adminService.getFinancials();
      sendSuccess(res, financials);
    } catch (err) {
      next(err);
    }
  },

  async processWithdrawal(req: Request, res: Response, next: NextFunction) {
    try {
      const input = processWithdrawalSchema.parse(req.body);
      const withdrawal = await adminService.processWithdrawal({
        adminId: req.user!.id,
        withdrawalId: String(req.params.id),
        status: input.status,
        referenceCode: input.referenceCode,
        notes: input.notes,
      });
      sendSuccess(res, { withdrawal });
    } catch (err) {
      next(err);
    }
  },

  async resolveDispute(req: Request, res: Response, next: NextFunction) {
    try {
      const input = resolveDisputeSchema.parse(req.body);
      const booking = await adminService.resolveDispute({
        bookingId: String(req.params.bookingId),
        adminId: req.user!.id,
        resolution: input.resolution,
        notes: input.notes,
      });
      sendSuccess(res, { booking });
    } catch (err) {
      next(err);
    }
  },

  async listUsers(_req: Request, res: Response, next: NextFunction) {
    try {
      const users = await adminService.listUsers();
      sendSuccess(res, { users });
    } catch (err) {
      next(err);
    }
  },

  async updateUserStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const input = updateUserStatusSchema.parse(req.body);
      const user = await adminService.updateUserStatus(
        req.user!.id,
        String(req.params.id),
        input.status
      );
      sendSuccess(res, { user });
    } catch (err) {
      next(err);
    }
  },

  async listVerifications(_req: Request, res: Response, next: NextFunction) {
    try {
      const driverProfiles = await adminService.listDriverVerifications();
      sendSuccess(res, { driverProfiles });
    } catch (err) {
      next(err);
    }
  },

  async reviewVerification(req: Request, res: Response, next: NextFunction) {
    try {
      const input = reviewVerificationSchema.parse(req.body);
      const result = await adminService.reviewDriverVerification({
        driverProfileId: String(req.params.driverProfileId),
        reviewerId: req.user!.id,
        decision: input.decision,
        reviewNotes: input.reviewNotes,
      });
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },

  async listVehicles(_req: Request, res: Response, next: NextFunction) {
    try {
      const vehicles = await adminService.listVehicles();
      sendSuccess(res, { vehicles });
    } catch (err) {
      next(err);
    }
  },

  async listJourneys(_req: Request, res: Response, next: NextFunction) {
    try {
      const journeys = await adminService.listJourneys();
      sendSuccess(res, { journeys });
    } catch (err) {
      next(err);
    }
  },

  async cancelJourney(req: Request, res: Response, next: NextFunction) {
    try {
      const input = cancelJourneySchema.parse(req.body ?? {});
      const journey = await adminService.cancelJourney(String(req.params.id), input.reason);
      sendSuccess(res, { journey });
    } catch (err) {
      next(err);
    }
  },

  async listBookings(_req: Request, res: Response, next: NextFunction) {
    try {
      const bookings = await adminService.listBookings();
      sendSuccess(res, { bookings });
    } catch (err) {
      next(err);
    }
  },

  async listReports(_req: Request, res: Response, next: NextFunction) {
    try {
      const reports = await adminService.listReports();
      sendSuccess(res, { reports });
    } catch (err) {
      next(err);
    }
  },

  async resolveReport(req: Request, res: Response, next: NextFunction) {
    try {
      const input = resolveReportSchema.parse(req.body);
      const report = await adminService.resolveReport({
        reportId: String(req.params.id),
        resolverId: req.user!.id,
        status: input.status,
        adminNotes: input.adminNotes,
      });
      sendSuccess(res, { report });
    } catch (err) {
      next(err);
    }
  },
};
