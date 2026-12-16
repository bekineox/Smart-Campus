import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Query,
} from '@nestjs/common';
import { isAnalyticsRange, type AnalyticsRange, type AuthenticatedUser } from '@smart-campus/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  RequireAnyPermission,
  RequirePermissions,
} from '../../common/decorators/permissions.decorator';
import { PreventiveService } from '../preventive/preventive.service';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly preventiveService: PreventiveService,
  ) {}

  @Get('admin')
  @RequirePermissions('manage')
  async getAdminOverview(
    @CurrentUser() user: AuthenticatedUser,
    @Query('range') rawRange?: string,
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }

    let range: AnalyticsRange = 'all';
    if (rawRange) {
      if (!isAnalyticsRange(rawRange)) {
        throw new BadRequestException('Invalid analytics range. Use 7d, 30d, 90d, or all.');
      }
      range = rawRange;
    }

    return this.dashboardService.getAdminOverview(range);
  }

  @Get('department')
  @RequireAnyPermission('issues:view-assigned', 'issues:view-all')
  async getDepartmentOverview(@CurrentUser() user: AuthenticatedUser) {
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }

    if (user.role === 'ADMIN' || (user.isManager && user.departmentId)) {
      await this.preventiveService
        .runDueSchedules({
          departmentId: user.role === 'STAFF' ? user.departmentId! : undefined,
          fallbackActorId: user.id,
          limit: 10,
        })
        .catch(() => null);
    }

    return this.dashboardService.getDepartmentOverview(user);
  }

  @Get('student')
  @RequirePermissions('issues:view-own')
  async getStudentOverview(@CurrentUser() user: AuthenticatedUser) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenException('Forbidden');
    }
    return this.dashboardService.getStudentOverview(user.id);
  }
}
