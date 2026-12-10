import type { NextFunction, Request, Response } from 'express';
import { requestWithdrawalSchema, walletService } from '../services/wallet.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const walletController = {
  async getWallet(req: Request, res: Response, next: NextFunction) {
    try {
      const wallet = await walletService.getDriverWallet(req.user!.id);
      sendSuccess(res, { wallet });
    } catch (err) {
      next(err);
    }
  },

  async requestWithdrawal(req: Request, res: Response, next: NextFunction) {
    try {
      const input = requestWithdrawalSchema.parse(req.body);
      const withdrawal = await walletService.requestWithdrawal(req.user!.id, input);
      sendSuccess(res, { withdrawal }, 201);
    } catch (err) {
      next(err);
    }
  },
};
