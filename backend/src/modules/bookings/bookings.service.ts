import { randomUUID } from 'node:crypto';
import { bookingRepository } from './bookings.repository.js';
import { userRepository } from '../users/users.repository.js';
import { AppError } from '../../utils/appError.js';
import { signAuthToken } from '../../utils/jwt.js';
import { hashPassword } from '../../utils/password.js';
import type {
  BookingLocationInput,
  CreateBookingInput,
  DriverCompleteInput,
  GuestBookingInput,
} from './bookings.dto.js';
import { eventsHub } from '../events/events.hub.js';
import { env } from '../../config/env.js';
import { webhooksService } from '../webhooks/webhooks.service.js';
import {
  assertRwandaMsisdn,
  createKeyypressDeposit,
  isKeyypressPayConfigured,
  mmoProviderForMsisdn,
} from '../payments/keyypress-pay.service.js';

/**
 * A paid booking must never pass in production when the payment provider is
 * not configured. Outside production the booking is kept unpaid on purpose so
 * local work does not need live keys.
 */
function assertOnlinePaymentAvailable(paymentMethod: string) {
  if (paymentMethod !== 'MOMO' || isKeyypressPayConfigured()) return;
  if (env.NODE_ENV === 'production') {
    throw new AppError(
      503,
      'PAYMENTS_NOT_CONFIGURED',
      'Mobile money payments are not available right now. Choose pay on meet.'
    );
  }
}

function emitBookingSync(booking: {
  id: string;
  status: string;
  passengerId: string;
  journey: { driverProfile: { userId: string } };
}) {
  const payload = { bookingId: booking.id, status: booking.status };
  eventsHub.emitToUser(booking.passengerId, 'booking:updated', payload);
  eventsHub.emitToUser(booking.journey.driverProfile.userId, 'booking:updated', payload);
}

async function initiateKeyypressCollectionIfConfigured(input: {
  bookingId: string;
  journeyId: string;
  amountRwf: number;
  paymentMethod: string;
  payerPhone?: string | null;
}) {
  if (input.paymentMethod !== 'MOMO' || !isKeyypressPayConfigured()) {
    return null;
  }
  const msisdn = assertRwandaMsisdn(input.payerPhone ?? '');
  const mmoProvider = mmoProviderForMsisdn(msisdn);
  return createKeyypressDeposit({
    idempotencyKey: `ryder-booking-${input.bookingId}`,
    amount: input.amountRwf,
    currency: 'RWF',
    phoneNumber: msisdn,
    mmoProvider,
    reference: `booking-${input.bookingId}`,
    description: 'Ryder ride booking',
    metadata: {
      bookingId: input.bookingId,
      journeyId: input.journeyId,
    },
  });
}

export const bookingService = {
  listMine(passengerId: string) {
    return bookingRepository.listByPassenger(passengerId);
  },

  listDriverRequests(driverUserId: string) {
    return bookingRepository.listByDriverUser(driverUserId);
  },

  async getById(bookingId: string, requesterId: string, requesterRole: string) {
    const booking = await bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    }

    const isPassenger = booking.passengerId === requesterId;
    const isDriver = booking.journey.driverProfile.userId === requesterId;
    const isAdmin = requesterRole === 'ADMIN';

    if (!isPassenger && !isDriver && !isAdmin) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this booking');
    }

    return booking;
  },

  async createRequest(passengerId: string, input: CreateBookingInput) {
    assertOnlinePaymentAvailable(input.paymentMethod);
    const user = input.paymentMethod === 'MOMO' ? await userRepository.findSafeById(passengerId) : null;
    const rawPhone = input.payerPhone?.trim() || user?.phone || '';
    if (input.paymentMethod === 'MOMO' && isKeyypressPayConfigured()) {
      assertRwandaMsisdn(rawPhone);
    }

    const booking = await bookingRepository.createRequest({
      journeyId: input.journeyId,
      passengerId,
      seatsRequested: input.seatsRequested,
      preferredDepartureTime: input.preferredDepartureTime,
      pickupNote: input.pickupNote,
      passengerPickupLat: input.passengerPickupLat,
      passengerPickupLng: input.passengerPickupLng,
      passengerDropoffLat: input.passengerDropoffLat,
      passengerDropoffLng: input.passengerDropoffLng,
      passengerDropoffName: input.passengerDropoffName,
      paymentMethod: input.paymentMethod,
    });

    try {
      await initiateKeyypressCollectionIfConfigured({
        bookingId: booking.id,
        journeyId: booking.journeyId,
        amountRwf: booking.totalPriceRwf,
        paymentMethod: input.paymentMethod,
        payerPhone: rawPhone,
      });
    } catch (err) {
      // No prompt was sent, so do not leave an unpaid seat request behind.
      await bookingRepository.cancelBooking({
        bookingId: booking.id,
        passengerId,
        reason: 'Payment could not start',
      });
      throw err;
    }

    emitBookingSync(booking);
    if (booking.status === 'CONFIRMED' && booking.paymentStatus === 'HELD') {
      eventsHub.emitToUser(booking.journey.driverProfile.userId, 'wallet:updated', {
        bookingId: booking.id,
      });
    }
    return booking;
  },

  /**
   * Checks the provider for a pending mobile-money payment. The booking page
   * calls this while a keyboard PIN prompt is open, so the status moves even
   * when the provider webhook is late or cannot reach this server.
   */
  async refreshPayment(bookingId: string, requesterId: string, requesterRole: string) {
    const booking = await this.getById(bookingId, requesterId, requesterRole);
    if (booking.paymentMethod === 'MOMO' && booking.paymentStatus === 'PENDING') {
      await webhooksService.reconcileBookingPayment(booking.id);
      return this.getById(bookingId, requesterId, requesterRole);
    }
    return booking;
  },

  /**
   * Books seats without an account. Creates a passenger account with the
   * provided email, name, and phone (or upgrades a legacy guest record) and
   * starts a session so the passenger can follow the booking and keep their account.
   */
  async createGuestRequest(input: GuestBookingInput) {
    assertOnlinePaymentAvailable(input.paymentMethod);
    const phone = input.passengerPhone.trim();
    const email = input.passengerEmail.trim().toLowerCase();
    const rawPayerPhone = input.payerPhone?.trim() || phone;
    if (input.paymentMethod === 'MOMO' && isKeyypressPayConfigured()) {
      assertRwandaMsisdn(rawPayerPhone);
    }

    const existingByEmail = await userRepository.findByEmailForAuth(email);
    if (existingByEmail) {
      throw new AppError(
        409,
        'EMAIL_EXISTS',
        'An account with this email already exists. Please log in to book.'
      );
    }

    let passenger = await userRepository.findGuestByPhone(phone);
    if (passenger) {
      passenger = await userRepository.upgradeGuestAccount(passenger.id, {
        email,
        fullName: input.passengerName,
      });
    } else {
      passenger = await userRepository.createUser({
        email,
        passwordHash: await hashPassword(randomUUID()),
        fullName: input.passengerName,
        phone,
        role: 'PASSENGER',
        preferredLocale: input.preferredLocale,
      });
    }

    const booking = await bookingRepository.createRequest({
      journeyId: input.journeyId,
      passengerId: passenger.id,
      seatsRequested: input.seatsRequested,
      preferredDepartureTime: input.preferredDepartureTime,
      pickupNote: input.pickupNote,
      passengerPickupLat: input.passengerPickupLat,
      passengerPickupLng: input.passengerPickupLng,
      passengerDropoffLat: input.passengerDropoffLat,
      passengerDropoffLng: input.passengerDropoffLng,
      passengerDropoffName: input.passengerDropoffName,
      paymentMethod: input.paymentMethod,
    });

    try {
      await initiateKeyypressCollectionIfConfigured({
        bookingId: booking.id,
        journeyId: booking.journeyId,
        amountRwf: booking.totalPriceRwf,
        paymentMethod: input.paymentMethod,
        payerPhone: rawPayerPhone,
      });
    } catch (err) {
      await bookingRepository.cancelBooking({
        bookingId: booking.id,
        passengerId: passenger.id,
        reason: 'Payment could not start',
      });
      throw err;
    }

    emitBookingSync(booking);
    if (booking.status === 'CONFIRMED' && booking.paymentStatus === 'HELD') {
      eventsHub.emitToUser(booking.journey.driverProfile.userId, 'wallet:updated', {
        bookingId: booking.id,
      });
    }

    const token = signAuthToken({
      sub: passenger.id,
      role: passenger.role,
      email: passenger.email,
    });

    return { user: passenger, token, booking };
  },

  async respond(driverUserId: string, bookingId: string, action: 'ACCEPT' | 'REJECT') {
    const booking = await bookingRepository.respondToRequest({
      bookingId,
      driverUserId,
      action,
    });

    emitBookingSync(booking);
    if (action === 'ACCEPT' && booking.paymentStatus === 'HELD') {
      eventsHub.emitToUser(driverUserId, 'wallet:updated', { bookingId: booking.id });
    }
    return booking;
  },

  async cancel(passengerId: string, bookingId: string, reason?: string | null) {
    const booking = await bookingRepository.cancelBooking({
      bookingId,
      passengerId,
      reason,
    });

    emitBookingSync(booking);
    if (booking.paymentStatus === 'REFUNDED') {
      eventsHub.emitToUser(booking.journey.driverProfile.userId, 'wallet:updated', {
        bookingId: booking.id,
      });
    }
    return booking;
  },

  async requestStart(driverUserId: string, bookingId: string) {
    const booking = await bookingRepository.requestStart({ bookingId, driverUserId });
    emitBookingSync(booking);
    return booking;
  },

  async confirmStart(passengerId: string, bookingId: string) {
    const booking = await bookingRepository.confirmStart({ bookingId, passengerId });
    emitBookingSync(booking);
    return booking;
  },

  async updateLocation(passengerId: string, bookingId: string, input: BookingLocationInput) {
    const result = await bookingRepository.updatePassengerLocation({
      bookingId,
      passengerId,
      lat: input.lat,
      lng: input.lng,
      accuracyM: input.accuracyM,
    });

    if (!result.ignoredInaccurate) {
      eventsHub.emitToUser(result.booking.journey.driverProfile.userId, 'booking:location', {
        bookingId: result.booking.id,
        lat: result.booking.lastPassengerLat,
        lng: result.booking.lastPassengerLng,
        distanceToDestinationM: result.booking.distanceToDestinationM,
        status: result.booking.status,
      });
      if (result.arrived) {
        emitBookingSync(result.booking);
        eventsHub.emitToUser(result.booking.passengerId, 'booking:arrived', {
          bookingId: result.booking.id,
        });
        eventsHub.emitToUser(result.booking.journey.driverProfile.userId, 'booking:arrived', {
          bookingId: result.booking.id,
        });
      }
    }

    return result;
  },

  async passengerComplete(passengerId: string, bookingId: string) {
    const result = await bookingRepository.passengerComplete({ bookingId, passengerId });
    if (!result.alreadyCompleted) {
      emitBookingSync(result.booking);
      if (result.released) {
        eventsHub.emitToUser(result.booking.journey.driverProfile.userId, 'wallet:updated', {
          bookingId: result.booking.id,
        });
      }
    }
    return result;
  },

  async driverComplete(driverUserId: string, bookingId: string, input: DriverCompleteInput) {
    const booking = await bookingRepository.driverComplete({
      bookingId,
      driverUserId,
      manualFallback: input.manualFallback,
      lat: input.lat,
      lng: input.lng,
      accuracyM: input.accuracyM,
    });
    emitBookingSync(booking);
    return booking;
  },

  async dispute(passengerId: string, bookingId: string, reason: string) {
    const booking = await bookingRepository.disputeBooking({
      bookingId,
      passengerId,
      reason,
    });
    emitBookingSync(booking);
    return booking;
  },

  /**
   * Gives every unpaid MoMo prompt 10 minutes. The provider is asked one last
   * time (the webhook may have been lost); anything still unpaid is cancelled
   * so the seat request does not linger.
   */
  async expireStalePendingPayments() {
    const cutoff = new Date(Date.now() - 10 * 60 * 1000);
    const stale = await bookingRepository.listStalePendingPayments(cutoff);
    for (const item of stale) {
      await webhooksService.reconcileBookingPayment(item.id);
      const latest = await bookingRepository.findById(item.id);
      if (latest && latest.status === 'PENDING_PAYMENT') {
        const cancelled = await bookingRepository
          .cancelBooking({
            bookingId: item.id,
            passengerId: item.passengerId,
            reason: 'Mobile money payment was not approved in time',
          })
          .catch(() => null);
        if (cancelled) emitBookingSync(cancelled);
      }
    }
  },

  async processAutoCompletions(referenceNow?: Date) {
    const completed = await bookingRepository.processAutoCompletions(referenceNow);
    for (const booking of completed) {
      emitBookingSync(booking);
      if (booking.paymentStatus === 'RELEASED') {
        eventsHub.emitToUser(booking.journey.driverProfile.userId, 'wallet:updated', {
          bookingId: booking.id,
        });
      }
    }
    return completed;
  },
};
