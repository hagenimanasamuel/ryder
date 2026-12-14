import type { AccountStatus, ReportStatus, WithdrawalStatus } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { adminRepository } from './admin.repository.js';
import { journeyRepository } from '../journeys/journeys.repository.js';
import { walletRepository } from '../wallet/wallet.repository.js';
import {
  assertRwandaMsisdn,
  createKeyypressPayout,
  isKeyypressPayConfigured,
  mmoProviderForMsisdn,
} from '../payments/keyypress-pay.service.js';
import { AppError } from '../../utils/appError.js';
import { eventsHub } from '../events/events.hub.js';

export const adminService = {
  getOverview() {
    return adminRepository.getOverview();
  },

  getFinancials() {
    return adminRepository.getFinancialSummary();
  },

  async processWithdrawal(input: {
    adminId: string;
    withdrawalId: string;
    status: Extract<WithdrawalStatus, 'APPROVED' | 'PAID' | 'REJECTED'>;
    referenceCode?: string | null;
    notes?: string | null;
    disburseViaKeyypress?: boolean;
  }) {
    let referenceCode = input.referenceCode ?? null;
    let notes = input.notes ?? null;

    if (input.status === 'PAID' && input.disburseViaKeyypress) {
      if (!isKeyypressPayConfigured()) {
        throw new AppError(
          503,
          'PAYMENTS_NOT_CONFIGURED',
          'KEYYPRESS Pay API keys are not configured for automatic payouts'
        );
      }
      const existing = await prisma.withdrawalRequest.findUnique({
        where: { id: input.withdrawalId },
      });
      if (!existing) {
        throw new AppError(404, 'WITHDRAWAL_NOT_FOUND', 'Withdrawal request not found');
      }
      if (existing.status === 'PAID' || existing.status === 'REJECTED') {
        throw new AppError(400, 'WITHDRAWAL_FINALIZED', 'Withdrawal has already been finalized');
      }
      const msisdn = assertRwandaMsisdn(existing.payoutDestination);
      const payout = await createKeyypressPayout({
        idempotencyKey: `ryder-withdrawal-${existing.id}`,
        amount: existing.netPayoutRwf,
        currency: 'RWF',
        phoneNumber: msisdn,
        mmoProvider: mmoProviderForMsisdn(msisdn),
        reference: `withdrawal-${existing.id}`,
        description: `Ryder driver earnings payout (${existing.netPayoutRwf} RWF)`,
        customerMessage: 'Ryder driver payout',
        metadata: { withdrawalId: existing.id },
      });
      referenceCode = payout.providerTransactionId || payout.id || referenceCode;
      notes = notes ? `${notes} (KEYYPRESS ${payout.id})` : `Disbursed via KEYYPRESS Pay (${payout.id})`;
    }

    const updated = await walletRepository.processWithdrawalByAdmin({
      adminId: input.adminId,
      withdrawalId: input.withdrawalId,
      status: input.status,
      referenceCode,
      notes,
    });
    return updated;
  },

  async resolveDispute(input: {
    bookingId: string;
    adminId: string;
    resolution: 'RELEASE_TO_DRIVER' | 'REFUND_PASSENGER';
    notes?: string | null;
  }) {
    const booking = await adminRepository.resolveDispute(input);
    eventsHub.emitToUser(booking.passengerId, 'booking:updated', {
      bookingId: booking.id,
      status: booking.status,
    });
    eventsHub.emitToUser(booking.journey.driverProfile.userId, 'booking:updated', {
      bookingId: booking.id,
      status: booking.status,
    });
    eventsHub.emitToUser(booking.journey.driverProfile.userId, 'wallet:updated', {
      bookingId: booking.id,
    });
    return booking;
  },

  listUsers() {
    return adminRepository.listUsers();
  },

  async updateUserStatus(adminId: string, targetUserId: string, status: AccountStatus) {
    if (adminId === targetUserId && status !== 'ACTIVE') {
      throw new AppError(
        400,
        'CANNOT_DEACTIVATE_SELF',
        'You cannot suspend or deactivate your own admin account'
      );
    }
    return adminRepository.updateUserStatus(targetUserId, status);
  },

  listDriverVerifications() {
    return adminRepository.listDriverVerifications();
  },

  async reviewDriverVerification(input: {
    driverProfileId: string;
    reviewerId: string;
    decision: 'APPROVE' | 'REJECT';
    reviewNotes?: string | null;
  }) {
    const result = await adminRepository.reviewDriverVerification(input);
    eventsHub.emitToUser(result.profile.userId, 'verification:updated', {
      status: result.profile.verificationStatus,
    });
    return result;
  },

  listVehicles() {
    return adminRepository.listVehicles();
  },

  listJourneys() {
    return adminRepository.listJourneys();
  },

  async cancelJourney(journeyId: string, reason?: string | null) {
    const journey = await journeyRepository.findById(journeyId);
    if (!journey) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
    }
    if (journey.status !== 'SCHEDULED') {
      throw new AppError(400, 'CANNOT_CANCEL_JOURNEY', 'Only scheduled journeys can be cancelled');
    }
    return journeyRepository.cancelWithBookings(journeyId, reason || 'Cancelled by administrator');
  },

  listBookings() {
    return adminRepository.listBookings();
  },

  listReports() {
    return adminRepository.listReports();
  },

  resolveReport(input: {
    reportId: string;
    resolverId: string;
    status: ReportStatus;
    adminNotes?: string | null;
  }) {
    return adminRepository.resolveReport(input);
  },
};
