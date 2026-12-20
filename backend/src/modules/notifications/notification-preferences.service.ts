import { Injectable } from '@nestjs/common';
import type { NotificationCategory, Prisma } from '@prisma/client';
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

const PREFERENCE_KEY_BY_CATEGORY: Record<
  NotificationCategory,
  NotificationPreferenceCategory | null
> = {
  ISSUE_STATUS: 'issueStatusUpdates',
  COMMENT_MENTION: 'commentAndMentionAlerts',
  BUILDING_WATCH: 'buildingWatchAlerts',
  VERIFICATION: 'verificationReminders',
  ANNOUNCEMENT: null,
};

@Injectable()
export class NotificationPreferencesService {
  constructor(private readonly prisma: PrismaService) {}

  getPreferenceKeyForCategory(
    category: NotificationCategory,
  ): NotificationPreferenceCategory | null {
    return PREFERENCE_KEY_BY_CATEGORY[category] ?? null;
  }

  async getPreferences(userId: string): Promise<NotificationPreferences> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { notificationPreferences: true },
      });

      const raw = user?.notificationPreferences;
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return { ...DEFAULT_NOTIFICATION_PREFERENCES };
      }

      const parsed = NotificationPreferencesSchema.safeParse({
        ...DEFAULT_NOTIFICATION_PREFERENCES,
        ...(raw as Record<string, unknown>),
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

    const jsonValue = JSON.parse(JSON.stringify(next)) as Prisma.InputJsonValue;

    await this.prisma.user.update({
      where: { id: user.id },
      data: { notificationPreferences: jsonValue },
    });

    // Keep AuditLog strictly append-only for auditing history.
    await this.prisma.auditLog
      .create({
        data: {
          actorId: user.id,
          action: NOTIFICATION_PREFS_AUDIT_ACTION,
          targetType: 'User',
          targetId: user.id,
          metadata: jsonValue,
          ipAddress: req ? getClientIp(req) : null,
          userAgent: req ? getUserAgent(req) : null,
        },
      })
      .catch(() => undefined);

    return next;
  }
}
