import {
  Authorized,
  Body,
  CurrentUser,
  Get,
  JsonController,
  Param,
  Post,
  Req,
} from 'routing-controllers';
import type { Request } from 'express';
import { env } from '../../config/env.js';
import { AUTH } from '../../constants/auth.js';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { sessionCookieOptions } from '../../utils/sessionCookie.js';
import { created } from '../../utils/apiResponse.js';
import { reviewsService } from '../reviews/reviews.service.js';
import { CreateReviewDto } from '../reviews/reviews.dto.js';
import { bookingService } from './bookings.service.js';
import {
  BookingLocationDto,
  CancelBookingDto,
  CreateBookingDto,
  DisputeBookingDto,
  DriverCompleteDto,
  GuestBookingDto,
  RespondBookingDto,
} from './bookings.dto.js';

@JsonController('/bookings')
export class BookingsController {
  @Authorized()
  @Get('/me')
  async listMine(@CurrentUser() user: AuthenticatedUser) {
    const bookings = await bookingService.listMine(user.id);
    return { bookings };
  }

  @Authorized()
  @Get('/:id')
  async getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const booking = await bookingService.getById(id, user.id, user.role);
    return { booking };
  }

  /**
   * Asks the payment provider for the latest mobile-money status. Used by the
   * booking page while the payer still has to enter the PIN.
   */
  @Authorized()
  @Get('/:id/payment')
  async refreshPayment(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const booking = await bookingService.refreshPayment(id, user.id, user.role);
    return { booking };
  }

  /** The passenger rates the driver once the ride is completed. */
  @Authorized()
  @Post('/:id/review')
  async createReview(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: CreateReviewDto }) body: CreateReviewDto
  ) {
    const review = await reviewsService.createForBooking(user.id, id, body);
    return created({ review });
  }

  @Authorized()
  @Get('/:id/review')
  async getReview(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const review = await reviewsService.getForBooking(id, user.id, user.role);
    return { review };
  }

  @Authorized()
  @Post('/')
  async create(@CurrentUser() user: AuthenticatedUser, @Body({ validate: true, type: CreateBookingDto }) body: CreateBookingDto) {
    const booking = await bookingService.createRequest(user.id, body);
    return created({ booking });
  }

  /**
   * No-account booking. Creates or reuses a light passenger record keyed by
   * phone, then opens a normal session so the guest can open the booking page.
   */
  @Post('/guest')
  async createGuest(@Body({ validate: true, type: GuestBookingDto }) body: GuestBookingDto, @Req() req: Request) {
    const result = await bookingService.createGuestRequest(body);
    req.res?.cookie(env.COOKIE_NAME, result.token, sessionCookieOptions());
    return created({ booking: result.booking, user: result.user, token: result.token });
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Post('/:id/respond')
  async respond(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: RespondBookingDto }) body: RespondBookingDto
  ) {
    const booking = await bookingService.respond(user.id, id, body.action);
    return { booking };
  }

  @Authorized()
  @Post('/:id/cancel')
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: CancelBookingDto }) body: CancelBookingDto
  ) {
    const booking = await bookingService.cancel(user.id, id, body.reason);
    return { booking };
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Post('/:id/request-start')
  async requestStart(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const booking = await bookingService.requestStart(user.id, id);
    return { booking };
  }

  @Authorized()
  @Post('/:id/confirm-start')
  async confirmStart(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const booking = await bookingService.confirmStart(user.id, id);
    return { booking };
  }

  @Authorized()
  @Post('/:id/location')
  async updateLocation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: BookingLocationDto }) body: BookingLocationDto
  ) {
    return bookingService.updateLocation(user.id, id, body);
  }

  @Authorized()
  @Post('/:id/passenger-complete')
  async passengerComplete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return bookingService.passengerComplete(user.id, id);
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Post('/:id/driver-complete')
  async driverComplete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: DriverCompleteDto }) body: DriverCompleteDto
  ) {
    const booking = await bookingService.driverComplete(user.id, id, body);
    return { booking };
  }

  @Authorized()
  @Post('/:id/dispute')
  async dispute(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: DisputeBookingDto }) body: DisputeBookingDto
  ) {
    const booking = await bookingService.dispute(user.id, id, body.reason);
    return { booking };
  }
}

@JsonController('/driver/bookings')
@Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
export class DriverBookingsController {
  @Get('/')
  async list(@CurrentUser() user: AuthenticatedUser) {
    const bookings = await bookingService.listDriverRequests(user.id);
    return { bookings };
  }
}
