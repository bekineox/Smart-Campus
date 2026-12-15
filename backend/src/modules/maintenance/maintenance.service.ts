import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Request } from 'express';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { SlaPolicyService } from '../admin/sla-policy.service';
import { PreventiveService } from '../preventive/preventive.service';

@Injectable()
export class MaintenanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly preventiveService: PreventiveService,
    private readonly slaPolicyService: SlaPolicyService,
  ) {}

  async resolveSystemAdminActor(): Promise<AuthenticatedUser> {
    const adminActor = await this.prisma.user.findFirst({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true, email: true, name: true, role: true },
      orderBy: { createdAt: 'asc' },
    });

    if (adminActor) {
      return {
        id: adminActor.id,
        email: adminActor.email,
        name: adminActor.name,
        role: 'ADMIN',
      };
    }

    return {
      id: 'cron-system',
      email: 'cron@smart-campus.local',
      name: 'Scheduled Maintenance Cron',
      role: 'ADMIN',
    };
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleHourlyMaintenance() {
    try {
      const actor = await this.resolveSystemAdminActor();
      await this.runSweep(actor);
    } catch (error) {
      console.error('Hourly scheduled maintenance sweep failed:', error);
    }
  }

  async runSweep(actor: AuthenticatedUser, req?: Request) {
    const [preventive, sla] = await Promise.all([
      this.preventiveService.runDueSchedules({
        fallbackActorId: actor.id === 'cron-system' ? undefined : actor.id,
        limit: 30,
      }),
      this.slaPolicyService.runWatchdogSweep(actor, req),
    ]);

    return {
      ok: true,
      ranAt: new Date().toISOString(),
      preventive,
      sla,
    };
  }
}
