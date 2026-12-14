import { driverRepository } from '../drivers/drivers.repository.js';
import { journeyRepository } from './journeys.repository.js';
import { locationsRepository } from '../locations/locations.repository.js';
import { rideRequestsService } from '../ride-requests/ride-requests.service.js';
import { AppError } from '../../utils/appError.js';
import type {
  CreateJourneyInput,
  ListJourneysQuery,
  UpdateJourneyInput,
  UpdateJourneyLocationInput,
} from './journeys.dto.js';
import { eventsHub } from '../events/events.hub.js';

export const journeyService = {
  listPublic(query: ListJourneysQuery) {
    return journeyRepository.listPublic(query);
  },

  async getById(id: string) {
    const journey = await journeyRepository.findById(id);
    if (!journey) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
    }
    return journey;
  },

  async listMine(userId: string) {
    const driverProfile = await driverRepository.findProfileByUserId(userId);
    if (!driverProfile) {
      return [];
    }
    return journeyRepository.listByDriverProfile(driverProfile.id);
  },

  async create(userId: string, input: CreateJourneyInput) {
    const driverProfile = await driverRepository.findProfileByUserId(userId);
    if (!driverProfile) {
      throw new AppError(
        400,
        'DRIVER_PROFILE_REQUIRED',
        'Complete your driver profile before publishing a trip'
      );
    }

    const vehicle = await driverRepository.findVehicleById(input.vehicleId);
    if (!vehicle || vehicle.driverProfileId !== driverProfile.id) {
      throw new AppError(404, 'VEHICLE_NOT_FOUND', 'Selected vehicle was not found');
    }
    if (!vehicle.isActive) {
      throw new AppError(400, 'VEHICLE_INACTIVE', 'Cannot publish a trip with an inactive vehicle');
    }

    if (input.totalSeats > vehicle.seatCapacity) {
      throw new AppError(
        400,
        'SEATS_EXCEED_CAPACITY',
        `Offered seats (${input.totalSeats}) cannot exceed vehicle capacity (${vehicle.seatCapacity})`
      );
    }

    let departureAt: Date | null = null;
    if (input.departureAt) {
      departureAt = new Date(input.departureAt);
      if (Number.isNaN(departureAt.getTime()) || departureAt <= new Date()) {
        throw new AppError(400, 'INVALID_DEPARTURE', 'Departure date and time must be in the future');
      }
    } else if (input.isFlexibleDeparture === false) {
      throw new AppError(
        400,
        'DEPARTURE_REQUIRED',
        'Provide a departure date and time or enable flexible departure'
      );
    }

    let originName = input.originName;
    let originLat = input.originLat;
    let originLng = input.originLng;
    let resolvedArea = input.areaName?.trim() || null;

    if (input.originLocationId) {
      const loc = await locationsRepository.findById(input.originLocationId);
      if (!loc) {
        throw new AppError(400, 'INVALID_ORIGIN', 'Selected origin location does not exist');
      }
      if (!originName) originName = loc.name;
      if (originLat === undefined) originLat = Number(loc.latitude);
      if (originLng === undefined) originLng = Number(loc.longitude);
      if (!resolvedArea) resolvedArea = loc.district;
    }

    const customOriginName = !input.originLocationId ? input.originName?.trim() : '';
    if (customOriginName && (originLat === undefined || originLng === undefined)) {
      // No listed place and no map pin. The server gives the typed place the
      // centre of Rwanda as its point. The name is what users see.
      originName = customOriginName;
      originLat = -1.9403;
      originLng = 29.8739;
    }

    let destinationName = input.destinationName;
    let destinationLat = input.destinationLat;
    let destinationLng = input.destinationLng;
    if (input.destinationLocationId) {
      const loc = await locationsRepository.findById(input.destinationLocationId);
      if (!loc) {
        throw new AppError(
          400,
          'INVALID_DESTINATION',
          'Selected destination location does not exist'
        );
      }
      if (!destinationName) destinationName = loc.name;
      if (destinationLat === undefined) destinationLat = Number(loc.latitude);
      if (destinationLng === undefined) destinationLng = Number(loc.longitude);
    }

    const customDestinationName = !input.destinationLocationId ? destinationName?.trim() : '';
    if (customDestinationName && (destinationLat === undefined || destinationLng === undefined)) {
      destinationName = customDestinationName;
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
      throw new AppError(
        400,
        'MISSING_LOCATIONS',
        'Origin area and destination with coordinates are required'
      );
    }

    const createdJourney = await journeyRepository.create({
      driverProfileId: driverProfile.id,
      vehicleId: vehicle.id,
      originLocationId: input.originLocationId ?? null,
      destinationLocationId: input.destinationLocationId ?? null,
      areaName: resolvedArea || originName,
      originName,
      originLat,
      originLng,
      destinationName,
      destinationLat,
      destinationLng,
      pickupDescription: input.pickupDescription?.trim() || null,
      pickupRadiusKm: input.pickupRadiusKm ?? 5,
      acceptsEnRoutePickups: input.acceptsEnRoutePickups ?? true,
      isFlexibleDeparture: input.isFlexibleDeparture ?? departureAt === null,
      instantBook: input.instantBook ?? false,
      departureAt,
      currentLat: originLat,
      currentLng: originLng,
      currentLocationName: resolvedArea || originName,
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
      pricePerSeatRwf: input.pricePerSeatRwf,
      description: input.description ?? null,
    });

    await rideRequestsService
      .matchOpenRequestsToJourney({
        journeyId: createdJourney.id,
        originLocationId: input.originLocationId ?? null,
        destinationLocationId: input.destinationLocationId ?? null,
        originName,
        originLat,
        originLng,
        destinationName,
        destinationLat,
        destinationLng,
        availableSeats: input.totalSeats,
        fulfillRequestId: input.fulfillRequestId ?? null,
      })
      .catch(() => {
        // Never block journey creation if background request matching encounters an error.
      });

    return createdJourney;
  },

  async update(userId: string, journeyId: string, input: UpdateJourneyInput) {
    const driverProfile = await driverRepository.findProfileByUserId(userId);
    const journey = await journeyRepository.findById(journeyId);

    if (!journey || !driverProfile || journey.driverProfileId !== driverProfile.id) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
    }

    if (journey.status !== 'SCHEDULED' && journey.status !== 'IN_PROGRESS') {
      throw new AppError(400, 'JOURNEY_LOCKED', 'Completed or cancelled trips cannot be edited');
    }

    let nextDeparture: Date | null | undefined;
    if (input.departureAt === null) {
      nextDeparture = null;
    } else if (input.departureAt) {
      nextDeparture = new Date(input.departureAt);
      if (Number.isNaN(nextDeparture.getTime()) || nextDeparture <= new Date()) {
        throw new AppError(400, 'INVALID_DEPARTURE', 'Departure date and time must be in the future');
      }
    }

    let nextTotalSeats: number | undefined;
    let nextAvailableSeats: number | undefined;
    if (input.totalSeats !== undefined) {
      if (input.totalSeats > journey.vehicle.seatCapacity) {
        throw new AppError(
          400,
          'SEATS_EXCEED_CAPACITY',
          'Offered seats cannot exceed vehicle seat capacity'
        );
      }
      const bookedSeats = journey.totalSeats - journey.availableSeats;
      if (input.totalSeats < bookedSeats) {
        throw new AppError(
          400,
          'SEATS_BELOW_BOOKED',
          `Total seats cannot be reduced below currently occupied seats (${bookedSeats})`
        );
      }
      nextTotalSeats = input.totalSeats;
      nextAvailableSeats = input.totalSeats - bookedSeats;
    }

    return journeyRepository.update(journeyId, {
      ...(input.areaName !== undefined ? { areaName: input.areaName } : {}),
      ...(input.pickupDescription !== undefined
        ? { pickupDescription: input.pickupDescription?.trim() || null }
        : {}),
      ...(input.pickupRadiusKm !== undefined ? { pickupRadiusKm: input.pickupRadiusKm } : {}),
      ...(input.acceptsEnRoutePickups !== undefined
        ? { acceptsEnRoutePickups: input.acceptsEnRoutePickups }
        : {}),
      ...(input.isFlexibleDeparture !== undefined
        ? { isFlexibleDeparture: input.isFlexibleDeparture }
        : {}),
      ...(input.instantBook !== undefined ? { instantBook: input.instantBook } : {}),
      ...(nextDeparture !== undefined ? { departureAt: nextDeparture } : {}),
      ...(input.pricePerSeatRwf !== undefined ? { pricePerSeatRwf: input.pricePerSeatRwf } : {}),
      ...(nextTotalSeats !== undefined ? { totalSeats: nextTotalSeats } : {}),
      ...(nextAvailableSeats !== undefined ? { availableSeats: nextAvailableSeats } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
    });
  },

  async updateLiveLocation(
    userId: string,
    journeyId: string,
    input: UpdateJourneyLocationInput
  ) {
    const driverProfile = await driverRepository.findProfileByUserId(userId);
    const journey = await journeyRepository.findById(journeyId);

    if (!journey || !driverProfile || journey.driverProfileId !== driverProfile.id) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
    }

    if (journey.status === 'COMPLETED' || journey.status === 'CANCELLED') {
      throw new AppError(400, 'JOURNEY_CLOSED', 'Cannot update location on a finished trip');
    }

    const updated = await journeyRepository.updateLiveLocation(
      journeyId,
      input.lat,
      input.lng,
      input.locationName
    );

    const passengerIds = await journeyRepository.listActiveBookingPassengers(journeyId);
    for (const pid of passengerIds) {
      eventsHub.emitToUser(pid, 'journey:location', {
        journeyId,
        lat: input.lat,
        lng: input.lng,
        locationName: input.locationName ?? null,
      });
    }

    return updated;
  },

  async cancel(userId: string, journeyId: string, reason?: string | null) {
    const driverProfile = await driverRepository.findProfileByUserId(userId);
    const journey = await journeyRepository.findById(journeyId);

    if (!journey || !driverProfile || journey.driverProfileId !== driverProfile.id) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
    }

    if (journey.status !== 'SCHEDULED') {
      throw new AppError(400, 'CANNOT_CANCEL_JOURNEY', 'Only scheduled journeys can be cancelled');
    }

    return journeyRepository.cancelWithBookings(journeyId, reason);
  },

  async updateStatus(userId: string, journeyId: string, status: 'IN_PROGRESS' | 'COMPLETED') {
    const driverProfile = await driverRepository.findProfileByUserId(userId);
    const journey = await journeyRepository.findById(journeyId);

    if (!journey || !driverProfile || journey.driverProfileId !== driverProfile.id) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
    }

    if (status === 'IN_PROGRESS' && journey.status !== 'SCHEDULED') {
      throw new AppError(400, 'INVALID_STATUS_TRANSITION', 'Only scheduled journeys can start');
    }
    if (
      status === 'COMPLETED' &&
      journey.status !== 'IN_PROGRESS' &&
      journey.status !== 'SCHEDULED'
    ) {
      throw new AppError(
        400,
        'INVALID_STATUS_TRANSITION',
        'Journey cannot be marked completed from its current status'
      );
    }

    return journeyRepository.updateStatus(journeyId, status);
  },
};
