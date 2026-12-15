import { Module } from '@nestjs/common';
import { IssuesModule } from '../issues/issues.module';
import { PreventiveModule } from '../preventive/preventive.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [IssuesModule, PreventiveModule],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
