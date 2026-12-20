import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import type { NotificationCategory } from '@prisma/client';
import type { Request } from 'express';
import { Subject } from 'rxjs';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  doesLocationMatchZone,
  type AuthenticatedUser,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import {
  PG_NOTIFY_CHANNELS,
  PgPubSubService,
} from '../../common/services/pg-pubsub.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationPreferencesService } from './notification-preferences.service';

export interface NotificationPayload {
  id: string;
  userId: string;
  message: string;
  category?: NotificationCategory;
  read: boolean;
  issueId?: string | null;
  createdAt: string | Date;
}

export interface BroadcastNotificationEvent {
  kind: 'broadcast';
  category: NotificationCategory;
  createdAt: string | Date;
  recipientCount: number;
  advisoryId?: string | null;
}

type NotificationPubSubMessage = NotificationPayload | BroadcastNotificationEvent;

const BROADCAST_INSERT_CHUNK_SIZE = 500;

function isBroadcastEvent(
  payload: NotificationPubSubMessage | null | undefined,
): payload is BroadcastNotificationEvent {
  return Boolean(payload && 'kind' in payload && payload.kind === 'broadcast');
}

function isNotificationPreferenceEnabled(
  rawPrefs: unknown,
  prefKey: keyof typeof DEFAULT_NOTIFICATION_PREFERENCES | null,
): boolean {
  if (!prefKey) return true;
  if (!rawPrefs || typeof rawPrefs !== 'object' || Array.isArray(rawPrefs)) {
    return DEFAULT_NOTIFICATION_PREFERENCES[prefKey];
  }
  const value = (rawPrefs as Record<string, unknown>)[prefKey];
  return typeof value === 'boolean' ? value : DEFAULT_NOTIFICATION_PREFERENCES[prefKey];
}

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly events$ = new Subject<NotificationPayload>();
  private readonly broadcastEvents$ = new Subject<BroadcastNotificationEvent>();
  private unsubscribePubSub: (() => void) | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly preferencesService: NotificationPreferencesService,
    private readonly auditService: AuditService,
    @Optional() private readonly pubSub?: PgPubSubService,
  ) {}

  onModuleInit(): void {
    if (!this.pubSub) return;
    this.unsubscribePubSub = this.pubSub.subscribe<NotificationPubSubMessage>(
      PG_NOTIFY_CHANNELS.NOTIFICATIONS,
      (payload) => {
        if (isBroadcastEvent(payload)) {
          this.broadcastEvents$.next(payload);
          return;
        }
        if (payload?.id && payload.userId) {
          this.events$.next(payload);
        }
      },
    );
  }

  onModuleDestroy(): void {
    this.unsubscribePubSub?.();
    this.unsubscribePubSub = null;
  }

  get stream$() {
    return this.events$.asObservable();
  }

  get broadcast$() {
    return this.broadcastEvents$.asObservable();
  }

  emitCreated(payload: NotificationPayload): void {
    this.events$.next(payload);
    this.pubSub?.publish(PG_NOTIFY_CHANNELS.NOTIFICATIONS, payload);
  }

  emitBroadcastCreated(payload: Omit<BroadcastNotificationEvent, 'kind'>): void {
    const event: BroadcastNotificationEvent = { kind: 'broadcast', ...payload };
    this.broadcastEvents$.next(event);
    this.pubSub?.publish(PG_NOTIFY_CHANNELS.NOTIFICATIONS, event);
  }

  filterRecipientsForCategory<
    T extends { id: string; notificationPreferences?: unknown },
  >(recipients: T[], category: NotificationCategory): T[] {
    const prefKey = this.preferencesService?.getPreferenceKeyForCategory?.(category) ?? null;
    if (!prefKey) return recipients;
    return recipients.filter((recipient) =>
      isNotificationPreferenceEnabled(recipient.notificationPreferences, prefKey),
    );
  }

  async createNotification(
    userId: string,
    message: string,
    issueId?: string,
    category: NotificationCategory = 'ISSUE_STATUS',
  ) {
    const prefKey = this.preferencesService.getPreferenceKeyForCategory(category);
    if (prefKey) {
      const prefs = await this.preferencesService.getPreferences(userId);
      if (prefs[prefKey] === false) {
        return null;
      }
    }

    const notification = await this.prisma.notification.create({
      data: { userId, message, issueId, category },
    });
    this.emitCreated(notification);
    return notification;
  }

  async notifyAdmins(
    message: string,
    issueId?: string,
    category: NotificationCategory = 'ISSUE_STATUS',
  ) {
    const admins = await this.prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true, notificationPreferences: true },
    });

    const eligibleAdmins = this.filterRecipientsForCategory(admins, category);
    if (eligibleAdmins.length === 0) return [];

    const created = await this.prisma.notification.createManyAndReturn({
      data: eligibleAdmins.map((admin) => ({
        userId: admin.id,
        message,
        issueId,
        category,
      })),
    });

    for (const notification of created) {
      this.emitCreated(notification);
    }

    return created;
  }

  async notifyDepartmentManagers(
    departmentId: string,
    message: string,
    issueId?: string,
    category: NotificationCategory = 'ISSUE_STATUS',
  ) {
    const managers = await this.prisma.user.findMany({
      where: {
        role: 'STAFF',
        departmentId,
        isManager: true,
        isActive: true,
      },
      select: { id: true, notificationPreferences: true },
    });

    const eligibleManagers = this.filterRecipientsForCategory(managers, category);
    if (eligibleManagers.length === 0) return [];

    const created = await this.prisma.notification.createManyAndReturn({
      data: eligibleManagers.map((manager) => ({
        userId: manager.id,
        message,
        issueId,
        category,
      })),
    });

    for (const notification of created) {
      this.emitCreated(notification);
    }

    return created;
  }

  async notifyBuildingWatchers(
    location: string,
    message: string,
    issueId?: string,
    excludeUserId?: string,
  ) {
    const trimmedLocation = location?.trim();
    if (!trimmedLocation) return [];

    const students = await this.prisma.user.findMany({
      where: {
        role: 'STUDENT',
        isActive: true,
        savedZones: { isEmpty: false },
        ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
      },
      select: {
        id: true,
        savedZones: true,
        notificationPreferences: true,
      },
    });

    if (students.length === 0) return [];

    const eligibleStudents = this.filterRecipientsForCategory(students, 'BUILDING_WATCH');
    const recipientIds: string[] = [];
    for (const student of eligibleStudents) {
      const watchesBuilding = (student.savedZones ?? []).some((zone) =>
        doesLocationMatchZone(trimmedLocation, zone),
      );
      if (watchesBuilding) {
        recipientIds.push(student.id);
      }
    }

    if (recipientIds.length === 0) return [];

    const created = await this.prisma.notification.createManyAndReturn({
      data: recipientIds.map((userId) => ({
        userId,
        message,
        issueId,
        category: 'BUILDING_WATCH',
      })),
    });

    for (const notification of created) {
      this.emitCreated(notification);
    }

    return created;
  }

  async listForUser(
    userId: string,
    query: {
      since?: string;
      filter?: string;
      page?: string;
      limit?: string;
      paginated?: string;
    },
  ) {
    const sinceRaw = query.since?.trim();
    const filter = query.filter?.trim().toLowerCase() === 'unread' ? 'unread' : 'all';
    const wantsPaginated =
      !sinceRaw && (query.page !== undefined || query.paginated === 'true');

    if (wantsPaginated) {
      const parsedLimit = Number.parseInt(query.limit || '20', 10);
      const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 20 : parsedLimit, 1), 100);
      const parsedPage = Number.parseInt(query.page || '1', 10);
      const page = Math.max(Number.isNaN(parsedPage) ? 1 : parsedPage, 1);
      const skip = (page - 1) * limit;

      const where = {
        userId,
        ...(filter === 'unread' ? { read: false } : {}),
      };

      const [total, unreadCount, data] = await Promise.all([
        this.prisma.notification.count({ where }),
        this.prisma.notification.count({ where: { userId, read: false } }),
        this.prisma.notification.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip,
        }),
      ]);

      return {
        data,
        meta: {
          total,
          unreadCount,
          page,
          limit,
          totalPages: total > 0 ? Math.ceil(total / limit) : 0,
        },
      };
    }

    const parsedLimit = Number.parseInt(query.limit || '100', 10);
    const take = Math.min(Math.max(Number.isNaN(parsedLimit) ? 100 : parsedLimit, 1), 200);

    let sinceDate: Date | null = null;
    if (sinceRaw) {
      const parsed = new Date(sinceRaw);
      if (!Number.isNaN(parsed.getTime())) {
        sinceDate = parsed;
      }
    }

    return this.prisma.notification.findMany({
      where: {
        userId,
        ...(filter === 'unread' ? { read: false } : {}),
        ...(sinceDate ? { createdAt: { gt: sinceDate } } : {}),
      },
      orderBy: { createdAt: sinceDate ? 'asc' : 'desc' },
      take,
    });
  }

  async deleteForUser(userId: string, readOnly: boolean) {
    const result = await this.prisma.notification.deleteMany({
      where: {
        userId,
        ...(readOnly ? { read: true } : {}),
      },
    });
    return { success: true, deletedCount: result.count };
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
    return { success: true, count: result.count };
  }

  async markOneRead(userId: string, id: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
    if (notification.userId !== userId) {
      throw new ForbiddenException('Forbidden');
    }
    return this.prisma.notification.update({
      where: { id },
      data: { read: true },
    });
  }

  async deleteOne(userId: string, id: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
    if (notification.userId !== userId) {
      throw new ForbiddenException('Forbidden');
    }
    await this.prisma.notification.delete({ where: { id } });
    return { success: true, id };
  }

  async broadcastAnnouncement(actor: AuthenticatedUser, message: string, req: Request) {
    const users = await this.prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, notificationPreferences: true },
    });

    const eligibleUsers = this.filterRecipientsForCategory(users, 'ANNOUNCEMENT');
    const createdAt = new Date();
    let insertedCount = 0;

    for (let i = 0; i < eligibleUsers.length; i += BROADCAST_INSERT_CHUNK_SIZE) {
      const chunk = eligibleUsers.slice(i, i + BROADCAST_INSERT_CHUNK_SIZE);
      const batch = await this.prisma.notification.createMany({
        data: chunk.map((recipient) => ({
          userId: recipient.id,
          message,
          category: 'ANNOUNCEMENT',
          createdAt,
        })),
      });
      insertedCount += batch.count ?? chunk.length;
    }

    const advisory = await this.prisma.campusAdvisory
      .create({
        data: {
          title: 'Campus Announcement',
          message,
          audience: 'ALL',
          severity: 'INFO',
          pinBanner: false,
          isActive: true,
          recipientCount: insertedCount,
          createdById: actor.id,
        },
      })
      .catch(() => null);

    if (insertedCount > 0) {
      // Emit a single broadcast event instead of N per-user pg_notify calls.
      this.emitBroadcastCreated({
        category: 'ANNOUNCEMENT',
        createdAt: createdAt.toISOString(),
        recipientCount: insertedCount,
        advisoryId: advisory?.id ?? null,
      });
    }

    await this.auditService.createAuditLog({
      req,
      actor,
      action: 'admin.announcement.create',
      targetType: 'Announcement',
      targetId: advisory?.id ?? null,
      metadata: {
        recipients: insertedCount,
        advisoryId: advisory?.id ?? null,
        messagePreview: message.slice(0, 500),
      },
    });

    return {
      count: insertedCount,
      ...(advisory?.id ? { advisoryId: advisory.id } : {}),
    };
  }

  async resolveInitialCursor(
    userId: string,
    sinceParam?: string,
    lastEventId?: string,
  ): Promise<{ cursorDate: Date; cursorId?: string; hasExplicitCursor: boolean }> {
    const parseDateValue = (value: string | Date): Date | null => {
      const date = value instanceof Date ? value : new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    };

    if (sinceParam?.trim()) {
      const parsed = parseDateValue(sinceParam.trim());
      if (parsed) {
        return { cursorDate: parsed, hasExplicitCursor: true };
      }
    }

    if (lastEventId?.trim()) {
      const parsedHeader = parseDateValue(lastEventId.trim());
      if (parsedHeader) {
        return { cursorDate: parsedHeader, hasExplicitCursor: true };
      }

      const record = await this.prisma.notification
        .findFirst({
          where: { id: lastEventId.trim(), userId },
          select: { id: true, createdAt: true },
        })
        .catch(() => null);
      if (record?.createdAt) {
        return { cursorDate: record.createdAt, cursorId: record.id, hasExplicitCursor: true };
      }
    }

    return { cursorDate: new Date(), hasExplicitCursor: false };
  }

  async findMissedSince(userId: string, cursorDate: Date, afterId?: string) {
    return this.prisma.notification.findMany({
      where: afterId
        ? {
            userId,
            OR: [
              { createdAt: { gt: cursorDate } },
              { createdAt: cursorDate, id: { gt: afterId } },
            ],
          }
        : {
            userId,
            createdAt: { gt: cursorDate },
          },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 50,
    });
  }
}
