import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NotificationPreferencesSchema,
  type AuthenticatedUser,
  type NotificationPreferences,
} from '@smart-campus/shared';
import { getClientIp, getUserAgent } from '../../common/utils/request-meta';
import { PrismaService } from '../../prisma/prisma.service';

export const NOTIFICATION_PREFS_AUDIT_ACTION = 'student.preferences.notifications';

export type NotificationPreferenceCategory =
  | 'issueStatusUpdates'
  | 'commentAndMentionAlerts'
  | 'buildingWatchAlerts'
  | 'verificationReminders';

@Injectable()
export class NotificationPreferencesService {
  constructor(private readonly prisma: PrismaService) {}

  classifyCategory(message: string): NotificationPreferenceCategory {
    const lower = message.toLowerCase();
    if (
      lower.includes('verify') ||
      lower.includes('verification') ||
      lower.includes('marked as fixed')
    ) {
      return 'verificationReminders';
    }
    if (
      lower.includes('mentioned you') ||
      lower.includes('commented on') ||
      lower.includes('replied on')
    ) {
      return 'commentAndMentionAlerts';
    }
    if (
      lower.includes('advisory') ||
      lower.includes('outage') ||
      lower.includes('building watch')
    ) {
      return 'buildingWatchAlerts';
    }
    return 'issueStatusUpdates';
  }

  async getPreferences(userId: string): Promise<NotificationPreferences> {
    try {
      const latest = await this.prisma.auditLog.findFirst({
        where: {
          targetType: 'User',
          targetId: userId,
          action: NOTIFICATION_PREFS_AUDIT_ACTION,
        },
        orderBy: { createdAt: 'desc' },
        select: { metadata: true },
      });

      if (!latest?.metadata || typeof latest.metadata !== 'object' || Array.isArray(latest.metadata)) {
        return { ...DEFAULT_NOTIFICATION_PREFERENCES };
      }

      const parsed = NotificationPreferencesSchema.safeParse({
        ...DEFAULT_NOTIFICATION_PREFERENCES,
        ...(latest.metadata as Record<string, unknown>),
      });
      return parsed.success ? parsed.data : { ...DEFAULT_NOTIFICATION_PREFERENCES };
    } catch {
      return { ...DEFAULT_NOTIFICATION_PREFERENCES };
    }
  }

  async setPreferences(
    user: AuthenticatedUser,
    updates: Partial<NotificationPreferences>,
    req?: Request,
  ): Promise<NotificationPreferences> {
    const current = await this.getPreferences(user.id);
    const next = NotificationPreferencesSchema.parse({
      ...current,
      ...updates,
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: NOTIFICATION_PREFS_AUDIT_ACTION,
        targetType: 'User',
        targetId: user.id,
        metadata: JSON.parse(JSON.stringify(next)),
        ipAddress: req ? getClientIp(req) : null,
        userAgent: req ? getUserAgent(req) : null,
      },
    });

    return next;
  }
}
