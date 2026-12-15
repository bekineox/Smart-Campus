import { Module } from '@nestjs/common';
import { IssuesCoreModule } from '../issues/issues-core.module';
import { AdminBulkTriageService } from './admin-bulk-triage.service';
import { AdminController } from './admin.controller';
import { RoutingService } from './routing.service';
import { SlaPolicyService } from './sla-policy.service';
import { SystemConfigService } from './system-config.service';

@Module({
  imports: [IssuesCoreModule],
  controllers: [AdminController],
  providers: [
    AdminBulkTriageService,
    RoutingService,
    SlaPolicyService,
    SystemConfigService,
  ],
  exports: [RoutingService, SlaPolicyService, SystemConfigService],
})
export class AdminModule {}
