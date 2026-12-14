import { Authorized, Body, CurrentUser, Get, JsonController, Post } from 'routing-controllers';
import { AUTH } from '../../constants/auth.js';
import { env } from '../../config/env.js';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { created } from '../../utils/apiResponse.js';
import { walletService } from './wallet.service.js';
import { RequestWithdrawalDto } from './wallet.dto.js';

@JsonController('/driver/wallet')
@Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
export class WalletController {
  @Get('/')
  async getWallet(@CurrentUser() user: AuthenticatedUser) {
    const wallet = await walletService.getDriverWallet(user.id);
    return {
      wallet,
      rates: {
        processingFeeBps: env.PROCESSING_FEE_BPS,
        ryderCommissionBps: env.RYDER_COMMISSION_BPS,
        totalWithdrawalDeductionBps: env.PROCESSING_FEE_BPS + env.RYDER_COMMISSION_BPS,
      },
    };
  }

  @Post('/withdraw')
  async requestWithdrawal(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ validate: true, type: RequestWithdrawalDto }) body: RequestWithdrawalDto
  ) {
    const withdrawal = await walletService.requestWithdrawal(user.id, body);
    return created({ withdrawal });
  }
}
