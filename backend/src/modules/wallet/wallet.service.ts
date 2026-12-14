import { walletRepository } from './wallet.repository.js';
import { calculateWithdrawalDeductions } from '../../utils/finance.js';
import type { RequestWithdrawalInput } from './wallet.dto.js';

export const walletService = {
  getDriverWallet(userId: string) {
    return walletRepository.getOrCreateWalletByUser(userId);
  },

  previewDeductions(grossAmountRwf: number) {
    return calculateWithdrawalDeductions(grossAmountRwf);
  },

  requestWithdrawal(userId: string, input: RequestWithdrawalInput) {
    return walletRepository.createWithdrawalRequest({
      userId,
      grossAmountRwf: input.grossAmountRwf,
      payoutMethod: input.payoutMethod,
      payoutDestination: input.payoutDestination,
    });
  },
};
