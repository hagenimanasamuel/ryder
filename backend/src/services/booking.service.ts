import { bookingRepository } from '../repositories/booking.repository.js';
import { AppError } from '../utils/appError.js';
import type {
  BookingLocationInput,
  CreateBookingInput,
  DriverCompleteInput,
} from '../validators/booking.validator.js';
import { eventsHub } from './eventsHub.js';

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
      passengerDropoffLat: input.passengerDropoffLat,
      passengerDropoffLng: input.passengerDropoffLng,
      passengerDropoffName: input.passengerDropoffName,
      paymentMethod: input.paymentMethod,
    });

    emitBookingSync(booking);
    return booking;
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
