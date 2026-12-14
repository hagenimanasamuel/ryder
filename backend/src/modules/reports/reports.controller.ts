import { Authorized, Body, CurrentUser, Get, JsonController, Post } from 'routing-controllers';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { created } from '../../utils/apiResponse.js';
import { reportsService } from './reports.service.js';
import { CreateReportDto } from './reports.dto.js';

@JsonController('/reports')
@Authorized()
export class ReportsController {
  @Post('/')
  async create(@CurrentUser() user: AuthenticatedUser, @Body({ validate: true, type: CreateReportDto }) body: CreateReportDto) {
    const report = await reportsService.create(user.id, body);
    return created({ report });
  }

  @Get('/me')
  async listMine(@CurrentUser() user: AuthenticatedUser) {
    const reports = await reportsService.listMine(user.id);
    return { reports };
  }
}
