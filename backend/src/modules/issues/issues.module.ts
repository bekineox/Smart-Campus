import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module';
import { CommentCollaborationService } from './comment-collaboration.service';
import { IssueDiscoveryService } from './issue-discovery.service';
import { IssueImpactService } from './issue-impact.service';
import { IssueService } from './issue.service';
import { IssuesCoreModule } from './issues-core.module';
import {
  CategoriesController,
  IssuesController,
  StudentBuildingWatchController,
} from './issues.controller';

@Module({
  imports: [IssuesCoreModule, AdminModule],
  controllers: [IssuesController, CategoriesController, StudentBuildingWatchController],
  providers: [
    IssueService,
    IssueDiscoveryService,
    IssueImpactService,
    CommentCollaborationService,
  ],
  exports: [IssueService, IssueDiscoveryService, IssuesCoreModule],
})
export class IssuesModule {}
