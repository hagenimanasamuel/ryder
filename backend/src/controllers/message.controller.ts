import type { NextFunction, Request, Response } from 'express';
import { messageService } from '../services/message.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createMessageSchema,
  threadQuerySchema,
  understandMessageSchema,
} from '../validators/message.validator.js';

export const messageController = {
  async listThreads(req: Request, res: Response, next: NextFunction) {
    try {
      const threads = await messageService.listThreads(req.user!.id);
      sendSuccess(res, { threads });
    } catch (err) {
      next(err);
    }
  },

  async unreadCount(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await messageService.countUnread(req.user!.id);
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },

  async getThread(req: Request, res: Response, next: NextFunction) {
    try {
      const query = threadQuerySchema.parse(req.query);
      const messages = await messageService.getThread(
        query.journeyId,
        req.user!.id,
        query.peerUserId
      );
      sendSuccess(res, { messages });
    } catch (err) {
      next(err);
    }
  },

  async send(req: Request, res: Response, next: NextFunction) {
    try {
      const input = createMessageSchema.parse(req.body);
      const message = await messageService.sendMessage({
        journeyId: input.journeyId,
        bookingId: input.bookingId,
        senderId: req.user!.id,
        recipientId: input.recipientId,
        body: input.body,
        sourceLocale: input.sourceLocale,
      });
      sendSuccess(res, { message }, 201);
    } catch (err) {
      next(err);
    }
  },

  async understand(req: Request, res: Response, next: NextFunction) {
    try {
      const input = understandMessageSchema.parse(req.body);
      const translation = await messageService.understandMessage(
        String(req.params.id),
        req.user!.id,
        req.user!.role,
        input.targetLocale
      );
      sendSuccess(res, { translation });
    } catch (err) {
      next(err);
    }
  },
};
