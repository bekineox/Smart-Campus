import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module';
import { PreventiveModule } from '../preventive/preventive.module';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceService } from './maintenance.service';

@Module({
  imports: [PreventiveModule, AdminModule],
  controllers: [MaintenanceController],
  providers: [MaintenanceService],
})
export class MaintenanceModule {}
