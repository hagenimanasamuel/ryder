import {
  Authorized,
  Body,
  CurrentUser,
  Get,
  JsonController,
  Param,
  Patch,
  Post,
  QueryParams,
} from 'routing-controllers';
import { AUTH } from '../../constants/auth.js';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { created, ok } from '../../utils/apiResponse.js';
import { journeyService } from './journeys.service.js';
import {
  CancelJourneyDto,
  CreateJourneyDto,
  ListJourneysQueryDto,
  UpdateJourneyDto,
  UpdateJourneyLocationDto,
  UpdateJourneyStatusDto,
} from './journeys.dto.js';

@JsonController('/journeys')
export class JourneysController {
  @Get('/')
  async list(@QueryParams({ type: ListJourneysQueryDto }) query: ListJourneysQueryDto) {
    const result = await journeyService.listPublic(query);
    return ok(
      { journeys: result.journeys },
      { total: result.total, page: result.page, limit: result.limit }
    );
  }

  @Get('/:id')
  async getById(@Param('id') id: string) {
    const journey = await journeyService.getById(id);
    return { journey };
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Post('/')
  async create(@CurrentUser() user: AuthenticatedUser, @Body({ validate: true, type: CreateJourneyDto }) body: CreateJourneyDto) {
    const journey = await journeyService.create(user.id, body);
    return created({ journey });
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Patch('/:id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: UpdateJourneyDto }) body: UpdateJourneyDto
  ) {
    const journey = await journeyService.update(user.id, id, body);
    return { journey };
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Patch('/:id/location')
  async updateLiveLocation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: UpdateJourneyLocationDto }) body: UpdateJourneyLocationDto
  ) {
    const journey = await journeyService.updateLiveLocation(user.id, id, body);
    return { journey };
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Post('/:id/cancel')
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: CancelJourneyDto }) body: CancelJourneyDto
  ) {
    const journey = await journeyService.cancel(user.id, id, body.reason);
    return { journey };
  }

  @Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
  @Patch('/:id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: UpdateJourneyStatusDto }) body: UpdateJourneyStatusDto
  ) {
    const journey = await journeyService.updateStatus(user.id, id, body.status);
    return { journey };
  }
}

@JsonController('/driver/journeys')
@Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
export class DriverJourneysController {
  @Get('/')
  async listMine(@CurrentUser() user: AuthenticatedUser) {
    const journeys = await journeyService.listMine(user.id);
    return { journeys };
  }
}
