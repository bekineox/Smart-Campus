import { prisma } from '@/lib/prisma';
import { getClientIp, type AuthenticatedUser } from '@/lib/auth';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NotificationPreferencesSchema,
  type NotificationPreferences,
} from '@/shared';

export const NOTIFICATION_PREFS_AUDIT_ACTION = 'student.preferences.notifications';

export type NotificationPreferenceCategory =
  | 'issueStatusUpdates'
  | 'commentAndMentionAlerts'
  | 'buildingWatchAlerts'
  | 'verificationReminders';

/**
 * Classifies a notification message into a preference category so student
 * opt-outs can be enforced cleanly without breaking existing callers.
 */
export function classifyNotificationPreferenceCategory(
  message: string
): NotificationPreferenceCategory {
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

export async function getStudentNotificationPreferences(
  userId: string
): Promise<NotificationPreferences> {
  try {
    const auditClient = (
      prisma as unknown as {
        auditLog?: {
          findFirst?: (args: unknown) => Promise<{ metadata?: unknown } | null>;
        };
      }
    ).auditLog;

    if (!auditClient?.findFirst) {
      return { ...DEFAULT_NOTIFICATION_PREFERENCES };
    }

    const latest = await auditClient.findFirst({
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

export async function setStudentNotificationPreferences(
  user: AuthenticatedUser,
  updates: Partial<NotificationPreferences>,
  req?: Request
): Promise<NotificationPreferences> {
  const current = await getStudentNotificationPreferences(user.id);
  const next = NotificationPreferencesSchema.parse({
    ...current,
    ...updates,
  });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: NOTIFICATION_PREFS_AUDIT_ACTION,
      targetType: 'User',
      targetId: user.id,
      metadata: JSON.parse(JSON.stringify(next)),
      ipAddress: req ? getClientIp(req) : null,
      userAgent: req?.headers.get('user-agent') || null,
    },
  });

  return next;
}
