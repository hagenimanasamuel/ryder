import {
  Authorized,
  Body,
  CurrentUser,
  Get,
  JsonController,
  Param,
  Patch,
  Post,
} from 'routing-controllers';
import { AUTH } from '../../constants/auth.js';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { adminService } from './admin.service.js';
import {
  ProcessWithdrawalDto,
  ResolveDisputeDto,
  ResolveReportDto,
  ReviewVerificationDto,
  UpdateUserStatusDto,
} from './admin.dto.js';
import { CancelJourneyDto } from '../journeys/journeys.dto.js';

@JsonController('/admin')
@Authorized(AUTH.ROLE_ADMIN)
export class AdminController {
  @Get('/overview')
  async overview() {
    const overview = await adminService.getOverview();
    return { overview };
  }

  @Get('/financials')
  async financials() {
    return adminService.getFinancials();
  }

  @Patch('/withdrawals/:id')
  async processWithdrawal(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: ProcessWithdrawalDto }) body: ProcessWithdrawalDto
  ) {
    const withdrawal = await adminService.processWithdrawal({
      adminId: user.id,
      withdrawalId: id,
      status: body.status,
      referenceCode: body.referenceCode,
      notes: body.notes,
      disburseViaKeyypress: body.disburseViaKeyypress,
    });
    return { withdrawal };
  }

  @Post('/disputes/:bookingId/resolve')
  async resolveDispute(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId') bookingId: string,
    @Body({ validate: true, type: ResolveDisputeDto }) body: ResolveDisputeDto
  ) {
    const booking = await adminService.resolveDispute({
      bookingId,
      adminId: user.id,
      resolution: body.resolution,
      notes: body.notes,
    });
    return { booking };
  }

  @Get('/users')
  async listUsers() {
    const users = await adminService.listUsers();
    return { users };
  }

  @Patch('/users/:id/status')
  async updateUserStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: UpdateUserStatusDto }) body: UpdateUserStatusDto
  ) {
    const updated = await adminService.updateUserStatus(user.id, id, body.status);
    return { user: updated };
  }

  @Get('/verifications')
  async listVerifications() {
    const driverProfiles = await adminService.listDriverVerifications();
    return { driverProfiles };
  }

  @Post('/verifications/:driverProfileId/review')
  async reviewVerification(
    @CurrentUser() user: AuthenticatedUser,
    @Param('driverProfileId') driverProfileId: string,
    @Body({ validate: true, type: ReviewVerificationDto }) body: ReviewVerificationDto
  ) {
    return adminService.reviewDriverVerification({
      driverProfileId,
      reviewerId: user.id,
      decision: body.decision,
      reviewNotes: body.reviewNotes,
    });
  }

  @Get('/vehicles')
  async listVehicles() {
    const vehicles = await adminService.listVehicles();
    return { vehicles };
  }

  @Get('/journeys')
  async listJourneys() {
    const journeys = await adminService.listJourneys();
    return { journeys };
  }

  @Post('/journeys/:id/cancel')
  async cancelJourney(
    @Param('id') id: string,
    @Body({ validate: true, type: CancelJourneyDto }) body: CancelJourneyDto
  ) {
    const journey = await adminService.cancelJourney(id, body.reason);
    return { journey };
  }

  @Get('/bookings')
  async listBookings() {
    const bookings = await adminService.listBookings();
    return { bookings };
  }

  @Get('/reports')
  async listReports() {
    const reports = await adminService.listReports();
    return { reports };
  }

  @Patch('/reports/:id')
  async resolveReport(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: ResolveReportDto }) body: ResolveReportDto
  ) {
    const report = await adminService.resolveReport({
      reportId: id,
      resolverId: user.id,
      status: body.status,
      adminNotes: body.adminNotes,
    });
    return { report };
  }
}
