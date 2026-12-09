import { bookingRepository } from '../repositories/booking.repository.js';
import { AppError } from '../utils/appError.js';
import type { CreateBookingInput } from '../validators/booking.validator.js';
import { eventsHub } from './eventsHub.js';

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
    const booking = await bookingRepository.createRequest({
      journeyId: input.journeyId,
      passengerId,
      seatsRequested: input.seatsRequested,
      pickupNote: input.pickupNote,
      passengerPickupLat: input.passengerPickupLat,
      passengerPickupLng: input.passengerPickupLng,
      paymentMethod: input.paymentMethod,
    });

    eventsHub.emitToUser(booking.journey.driverProfile.userId, 'booking:updated', {
      bookingId: booking.id,
      status: booking.status,
    });

    return booking;
  },

  async respond(driverUserId: string, bookingId: string, action: 'ACCEPT' | 'REJECT') {
    const booking = await bookingRepository.respondToRequest({
      bookingId,
      driverUserId,
      action,
    });

    eventsHub.emitToUser(booking.passengerId, 'booking:updated', {
      bookingId: booking.id,
      status: booking.status,
    });
    eventsHub.emitToUser(driverUserId, 'booking:updated', {
      bookingId: booking.id,
      status: booking.status,
    });

    return booking;
  },

  async cancel(passengerId: string, bookingId: string, reason?: string | null) {
    const booking = await bookingRepository.cancelBooking({
      bookingId,
      passengerId,
      reason,
    });

    eventsHub.emitToUser(booking.journey.driverProfile.userId, 'booking:updated', {
      bookingId: booking.id,
      status: booking.status,
    });
    eventsHub.emitToUser(passengerId, 'booking:updated', {
      bookingId: booking.id,
      status: booking.status,
    });

    return booking;
  },
};
