import { Module } from '@nestjs/common';
import { BuildingWatchService } from './building-watch.service';
import { WorkBlockerService } from './work-blocker.service';

@Module({
  providers: [WorkBlockerService, BuildingWatchService],
  exports: [WorkBlockerService, BuildingWatchService],
})
export class IssuesCoreModule {}
