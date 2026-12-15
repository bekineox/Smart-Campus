import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { getClientIp, getUserAgent } from '../utils/request-meta';

type AuditingLevelValue = 'MINIMAL' | 'NORMAL' | 'VERBOSE';

const CRITICAL_ACTION_PATTERN =
  /^(admin\.|auth\.)|delete|suspend|revoke|escalate|reject|maintenance|system_config/i;

const AUDIT_LEVEL_CACHE_TTL_MS = 10_000;

@Injectable()
export class AuditService {
  private cachedAuditingLevel: AuditingLevelValue | null = null;
  private cachedAuditingLevelAt = 0;

  constructor(private readonly prisma: PrismaService) {}

  resetAuditingLevelCache(): void {
    this.cachedAuditingLevel = null;
    this.cachedAuditingLevelAt = 0;
  }

  private async resolveAuditingLevel(): Promise<AuditingLevelValue> {
    const isTest = process.env.NODE_ENV === 'test';
    if (
      !isTest &&
      this.cachedAuditingLevel &&
      Date.now() - this.cachedAuditingLevelAt < AUDIT_LEVEL_CACHE_TTL_MS
    ) {
      return this.cachedAuditingLevel;
    }

    try {
      const row = await this.prisma.systemConfig.findUnique({
        where: { id: 'default' },
        select: { auditingLevel: true },
      });
      const level =
        row?.auditingLevel === 'MINIMAL' ||
        row?.auditingLevel === 'VERBOSE' ||
        row?.auditingLevel === 'NORMAL'
          ? row.auditingLevel
          : 'NORMAL';
      if (!isTest) {
        this.cachedAuditingLevel = level;
        this.cachedAuditingLevelAt = Date.now();
      }
      return level;
    } catch {
      return 'NORMAL';
    }
  }

  async createAuditLog(params: {
    req?: Request;
    actor: AuthenticatedUser;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: unknown;
  }) {
    try {
      const auditingLevel = await this.resolveAuditingLevel();
      if (auditingLevel === 'MINIMAL' && !CRITICAL_ACTION_PATTERN.test(params.action)) {
        return null;
      }

      let enrichedMetadata = params.metadata;
      if (auditingLevel === 'VERBOSE' && params.req) {
        const requestDetails = {
          auditingLevel: 'VERBOSE',
          requestMethod: params.req.method,
          requestUrl: params.req.originalUrl || params.req.url,
        };
        enrichedMetadata =
          params.metadata && typeof params.metadata === 'object' && !Array.isArray(params.metadata)
            ? { ...(params.metadata as Record<string, unknown>), ...requestDetails }
            : params.metadata === undefined
              ? requestDetails
              : { value: params.metadata, ...requestDetails };
      }

      const sanitized =
        enrichedMetadata === undefined ? undefined : JSON.parse(JSON.stringify(enrichedMetadata));

      return await this.prisma.auditLog.create({
        data: {
          actorId: params.actor.id,
          action: params.action,
          targetType: params.targetType,
          targetId: params.targetId ?? null,
          metadata: sanitized,
          ipAddress: params.req ? getClientIp(params.req) : null,
          userAgent: params.req ? getUserAgent(params.req) : null,
        },
      });
    } catch (error) {
      console.error('Failed to create audit log:', error);
      return null;
    }
  }
}
