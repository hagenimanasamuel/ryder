import type { AccountStatus, ReportStatus, WithdrawalStatus } from '@prisma/client';
import { adminRepository } from '../repositories/admin.repository.js';
import { journeyRepository } from '../repositories/journey.repository.js';
import { walletRepository } from '../repositories/wallet.repository.js';
import { AppError } from '../utils/appError.js';
import { eventsHub } from './eventsHub.js';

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
  }) {
    const updated = await walletRepository.processWithdrawalByAdmin(input);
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
