import { bookingRepository } from '../repositories/booking.repository.js';
import { AppError } from '../utils/appError.js';
import type { CreateBookingInput } from '../validators/booking.validator.js';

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

  createRequest(passengerId: string, input: CreateBookingInput) {
    return bookingRepository.createRequest({
      journeyId: input.journeyId,
      passengerId,
      seatsRequested: input.seatsRequested,
      pickupNote: input.pickupNote,
    });
  },

  respond(driverUserId: string, bookingId: string, action: 'ACCEPT' | 'REJECT') {
    return bookingRepository.respondToRequest({
      bookingId,
      driverUserId,
      action,
    });
  },

  cancel(passengerId: string, bookingId: string, reason?: string | null) {
    return bookingRepository.cancelBooking({
      bookingId,
      passengerId,
      reason,
    });
  },
};
