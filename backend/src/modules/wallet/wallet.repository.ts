import type { PaymentMethod, Prisma, WithdrawalStatus } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { calculateWithdrawalDeductions } from '../../utils/finance.js';

type TxClient = Prisma.TransactionClient;

export const walletRepository = {
  async ensureWalletTx(tx: TxClient, driverProfileId: string) {
    const existing = await tx.driverWallet.findUnique({
      where: { driverProfileId },
    });
    if (existing) {
      return existing;
    }
    return tx.driverWallet.create({
      data: { driverProfileId },
    });
  },

  async getOrCreateWalletByUser(userId: string) {
    const profile = await prisma.driverProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      return null;
    }

    const wallet = await prisma.driverWallet.upsert({
      where: { driverProfileId: profile.id },
      create: { driverProfileId: profile.id },
      update: {},
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        withdrawals: {
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
      },
    });

    return wallet;
  },

  async recordPendingHoldTx(
    tx: TxClient,
    input: { driverProfileId: string; bookingId: string; amountRwf: number }
  ) {
    const idempotencyKey = `hold:${input.bookingId}`;
    const already = await tx.walletTransaction.findUnique({ where: { idempotencyKey } });
    if (already) return;

    const wallet = await this.ensureWalletTx(tx, input.driverProfileId);
    await tx.$queryRaw`SELECT id FROM driver_wallets WHERE id = ${wallet.id}::uuid FOR UPDATE`;

    await tx.driverWallet.update({
      where: { id: wallet.id },
      data: { pendingBalanceRwf: { increment: input.amountRwf } },
    });

    await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        bookingId: input.bookingId,
        type: 'TRIP_PENDING_HOLD',
        amountRwf: input.amountRwf,
        description: `Held booking payment (${input.amountRwf} RWF) pending trip completion`,
        idempotencyKey,
      },
    });
  },

  async releaseBookingToAvailableTx(
    tx: TxClient,
    input: { driverProfileId: string; bookingId: string; amountRwf: number }
  ) {
    const idempotencyKey = `release:${input.bookingId}`;
    const already = await tx.walletTransaction.findUnique({ where: { idempotencyKey } });
    if (already) return false;

    const wallet = await this.ensureWalletTx(tx, input.driverProfileId);
    const locked = await tx.$queryRaw<Array<{ id: string; pending_balance_rwf: number }>>`
      SELECT id, pending_balance_rwf FROM driver_wallets WHERE id = ${wallet.id}::uuid FOR UPDATE
    `;
    const currentPending = locked[0]?.pending_balance_rwf ?? 0;
    const nextPending = Math.max(0, currentPending - input.amountRwf);

    await tx.driverWallet.update({
      where: { id: wallet.id },
      data: {
        pendingBalanceRwf: nextPending,
        availableBalanceRwf: { increment: input.amountRwf },
        totalEarnedRwf: { increment: input.amountRwf },
      },
    });

    await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        bookingId: input.bookingId,
        type: 'TRIP_EARNING_RELEASED',
        amountRwf: input.amountRwf,
        description: `Released trip earnings (${input.amountRwf} RWF) to available balance`,
        idempotencyKey,
      },
    });

    return true;
  },

  async reverseHoldForRefundTx(
    tx: TxClient,
    input: { driverProfileId: string; bookingId: string; amountRwf: number }
  ) {
    const idempotencyKey = `refund:${input.bookingId}`;
    const already = await tx.walletTransaction.findUnique({ where: { idempotencyKey } });
    if (already) return;

    const wallet = await this.ensureWalletTx(tx, input.driverProfileId);
    const locked = await tx.$queryRaw<Array<{ id: string; pending_balance_rwf: number }>>`
      SELECT id, pending_balance_rwf FROM driver_wallets WHERE id = ${wallet.id}::uuid FOR UPDATE
    `;
    const currentPending = locked[0]?.pending_balance_rwf ?? 0;
    const nextPending = Math.max(0, currentPending - input.amountRwf);

    await tx.driverWallet.update({
      where: { id: wallet.id },
      data: { pendingBalanceRwf: nextPending },
    });

    await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        bookingId: input.bookingId,
        type: 'REFUND_REVERSAL',
        amountRwf: -input.amountRwf,
        description: `Refunded booking (${input.amountRwf} RWF) from pending escrow`,
        idempotencyKey,
      },
    });
  },

  async createWithdrawalRequest(input: {
    userId: string;
    grossAmountRwf: number;
    payoutMethod: PaymentMethod;
    payoutDestination: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const profile = await tx.driverProfile.findUnique({
        where: { userId: input.userId },
        select: { id: true },
      });
      if (!profile) {
        throw new AppError(400, 'DRIVER_PROFILE_REQUIRED', 'Driver profile is required');
      }

      const wallet = await this.ensureWalletTx(tx, profile.id);
      const locked = await tx.$queryRaw<Array<{ id: string; available_balance_rwf: number }>>`
        SELECT id, available_balance_rwf FROM driver_wallets WHERE id = ${wallet.id}::uuid FOR UPDATE
      `;
      const available = locked[0]?.available_balance_rwf ?? 0;

      if (input.grossAmountRwf > available) {
        throw new AppError(
          400,
          'INSUFFICIENT_WALLET_BALANCE',
          `Requested amount (${input.grossAmountRwf} RWF) exceeds available balance (${available} RWF)`
        );
      }

      const breakdown = calculateWithdrawalDeductions(input.grossAmountRwf);

      await tx.driverWallet.update({
        where: { id: wallet.id },
        data: {
          availableBalanceRwf: { decrement: input.grossAmountRwf },
        },
      });

      const withdrawal = await tx.withdrawalRequest.create({
        data: {
          walletId: wallet.id,
          grossAmountRwf: breakdown.grossAmountRwf,
          processingFeeRwf: breakdown.processingFeeRwf,
          ryderCommissionRwf: breakdown.ryderCommissionRwf,
          netPayoutRwf: breakdown.netPayoutRwf,
          payoutMethod: input.payoutMethod,
          payoutDestination: input.payoutDestination,
          status: 'PENDING',
        },
      });

      await tx.walletTransaction.createMany({
        data: [
          {
            walletId: wallet.id,
            withdrawalId: withdrawal.id,
            type: 'WITHDRAWAL_REQUEST',
            amountRwf: -breakdown.netPayoutRwf,
            description: `Withdrawal payout (${breakdown.netPayoutRwf} RWF) to ${input.payoutDestination}`,
            idempotencyKey: `wd:req:${withdrawal.id}`,
          },
          {
            walletId: wallet.id,
            withdrawalId: withdrawal.id,
            type: 'WITHDRAWAL_PROCESSING_FEE',
            amountRwf: -breakdown.processingFeeRwf,
            description: `Payment processing fee (5%: ${breakdown.processingFeeRwf} RWF)`,
            idempotencyKey: `wd:fee:${withdrawal.id}`,
          },
          {
            walletId: wallet.id,
            withdrawalId: withdrawal.id,
            type: 'WITHDRAWAL_COMMISSION',
            amountRwf: -breakdown.ryderCommissionRwf,
            description: `Ryder platform commission (5%: ${breakdown.ryderCommissionRwf} RWF)`,
            idempotencyKey: `wd:comm:${withdrawal.id}`,
          },
        ],
      });

      return withdrawal;
    });
  },

  async processWithdrawalByAdmin(input: {
    adminId: string;
    withdrawalId: string;
    status: Extract<WithdrawalStatus, 'APPROVED' | 'PAID' | 'REJECTED'>;
    referenceCode?: string | null;
    notes?: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{ id: string; wallet_id: string; status: string; gross_amount_rwf: number }>
      >`
        SELECT id, wallet_id, status::text, gross_amount_rwf
        FROM withdrawal_requests
        WHERE id = ${input.withdrawalId}::uuid
        FOR UPDATE
      `;
      const row = locked[0];
      if (!row) {
        throw new AppError(404, 'WITHDRAWAL_NOT_FOUND', 'Withdrawal request not found');
      }
      if (row.status === 'PAID' || row.status === 'REJECTED') {
        throw new AppError(400, 'WITHDRAWAL_FINALIZED', 'Withdrawal has already been finalized');
      }

      if (input.status === 'REJECTED') {
        await tx.$queryRaw`SELECT id FROM driver_wallets WHERE id = ${row.wallet_id}::uuid FOR UPDATE`;
        await tx.driverWallet.update({
          where: { id: row.wallet_id },
          data: { availableBalanceRwf: { increment: row.gross_amount_rwf } },
        });
        await tx.walletTransaction.create({
          data: {
            walletId: row.wallet_id,
            withdrawalId: row.id,
            type: 'WITHDRAWAL_REQUEST',
            amountRwf: row.gross_amount_rwf,
            description: 'Withdrawal rejected; balance returned to wallet',
            idempotencyKey: `wd:reject:${row.id}`,
          },
        });
      } else if (input.status === 'PAID') {
        await tx.$queryRaw`SELECT id FROM driver_wallets WHERE id = ${row.wallet_id}::uuid FOR UPDATE`;
        await tx.driverWallet.update({
          where: { id: row.wallet_id },
          data: { totalWithdrawnRwf: { increment: row.gross_amount_rwf } },
        });
      }

      return tx.withdrawalRequest.update({
        where: { id: row.id },
        data: {
          status: input.status,
          processedById: input.adminId,
          processedAt: new Date(),
          referenceCode: input.referenceCode ?? null,
          notes: input.notes ?? null,
        },
      });
    });
  },
};
