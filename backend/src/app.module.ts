import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { CommonModule } from './common/services/common.module';
import { AdminModule } from './modules/admin/admin.module';
import { AdvisoriesModule } from './modules/advisories/advisories.module';
import { AssetsModule } from './modules/assets/assets.module';
import { AuditLogsModule } from './modules/audit/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { HealthModule } from './modules/health/health.module';
import { IssuesCoreModule } from './modules/issues/issues-core.module';
import { IssuesModule } from './modules/issues/issues.module';
import { MaintenanceModule } from './modules/maintenance/maintenance.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PreventiveModule } from './modules/preventive/preventive.module';
import { PublicModule } from './modules/public/public.module';
import { UnionCmsModule } from './modules/union-cms/union-cms.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    ScheduleModule.forRoot(),
    PrismaModule,
    CommonModule,
    NotificationsModule,
    IssuesCoreModule,
    IssuesModule,
    AuthModule,
    UsersModule,
    PreventiveModule,
    AdminModule,
    MaintenanceModule,
    DashboardModule,
    AdvisoriesModule,
    AssetsModule,
    AuditLogsModule,
    UnionCmsModule,
    PublicModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
})
export class AppModule {}
