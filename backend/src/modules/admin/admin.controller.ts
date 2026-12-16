import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  AdminBulkTriageSchema,
  IssueCategoryEnum,
  UpdateSlaPolicySchema,
  UpdateSystemConfigSchema,
  UpsertRoutingRuleSchema,
  type AdminBulkTriageDto,
  type AuthenticatedUser,
  type UpdateSlaPolicyDto,
  type UpdateSystemConfigDto,
  type UpsertRoutingRuleDto,
} from '@smart-campus/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AdminBulkTriageService } from './admin-bulk-triage.service';
import { RoutingService } from './routing.service';
import { SlaPolicyService } from './sla-policy.service';
import { SystemConfigService } from './system-config.service';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly bulkTriageService: AdminBulkTriageService,
    private readonly routingService: RoutingService,
    private readonly slaPolicyService: SlaPolicyService,
    private readonly systemConfigService: SystemConfigService,
  ) {}

  @Post('issues/bulk')
  @RequirePermissions('manage', 'issues:assign')
  @HttpCode(HttpStatus.OK)
  bulkTriage(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AdminBulkTriageSchema)) body: AdminBulkTriageDto,
    @Req() req: Request,
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.bulkTriageService.bulkTriage(user, body, req);
  }

  @Get('routing-rules')
  @RequirePermissions('routing:manage')
  listRoutingRules() {
    return this.routingService.listRulesWithDepartments();
  }

  @Put('routing-rules')
  @RequirePermissions('routing:manage')
  upsertRoutingRule(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpsertRoutingRuleSchema)) body: UpsertRoutingRuleDto,
    @Req() req: Request,
  ) {
    return this.routingService.upsertRule(user, body, req);
  }

  @Delete('routing-rules')
  @RequirePermissions('routing:manage')
  deleteRoutingRule(
    @CurrentUser() user: AuthenticatedUser,
    @Query('category') queryCategory: string | undefined,
    @Body() body: { category?: unknown } | undefined,
    @Req() req: Request,
  ) {
    const rawCategory = queryCategory ?? (body?.category !== undefined ? String(body.category) : '');
    const category = IssueCategoryEnum.parse(rawCategory);
    return this.routingService.deleteRule(user, category, req);
  }

  @Post('routing-rules/apply')
  @RequirePermissions('routing:manage')
  @HttpCode(HttpStatus.OK)
  applyRoutingRules(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.routingService.applyRulesToUnassigned(user, req);
  }

  @Get('sla-policy')
  @RequirePermissions('sla:manage')
  getSlaPolicy() {
    return this.slaPolicyService.getPolicy();
  }

  @Put('sla-policy')
  @RequirePermissions('sla:manage')
  updateSlaPolicy(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpdateSlaPolicySchema)) body: UpdateSlaPolicyDto,
    @Req() req: Request,
  ) {
    return this.slaPolicyService.updatePolicy(user, body, req);
  }

  @Post('sla-policy/sweep')
  @RequirePermissions('sla:manage')
  @HttpCode(HttpStatus.OK)
  runSlaSweep(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.slaPolicyService.runWatchdogSweep(user, req);
  }

  @Get('system-settings')
  @RequirePermissions('system:manage')
  @Header('Cache-Control', 'no-store')
  async getSystemSettings() {
    const [config, diagnostics] = await Promise.all([
      this.systemConfigService.getConfig(),
      this.systemConfigService.getDiagnostics(),
    ]);
    return { config, diagnostics };
  }

  @Patch('system-settings')
  @RequirePermissions('system:manage')
  async updateSystemSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpdateSystemConfigSchema)) body: UpdateSystemConfigDto,
    @Req() req: Request,
  ) {
    const config = await this.systemConfigService.updateConfig(user, body, req);
    const diagnostics = await this.systemConfigService.getDiagnostics();
    return { config, diagnostics };
  }
}
