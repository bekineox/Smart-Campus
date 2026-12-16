import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  CreatePreventiveScheduleSchema,
  UpdatePreventiveScheduleSchema,
  type AuthenticatedUser,
  type CreatePreventiveScheduleDto,
  type UpdatePreventiveScheduleDto,
} from '@smart-campus/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PreventiveService } from './preventive.service';

@Controller('preventive')
@RequirePermissions('preventive:manage')
export class PreventiveController {
  constructor(private readonly preventiveService: PreventiveService) {}

  @Get()
  getOverview(
    @CurrentUser() user: AuthenticatedUser,
    @Query('windowDays') windowDaysRaw?: string,
  ) {
    const parsed = Number(windowDaysRaw ?? '30');
    const windowDays = Number.isFinite(parsed) ? parsed : 30;
    return this.preventiveService.getOverviewForUser(user, windowDays);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreatePreventiveScheduleSchema))
    body: CreatePreventiveScheduleDto,
    @Req() req: Request,
  ) {
    return this.preventiveService.createOrUpdateSchedule(user, body, req);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdatePreventiveScheduleSchema))
    body: UpdatePreventiveScheduleDto,
    @Req() req: Request,
  ) {
    return this.preventiveService.updateSchedule(user, id, body, req);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.preventiveService.deleteSchedule(user, id, req);
  }

  @Post(':id/run')
  @HttpCode(HttpStatus.CREATED)
  triggerRun(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.preventiveService.triggerScheduleRun(user, id, req);
  }
}
