import {
  Authorized,
  Body,
  CurrentUser,
  Get,
  JsonController,
  Param,
  Post,
  QueryParams,
} from 'routing-controllers';
import { AUTH } from '../../constants/auth.js';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { created } from '../../utils/apiResponse.js';
import {
  CreateRideRequestDto,
  ListRideRequestsQueryDto,
  OfferJourneyToRequestDto,
} from './ride-requests.dto.js';
import { rideRequestsService } from './ride-requests.service.js';

@JsonController('/ride-requests')
export class RideRequestsController {
  /** Open passenger ride requests so drivers can discover available clients before posting a ride. */
  @Get('/')
  async listOpen(@QueryParams({ type: ListRideRequestsQueryDto }) query: ListRideRequestsQueryDto) {
    const rideRequests = await rideRequestsService.listOpen(query);
    return { rideRequests };
  }

  @Authorized()
  @Get('/me')
  async listMine(@CurrentUser() user: AuthenticatedUser) {
    const rideRequests = await rideRequestsService.listMine(user.id);
    return { rideRequests };
  }

  @Authorized()
  @Post('/')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ validate: true, type: CreateRideRequestDto }) body: CreateRideRequestDto
  ) {
    const rideRequest = await rideRequestsService.create(user.id, body);
    return created({ rideRequest });
  }

  @Authorized()
  @Post('/:id/cancel')
  async cancel(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const rideRequest = await rideRequestsService.cancel(user.id, id);
    return { rideRequest };
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Post('/:id/offer')
  async offerJourney(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: OfferJourneyToRequestDto }) body: OfferJourneyToRequestDto
  ) {
    const rideRequest = await rideRequestsService.offerJourney(user.id, id, body.journeyId);
    return { rideRequest };
  }
}
