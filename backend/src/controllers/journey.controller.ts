import type { NextFunction, Request, Response } from 'express';
import { journeyService } from '../services/journey.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  cancelJourneySchema,
  createJourneySchema,
  listJourneysQuerySchema,
  updateJourneyLocationSchema,
  updateJourneySchema,
  updateJourneyStatusSchema,
} from '../validators/journey.validator.js';

export const journeyController = {
  async listPublic(req: Request, res: Response, next: NextFunction) {
    try {
      const query = listJourneysQuerySchema.parse(req.query);
      const result = await journeyService.listPublic(query);
      sendSuccess(
        res,
        { journeys: result.journeys },
        200,
        { total: result.total, page: result.page, limit: result.limit }
      );
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const journey = await journeyService.getById(String(req.params.id));
      sendSuccess(res, { journey });
    } catch (err) {
      next(err);
    }
  },

  async listMine(req: Request, res: Response, next: NextFunction) {
    try {
      const journeys = await journeyService.listMine(req.user!.id);
      sendSuccess(res, { journeys });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const input = createJourneySchema.parse(req.body);
      const journey = await journeyService.create(req.user!.id, input);
      sendSuccess(res, { journey }, 201);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const input = updateJourneySchema.parse(req.body);
      const journey = await journeyService.update(req.user!.id, String(req.params.id), input);
      sendSuccess(res, { journey });
    } catch (err) {
      next(err);
    }
  },

  async updateLiveLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const input = updateJourneyLocationSchema.parse(req.body);
      const journey = await journeyService.updateLiveLocation(
        req.user!.id,
        String(req.params.id),
        input
      );
      sendSuccess(res, { journey });
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const input = cancelJourneySchema.parse(req.body ?? {});
      const journey = await journeyService.cancel(
        req.user!.id,
        String(req.params.id),
        input.reason
      );
      sendSuccess(res, { journey });
    } catch (err) {
      next(err);
    }
  },

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const input = updateJourneyStatusSchema.parse(req.body);
      const journey = await journeyService.updateStatus(
        req.user!.id,
        String(req.params.id),
        input.status
      );
      sendSuccess(res, { journey });
    } catch (err) {
      next(err);
    }
  },
};
