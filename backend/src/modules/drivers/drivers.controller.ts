import {
  Authorized,
  Body,
  CurrentUser,
  Get,
  JsonController,
  Param,
  Patch,
  Post,
  Put,
} from 'routing-controllers';
import { AUTH } from '../../constants/auth.js';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { created } from '../../utils/apiResponse.js';
import { driverService } from './drivers.service.js';
import {
  CreateVehicleDto,
  SubmitVerificationDto,
  UpdateVehicleDto,
  UpsertDriverProfileDto,
} from './drivers.dto.js';

@JsonController('/driver')
@Authorized([AUTH.ROLE_DRIVER, AUTH.ROLE_ADMIN])
export class DriversController {
  @Get('/profile')
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    const driverProfile = await driverService.getProfile(user.id);
    return { driverProfile };
  }

  @Put('/profile')
  async upsertProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ validate: true, type: UpsertDriverProfileDto }) body: UpsertDriverProfileDto
  ) {
    const driverProfile = await driverService.upsertProfile(user.id, body);
    return { driverProfile };
  }

  @Post('/verification')
  async submitVerification(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ validate: true, type: SubmitVerificationDto }) body: SubmitVerificationDto
  ) {
    return created(await driverService.submitVerification(user.id, body));
  }

  @Get('/vehicles')
  async listVehicles(@CurrentUser() user: AuthenticatedUser) {
    const vehicles = await driverService.listVehicles(user.id);
    return { vehicles };
  }

  @Post('/vehicles')
  async addVehicle(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ validate: true, type: CreateVehicleDto }) body: CreateVehicleDto
  ) {
    const vehicle = await driverService.addVehicle(user.id, body);
    return created({ vehicle });
  }

  @Patch('/vehicles/:id')
  async updateVehicle(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: UpdateVehicleDto }) body: UpdateVehicleDto
  ) {
    const vehicle = await driverService.updateVehicle(user.id, id, body);
    return { vehicle };
  }
}
