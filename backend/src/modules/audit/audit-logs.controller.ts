import { Controller, Get, Query } from '@nestjs/common';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuditLogsService, type AuditLogQueryDto } from './audit-logs.service';

@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @RequirePermissions('audit:view')
  @Get()
  findAll(@Query() query: AuditLogQueryDto) {
    return this.auditLogsService.queryLogs(query);
  }
}
