import { AppError } from '../../utils/appError.js';
import { bookingRepository } from '../bookings/bookings.repository.js';
import { reviewsRepository } from './reviews.repository.js';
import type { CreateReviewInput } from './reviews.dto.js';

export const reviewsService = {
  /** A passenger can rate a driver once, after the booking is completed. */
  async createForBooking(passengerId: string, bookingId: string, input: CreateReviewInput) {
    const booking = await bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    }
    if (booking.passengerId !== passengerId) {
      throw new AppError(403, 'FORBIDDEN', 'Only the passenger of this ride can rate the driver');
    }
    if (booking.status !== 'COMPLETED') {
      throw new AppError(400, 'BOOKING_NOT_COMPLETED', 'You can rate the driver after the ride ends');
    }

    const existing = await reviewsRepository.findByBookingId(bookingId);
    if (existing) {
      throw new AppError(409, 'REVIEW_EXISTS', 'You already rated this ride');
    }

    return reviewsRepository.create({
      bookingId,
      driverProfileId: booking.journey.driverProfileId,
      passengerId,
      review: input,
    });
  },

  async getForBooking(bookingId: string, requesterId: string, requesterRole: string) {
    const booking = await bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    }
    const allowed =
      booking.passengerId === requesterId ||
      booking.journey.driverProfile.userId === requesterId ||
      requesterRole === 'ADMIN';
    if (!allowed) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this booking');
    }
    return reviewsRepository.findByBookingId(bookingId);
  },

  listForDriver(driverProfileId: string) {
    return reviewsRepository.listForDriver(driverProfileId);
  },
};
