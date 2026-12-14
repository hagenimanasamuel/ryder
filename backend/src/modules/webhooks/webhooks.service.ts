import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/appError.js';
import { walletRepository } from '../wallet/wallet.repository.js';
import {
  classifyKeyypressStatus,
  findKeyypressPaymentByReference,
  isKeyypressPayConfigured,
  isKeyypressWebhookConfigured,
  verifyKeyypressSignature,
} from '../payments/keyypress-pay.service.js';
import { eventsHub } from '../events/events.hub.js';

interface KeyypressWebhookBody {
  type?: string;
  data?: {
    payment?: {
      id?: string;
      status?: string;
      reference?: string;
      amount?: number | string;
      currency?: string;
      metadata?: { bookingId?: string };
    };
  };
}

function bookingIdFromReference(reference: string | undefined): string | null {
  if (!reference || !reference.startsWith('booking-')) return null;
  return reference.slice('booking-'.length);
}

async function emitUpdate(booking: {
  id: string;
  status: string;
  passengerId: string;
  journey: { driverProfile: { userId: string } };
}) {
  const payload = { bookingId: booking.id, status: booking.status };
  eventsHub.emitToUser(booking.passengerId, 'booking:updated', payload);
  eventsHub.emitToUser(booking.journey.driverProfile.userId, 'booking:updated', payload);
}

/**
 * Moves one booking to "paid" (HELD) or back to unpaid, based on the provider
 * status. Amount and reference must match, so a mismatch never settles.
 */
async function applyDepositOutcome(input: {
  bookingId: string;
  status: string | undefined;
  amount: number | string | undefined;
  currency: string | undefined;
}): Promise<'pending' | 'succeeded' | 'failed' | 'skipped'> {
  const outcome = classifyKeyypressStatus(input.status);
  if (outcome === 'pending') return 'pending';

  const booking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: { journey: { include: { driverProfile: true } } },
  });
  if (!booking) return 'skipped';
  // Only mobile-money bookings are settled by KEYYPRESS.
  if (booking.paymentMethod !== 'MOMO') return 'skipped';

  if (outcome === 'succeeded') {
    if (booking.paymentStatus === 'HELD' || booking.paymentStatus === 'RELEASED') {
      return 'skipped';
    }
    const amount = Number(input.amount);
    const expected = booking.totalPriceRwf;
    const currencyOk = (input.currency ?? 'RWF').toUpperCase() === 'RWF';
    if (!Number.isFinite(amount) || Math.round(amount) !== expected || !currencyOk) {
      logger.error('KEYYPRESS amount does not match the booking, not settling', {
        bookingId: booking.id,
        expected,
        received: input.amount,
      });
      return 'skipped';
    }
    const now = new Date();
    if (booking.status === 'CANCELLED') {
      // The passenger cancelled or the prompt expired, yet the money arrived.
      logger.error('KEYYPRESS payment succeeded for a cancelled booking, refund needed', {
        bookingId: booking.id,
        amount,
      });
      return 'skipped';
    }
    const updated = await prisma.$transaction(async (tx) => {
      const awaitingPin = booking.status === 'PENDING_PAYMENT';
      const canAutoConfirm =
        booking.journey.instantBook &&
        (awaitingPin || booking.status === 'PENDING') &&
        booking.journey.availableSeats >= booking.seatsRequested;

      if (canAutoConfirm) {
        await tx.journey.update({
          where: { id: booking.journeyId },
          data: { availableSeats: { decrement: booking.seatsRequested } },
        });
        await walletRepository.recordPendingHoldTx(tx, {
          driverProfileId: booking.journey.driverProfileId,
          bookingId: booking.id,
          amountRwf: booking.totalPriceRwf,
        });
      }

      const receiptNumber =
        booking.receiptNumber ??
        `RYD-${Date.now().toString(36).toUpperCase()}-${booking.id.slice(0, 6).toUpperCase()}`;

      return tx.booking.update({
        where: { id: booking.id },
        data: {
          paymentStatus: 'HELD',
          paidAt: now,
          receiptNumber,
          // Paid: it either confirms at once (instant book) or now reaches the driver.
          ...(canAutoConfirm
            ? { status: 'CONFIRMED', respondedAt: now }
            : awaitingPin
              ? { status: 'PENDING' }
              : {}),
        },
      });
    });
    await emitUpdate({ ...booking, status: updated.status });
    if (updated.status === 'CONFIRMED') {
      eventsHub.emitToUser(booking.journey.driverProfile.userId, 'wallet:updated', {
        bookingId: booking.id,
      });
    }
    return 'succeeded';
  }

  // Declined, rejected or expired PIN prompt: free the booking instead of leaving a ghost request.
  if (booking.status === 'PENDING_PAYMENT') {
    const cancelled = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancellationReason: 'Mobile money payment was declined, failed or expired',
      },
    });
    await emitUpdate({ ...booking, status: cancelled.status });
    return 'failed';
  }

  // failed / rejected / expired: keep the seat request, mark it unpaid.
  if (booking.paymentStatus === 'HELD' && booking.status === 'PENDING') {
    await prisma.booking.update({
      where: { id: booking.id },
      data: { paymentStatus: 'PENDING' },
    });
    await emitUpdate(booking);
  }
  return 'failed';
}

export const webhooksService = {
  /**
   * Applies a KEYYPRESS Pay deposit event to its booking.
   *
   * The signature is checked against the exact request bytes, so a forged
   * callback cannot mark an unpaid booking as paid.
   */
  async handleKeyypressDeposit(input: {
    signature?: string;
    rawBody: string;
    body: KeyypressWebhookBody;
  }) {
    // Without the secret nobody can prove the callback is real, so refuse it.
    if (!isKeyypressWebhookConfigured()) {
      throw new AppError(
        503,
        'PAYMENTS_NOT_CONFIGURED',
        'Payment webhooks are not configured'
      );
    }
    if (!verifyKeyypressSignature(env.KEYYPRESS_PAY_WEBHOOK_SECRET, input.signature, input.rawBody)) {
      throw new AppError(401, 'INVALID_SIGNATURE', 'Invalid webhook signature');
    }

    const payment = input.body?.data?.payment;
    const bookingId =
      payment?.metadata?.bookingId ?? bookingIdFromReference(payment?.reference);
    if (!bookingId) return { received: true };

    await applyDepositOutcome({
      bookingId,
      status: payment?.status,
      amount: payment?.amount,
      currency: payment?.currency,
    }).catch((err) => {
      logger.error('KEYYPRESS webhook could not be applied', {
        bookingId,
        err: err instanceof Error ? err.message : String(err),
      });
    });

    return { received: true };
  },

  /**
   * Asks KEYYPRESS for the current status of a booking payment. This is the
   * fallback when the provider webhook does not reach this server.
   * Never throws: a provider hiccup must not break the booking page.
   */
  async reconcileBookingPayment(bookingId: string): Promise<void> {
    if (!isKeyypressPayConfigured()) return;
    try {
      const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
      if (!booking || booking.paymentMethod !== 'MOMO') return;
      if (booking.paymentStatus !== 'PENDING') return;

      const reference = `booking-${booking.id}`;
      const payment = await findKeyypressPaymentByReference(reference);
      if (!payment) return;

      await applyDepositOutcome({
        bookingId: booking.id,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
      });
    } catch (err) {
      logger.warn('KEYYPRESS payment refresh failed', {
        bookingId,
        err: err instanceof Error ? err.message : String(err),
      });
    }
  },
};
