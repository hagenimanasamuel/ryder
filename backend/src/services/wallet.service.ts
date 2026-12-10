import { z } from 'zod';
import { walletRepository } from '../repositories/wallet.repository.js';
import { calculateWithdrawalDeductions } from '../utils/finance.js';

export const requestWithdrawalSchema = z.object({
  grossAmountRwf: z.coerce.number().int().min(1000).max(5000000),
  payoutMethod: z.enum(['MOMO', 'CARD']).default('MOMO'),
  payoutDestination: z.string().trim().min(5).max(120),
});

export const walletService = {
  getDriverWallet(userId: string) {
    return walletRepository.getOrCreateWalletByUser(userId);
  },

  previewDeductions(grossAmountRwf: number) {
    return calculateWithdrawalDeductions(grossAmountRwf);
  },

  requestWithdrawal(userId: string, input: z.infer<typeof requestWithdrawalSchema>) {
    return walletRepository.createWithdrawalRequest({
      userId,
      grossAmountRwf: input.grossAmountRwf,
      payoutMethod: input.payoutMethod,
      payoutDestination: input.payoutDestination,
    });
  },
};
