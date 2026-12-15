import { locationsRepository } from '../locations/locations.repository.js';
import { journeyRepository } from '../journeys/journeys.repository.js';
import { driverRepository } from '../drivers/drivers.repository.js';
import { eventsHub } from '../events/events.hub.js';
import { AppError } from '../../utils/appError.js';
import type { CreateRideRequestInput, ListRideRequestsQuery } from './ride-requests.dto.js';
import { rideRequestsRepository } from './ride-requests.repository.js';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function namesRoughlyMatch(a: string, b: string): boolean {
  const left = a.trim().toLowerCase();
  const right = b.trim().toLowerCase();
  if (!left || !right) return false;
  return left.includes(right) || right.includes(left);
}

export const rideRequestsService = {
  listOpen(query: ListRideRequestsQuery) {
    return rideRequestsRepository.listOpen(query);
  },

  listMine(passengerId: string) {
    return rideRequestsRepository.listByPassenger(passengerId);
  },

  async create(passengerId: string, input: CreateRideRequestInput) {
    let originName = input.originName?.trim();
    let originLat = input.originLat;
    let originLng = input.originLng;

    if (input.originLocationId) {
      const loc = await locationsRepository.findById(input.originLocationId);
      if (!loc) {
        throw new AppError(400, 'INVALID_ORIGIN', 'Selected origin location does not exist');
      }
      if (!originName) originName = loc.name;
      if (originLat === undefined) originLat = Number(loc.latitude);
      if (originLng === undefined) originLng = Number(loc.longitude);
    }

    if (originName && (originLat === undefined || originLng === undefined)) {
      originLat = -1.9403;
      originLng = 29.8739;
    }

    let destinationName = input.destinationName?.trim();
    let destinationLat = input.destinationLat;
    let destinationLng = input.destinationLng;

    if (input.destinationLocationId) {
      const loc = await locationsRepository.findById(input.destinationLocationId);
      if (!loc) {
        throw new AppError(400, 'INVALID_DESTINATION', 'Selected destination location does not exist');
      }
      if (!destinationName) destinationName = loc.name;
      if (destinationLat === undefined) destinationLat = Number(loc.latitude);
      if (destinationLng === undefined) destinationLng = Number(loc.longitude);
    }

    if (destinationName && (destinationLat === undefined || destinationLng === undefined)) {
      destinationLat = -1.9403;
      destinationLng = 29.8739;
    }

    if (
      !originName ||
      originLat === undefined ||
      originLng === undefined ||
      !destinationName ||
      destinationLat === undefined ||
      destinationLng === undefined
    ) {
      throw new AppError(400, 'MISSING_LOCATIONS', 'Departure and destination are required');
    }

    const travelDate = new Date(input.travelDate);
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (Number.isNaN(travelDate.getTime()) || travelDate < yesterday) {
      throw new AppError(400, 'INVALID_TRAVEL_DATE', 'Choose today or an upcoming travel date');
    }

    return rideRequestsRepository.create({
      passengerId,
      originLocationId: input.originLocationId ?? null,
      destinationLocationId: input.destinationLocationId ?? null,
      originName,
      originLat,
      originLng,
      destinationName,
      destinationLat,
      destinationLng,
      travelDate,
      preferredTimeWindow: input.preferredTimeWindow?.trim() || null,
      seatsNeeded: input.seatsNeeded ?? 1,
      maxPricePerSeatRwf: input.maxPricePerSeatRwf ?? null,
      notes: input.notes?.trim() || null,
    });
  },

  async cancel(passengerId: string, requestId: string) {
    const existing = await rideRequestsRepository.findById(requestId);
    if (!existing) {
      throw new AppError(404, 'RIDE_REQUEST_NOT_FOUND', 'Ride request not found');
    }
    if (existing.passengerId !== passengerId) {
      throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own ride request');
    }
    if (existing.status === 'CANCELLED') {
      return existing;
    }
    return rideRequestsRepository.updateStatus(requestId, { status: 'CANCELLED' });
  },

  async offerJourney(driverUserId: string, requestId: string, journeyId: string) {
    const driverProfile = await driverRepository.findProfileByUserId(driverUserId);
    if (!driverProfile) {
      throw new AppError(400, 'DRIVER_PROFILE_REQUIRED', 'Complete your driver profile first');
    }

    const request = await rideRequestsRepository.findById(requestId);
    if (!request) {
      throw new AppError(404, 'RIDE_REQUEST_NOT_FOUND', 'Ride request not found');
    }
    if (request.status !== 'OPEN' && request.status !== 'MATCHED') {
      throw new AppError(400, 'RIDE_REQUEST_CLOSED', 'This ride request is no longer open');
    }

    const journey = await journeyRepository.findById(journeyId);
    if (!journey || journey.driverProfileId !== driverProfile.id) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Selected trip was not found');
    }
    if (journey.status !== 'SCHEDULED' && journey.status !== 'IN_PROGRESS') {
      throw new AppError(400, 'JOURNEY_NOT_AVAILABLE', 'Selected trip is not active');
    }
    if (journey.availableSeats < request.seatsNeeded) {
      throw new AppError(
        400,
        'INSUFFICIENT_SEATS',
        `This client needs ${request.seatsNeeded} seat(s), while your trip has ${journey.availableSeats}`
      );
    }

    const updated = await rideRequestsRepository.updateStatus(request.id, {
      status: 'MATCHED',
      matchedJourneyId: journey.id,
      matchedAt: new Date(),
    });

    eventsHub.emitToUser(request.passengerId, 'ride-request:matched', {
      rideRequestId: updated.id,
      journeyId: journey.id,
    });

    return updated;
  },

  /**
   * Automatically matches a newly published journey with an explicitly targeted
   * client request (if `fulfillRequestId` was supplied) as well as any open
   * client requests along the same origin/destination corridor (~15 km).
   */
  async matchOpenRequestsToJourney(input: {
    journeyId: string;
    originLocationId: string | null;
    destinationLocationId: string | null;
    originName: string;
    originLat: number;
    originLng: number;
    destinationName: string;
    destinationLat: number;
    destinationLng: number;
    availableSeats: number;
    fulfillRequestId?: string | null;
  }) {
    const now = new Date();

    if (input.fulfillRequestId) {
      const target = await rideRequestsRepository.findById(input.fulfillRequestId);
      if (target && target.status === 'OPEN' && target.seatsNeeded <= input.availableSeats) {
        await rideRequestsRepository.updateStatus(target.id, {
          status: 'MATCHED',
          matchedJourneyId: input.journeyId,
          matchedAt: now,
        });
        eventsHub.emitToUser(target.passengerId, 'ride-request:matched', {
          rideRequestId: target.id,
          journeyId: input.journeyId,
        });
      }
    }

    const candidates = await rideRequestsRepository.findCandidateOpenRequestsForJourney({
      maxSeats: input.availableSeats,
    });

    for (const req of candidates) {
      if (req.id === input.fulfillRequestId) continue;

      const originMatches =
        (input.originLocationId && req.originLocationId === input.originLocationId) ||
        haversineKm(input.originLat, input.originLng, req.originLat, req.originLng) <= 15 ||
        namesRoughlyMatch(input.originName, req.originName);

      const destMatches =
        (input.destinationLocationId && req.destinationLocationId === input.destinationLocationId) ||
        haversineKm(input.destinationLat, input.destinationLng, req.destinationLat, req.destinationLng) <= 15 ||
        namesRoughlyMatch(input.destinationName, req.destinationName);

      if (originMatches && destMatches) {
        await rideRequestsRepository.updateStatus(req.id, {
          status: 'MATCHED',
          matchedJourneyId: input.journeyId,
          matchedAt: now,
        });
        eventsHub.emitToUser(req.passengerId, 'ride-request:matched', {
          rideRequestId: req.id,
          journeyId: input.journeyId,
        });
      }
    }
  },
};
