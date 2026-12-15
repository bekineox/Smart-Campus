import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type {
  AuditingLevel,
  AuthenticatedUser,
  UpdateSystemConfigDto,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';

export interface SystemConfigState {
  id: string;
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  auditingLevel: AuditingLevel;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface SystemDiagnosticsSnapshot {
  dbStatus: 'Healthy' | 'Degraded';
  dbLatencyMs: number | null;
  jwtConfigured: boolean;
  refreshSecretConfigured: boolean;
  cronConfigured: boolean;
  cloudinaryConfigured: boolean;
  activeSessions: number;
  activeUsers: number;
  checkedAt: string;
}

export const DEFAULT_SYSTEM_CONFIG: SystemConfigState = {
  id: 'default',
  maintenanceMode: false,
  maintenanceMessage: null,
  auditingLevel: 'NORMAL',
  updatedAt: null,
  updatedBy: null,
};

@Injectable()
export class SystemConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getConfig(): Promise<SystemConfigState> {
    try {
      const row = await this.prisma.systemConfig.findUnique({
        where: { id: 'default' },
        include: { updatedBy: { select: { name: true, email: true } } },
      });

      if (!row) {
        return DEFAULT_SYSTEM_CONFIG;
      }

      return {
        id: row.id,
        maintenanceMode: row.maintenanceMode,
        maintenanceMessage: row.maintenanceMessage,
        auditingLevel: row.auditingLevel,
        updatedAt: row.updatedAt.toISOString(),
        updatedBy: row.updatedBy?.name || row.updatedBy?.email || null,
      };
    } catch {
      return DEFAULT_SYSTEM_CONFIG;
    }
  }

  async updateConfig(
    actor: AuthenticatedUser,
    input: UpdateSystemConfigDto,
    req?: Request,
  ): Promise<SystemConfigState> {
    const before = await this.getConfig();
    const nextMaintenanceMode =
      input.maintenanceMode !== undefined ? input.maintenanceMode : before.maintenanceMode;
    const nextMaintenanceMessage =
      input.maintenanceMessage !== undefined
        ? input.maintenanceMessage?.trim() || null
        : before.maintenanceMessage;
    const nextAuditingLevel =
      input.auditingLevel !== undefined ? input.auditingLevel : before.auditingLevel;

    const saved = await this.prisma.systemConfig.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        maintenanceMode: nextMaintenanceMode,
        maintenanceMessage: nextMaintenanceMessage,
        auditingLevel: nextAuditingLevel,
        updatedById: actor.id,
      },
      update: {
        ...(input.maintenanceMode !== undefined ? { maintenanceMode: nextMaintenanceMode } : {}),
        ...(input.maintenanceMessage !== undefined
          ? { maintenanceMessage: nextMaintenanceMessage }
          : {}),
        ...(input.auditingLevel !== undefined ? { auditingLevel: nextAuditingLevel } : {}),
        updatedById: actor.id,
      },
      include: { updatedBy: { select: { name: true, email: true } } },
    });

    this.auditService.resetAuditingLevelCache();

    await this.auditService.createAuditLog({
      req,
      actor,
      action: 'admin.system_config.update',
      targetType: 'SystemConfig',
      targetId: 'default',
      metadata: {
        before: {
          maintenanceMode: before.maintenanceMode,
          maintenanceMessage: before.maintenanceMessage,
          auditingLevel: before.auditingLevel,
        },
        after: {
          maintenanceMode: saved.maintenanceMode,
          maintenanceMessage: saved.maintenanceMessage,
          auditingLevel: saved.auditingLevel,
        },
      },
    });

    return {
      id: saved.id,
      maintenanceMode: saved.maintenanceMode,
      maintenanceMessage: saved.maintenanceMessage,
      auditingLevel: saved.auditingLevel,
      updatedAt: saved.updatedAt.toISOString(),
      updatedBy: saved.updatedBy?.name || saved.updatedBy?.email || null,
    };
  }

  async getDiagnostics(): Promise<SystemDiagnosticsSnapshot> {
    const now = new Date();
    let dbStatus: 'Healthy' | 'Degraded' = 'Healthy';
    let dbLatencyMs: number | null = null;

    try {
      const start = performance.now();
      await this.prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Math.max(1, Math.round(performance.now() - start));
    } catch {
      dbStatus = 'Degraded';
      dbLatencyMs = null;
    }

    const [activeSessions, activeUsers] = await Promise.all([
      this.prisma.refreshToken
        .count({ where: { revokedAt: null, expiresAt: { gt: now } } })
        .catch(() => 0),
      this.prisma.user.count({ where: { isActive: true } }).catch(() => 0),
    ]);

    return {
      dbStatus,
      dbLatencyMs,
      jwtConfigured: Boolean(process.env.JWT_SECRET?.trim()),
      refreshSecretConfigured: Boolean(process.env.REFRESH_TOKEN_SECRET?.trim()),
      cronConfigured: Boolean(process.env.CRON_SECRET?.trim()),
      cloudinaryConfigured: Boolean(
        process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
          process.env.CLOUDINARY_API_KEY?.trim() &&
          process.env.CLOUDINARY_API_SECRET?.trim(),
      ),
      activeSessions,
      activeUsers,
      checkedAt: now.toISOString(),
    };
  }
}
