import { prisma } from '@/lib/prisma';
import { createAuditLog, resetAuditingLevelCache } from '@/lib/audit';
import type { AuthenticatedUser } from '@/lib/auth';
import type { AuditingLevel, UpdateSystemConfigDto } from '@/shared';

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

type SystemConfigDelegate = {
  findUnique: (args: {
    where: { id: string };
    include?: { updatedBy: { select: { name: true; email: true } } };
  }) => Promise<{
    id: string;
    maintenanceMode: boolean;
    maintenanceMessage: string | null;
    auditingLevel: AuditingLevel;
    updatedAt: Date;
    updatedBy?: { name: string | null; email: string | null } | null;
  } | null>;
  upsert: (args: {
    where: { id: string };
    create: {
      id: string;
      maintenanceMode: boolean;
      maintenanceMessage: string | null;
      auditingLevel: AuditingLevel;
      updatedById: string;
    };
    update: {
      maintenanceMode?: boolean;
      maintenanceMessage?: string | null;
      auditingLevel?: AuditingLevel;
      updatedById: string;
    };
    include?: { updatedBy: { select: { name: true; email: true } } };
  }) => Promise<{
    id: string;
    maintenanceMode: boolean;
    maintenanceMessage: string | null;
    auditingLevel: AuditingLevel;
    updatedAt: Date;
    updatedBy?: { name: string | null; email: string | null } | null;
  }>;
};

function getSystemConfigClient(): SystemConfigDelegate | undefined {
  return (prisma as unknown as { systemConfig?: SystemConfigDelegate }).systemConfig;
}

export class SystemConfigService {
  static async getConfig(): Promise<SystemConfigState> {
    const client = getSystemConfigClient();
    if (!client?.findUnique) {
      return DEFAULT_SYSTEM_CONFIG;
    }

    try {
      const row = await client.findUnique({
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

  static async updateConfig(
    actor: AuthenticatedUser,
    input: UpdateSystemConfigDto,
    req: Request
  ): Promise<SystemConfigState> {
    const client = getSystemConfigClient();
    if (!client?.upsert) {
      throw new Error('SystemConfig storage is unavailable.');
    }

    const before = await this.getConfig();
    const nextMaintenanceMode =
      input.maintenanceMode !== undefined ? input.maintenanceMode : before.maintenanceMode;
    const nextMaintenanceMessage =
      input.maintenanceMessage !== undefined
        ? input.maintenanceMessage?.trim() || null
        : before.maintenanceMessage;
    const nextAuditingLevel =
      input.auditingLevel !== undefined ? input.auditingLevel : before.auditingLevel;

    const saved = await client.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        maintenanceMode: nextMaintenanceMode,
        maintenanceMessage: nextMaintenanceMessage,
        auditingLevel: nextAuditingLevel,
        updatedById: actor.id,
      },
      update: {
        ...(input.maintenanceMode !== undefined
          ? { maintenanceMode: nextMaintenanceMode }
          : {}),
        ...(input.maintenanceMessage !== undefined
          ? { maintenanceMessage: nextMaintenanceMessage }
          : {}),
        ...(input.auditingLevel !== undefined
          ? { auditingLevel: nextAuditingLevel }
          : {}),
        updatedById: actor.id,
      },
      include: { updatedBy: { select: { name: true, email: true } } },
    });

    resetAuditingLevelCache();

    await createAuditLog({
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

  static async getDiagnostics(): Promise<SystemDiagnosticsSnapshot> {
    const now = new Date();
    let dbStatus: 'Healthy' | 'Degraded' = 'Healthy';
    let dbLatencyMs: number | null = null;

    try {
      const start = performance.now();
      if (typeof (prisma as unknown as { $queryRaw?: unknown }).$queryRaw === 'function') {
        await prisma.$queryRaw`SELECT 1`;
      } else {
        await prisma.user.count();
      }
      dbLatencyMs = Math.max(1, Math.round(performance.now() - start));
    } catch {
      dbStatus = 'Degraded';
      dbLatencyMs = null;
    }

    const [activeSessions, activeUsers] = await Promise.all([
      prisma.refreshToken
        ?.count?.({ where: { revokedAt: null, expiresAt: { gt: now } } })
        .catch(() => 0) ?? Promise.resolve(0),
      prisma.user?.count?.({ where: { isActive: true } }).catch(() => 0) ??
        Promise.resolve(0),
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
          process.env.CLOUDINARY_API_SECRET?.trim()
      ),
      activeSessions,
      activeUsers,
      checkedAt: now.toISOString(),
    };
  }
}
