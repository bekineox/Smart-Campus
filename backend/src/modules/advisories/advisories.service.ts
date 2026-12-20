import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  buildAdvisoryRecipientWhere,
  deriveAdvisoryTitle,
  formatNotificationPrefix,
  hasPermission,
  isAdvisoryVisibleToViewer,
  type AuthenticatedUser,
  type CreateCampusAdvisoryDto,
  type UpdateCampusAdvisoryDto,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class AdvisoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly auditService: AuditService,
  ) {}

  async listAll(rawLimit?: string, rawPage?: string) {
    const parsedLimit = parseInt(rawLimit || '20', 10);
    const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 20 : parsedLimit, 1), 100);
    const parsedPage = parseInt(rawPage || '1', 10);
    const page = Math.max(Number.isNaN(parsedPage) ? 1 : parsedPage, 1);
    const skip = (page - 1) * limit;

    const [totalCount, advisories] = await Promise.all([
      this.prisma.campusAdvisory.count(),
      this.prisma.campusAdvisory.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
        include: {
          department: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true, email: true } },
        },
      }),
    ]);

    const totalPages = totalCount > 0 ? Math.ceil(totalCount / limit) : 0;
    return { advisories, totalCount, page, limit, totalPages };
  }

  async listActiveVisible(user: AuthenticatedUser | null) {
    const now = new Date();
    const activeCandidates = await this.prisma.campusAdvisory.findMany({
      where: {
        isActive: true,
        pinBanner: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
      take: 15,
      include: {
        department: { select: { id: true, name: true } },
      },
    });

    const visible = activeCandidates.filter((item) =>
      isAdvisoryVisibleToViewer(item, user, now),
    );
    return { advisories: visible };
  }

  private assertAdvisoryManager(user: AuthenticatedUser) {
    if (!hasPermission(user.role, 'announcements:manage')) {
      throw new ForbiddenException('Forbidden');
    }
  }

  async create(
    user: AuthenticatedUser,
    input: CreateCampusAdvisoryDto,
    req: Request,
  ) {
    this.assertAdvisoryManager(user);
    const title = deriveAdvisoryTitle(input.title, input.severity);
    const departmentId = input.audience === 'DEPARTMENT' ? (input.departmentId ?? null) : null;

    let departmentName: string | null = null;
    if (departmentId) {
      const dept = await this.prisma.department.findUnique({
        where: { id: departmentId },
        select: { id: true, name: true },
      });
      if (!dept) {
        throw new BadRequestException('Selected department not found');
      }
      departmentName = dept.name;
    }

    const recipientWhere = buildAdvisoryRecipientWhere(input.audience, departmentId);
    const recipientsRaw = await this.prisma.user.findMany({
      where: recipientWhere,
      select: { id: true, notificationPreferences: true },
    });
    const recipients =
      this.notificationsService.filterRecipientsForCategory?.(
        recipientsRaw,
        'ANNOUNCEMENT',
      ) ?? recipientsRaw;

    const notifText = `${formatNotificationPrefix(input.severity, title)}${input.message}`;
    const expiresAtDate = input.expiresAt ? new Date(input.expiresAt) : null;
    const broadcastAt = new Date();

    const { advisory, createdNotifications } = await this.prisma.$transaction(async (tx) => {
      const createdAdvisory = await tx.campusAdvisory.create({
        data: {
          title,
          message: input.message,
          audience: input.audience,
          severity: input.severity,
          departmentId,
          pinBanner: input.pinBanner,
          expiresAt: expiresAtDate,
          isActive: true,
          recipientCount: recipients.length,
          createdById: user.id,
        },
        include: {
          department: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true, email: true } },
        },
      });

      const notifs =
        recipients.length > 0
          ? await tx.notification.createManyAndReturn({
              data: recipients.map((recipient) => ({
                userId: recipient.id,
                message: notifText,
                category: 'ANNOUNCEMENT',
                createdAt: broadcastAt,
              })),
            })
          : [];

      return { advisory: createdAdvisory, createdNotifications: notifs };
    });

    if (
      createdNotifications.length > 10 &&
      this.notificationsService.emitBroadcastCreated
    ) {
      this.notificationsService.emitBroadcastCreated({
        category: 'ANNOUNCEMENT',
        createdAt: broadcastAt.toISOString(),
        recipientCount: createdNotifications.length,
        advisoryId: advisory.id,
      });
    } else {
      for (const notification of createdNotifications) {
        this.notificationsService.emitCreated(notification);
      }
    }

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'admin.advisory.create',
      targetType: 'CampusAdvisory',
      targetId: advisory.id,
      metadata: {
        title,
        audience: input.audience,
        severity: input.severity,
        departmentId,
        departmentName,
        pinBanner: input.pinBanner,
        expiresAt: expiresAtDate ? expiresAtDate.toISOString() : null,
        recipients: createdNotifications.length,
        messagePreview: input.message.slice(0, 500),
      },
    });

    return { advisory, count: createdNotifications.length };
  }

  async update(
    user: AuthenticatedUser,
    id: string,
    input: UpdateCampusAdvisoryDto,
    req: Request,
  ) {
    this.assertAdvisoryManager(user);

    const existing = await this.prisma.campusAdvisory.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Advisory not found');
    }

    const updated = await this.prisma.campusAdvisory.update({
      where: { id },
      data: {
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.pinBanner !== undefined ? { pinBanner: input.pinBanner } : {}),
        ...(input.expiresAt !== undefined
          ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
          : {}),
      },
      include: {
        department: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'admin.advisory.update',
      targetType: 'CampusAdvisory',
      targetId: id,
      metadata: {
        title: existing.title,
        before: {
          isActive: existing.isActive,
          pinBanner: existing.pinBanner,
          expiresAt: existing.expiresAt ? existing.expiresAt.toISOString() : null,
        },
        after: {
          isActive: updated.isActive,
          pinBanner: updated.pinBanner,
          expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : null,
        },
      },
    });

    return { advisory: updated };
  }

  async remove(user: AuthenticatedUser, id: string, req: Request) {
    this.assertAdvisoryManager(user);

    const existing = await this.prisma.campusAdvisory.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Advisory not found');
    }

    await this.prisma.campusAdvisory.delete({ where: { id } });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'admin.advisory.delete',
      targetType: 'CampusAdvisory',
      targetId: id,
      metadata: {
        title: existing.title,
        audience: existing.audience,
        severity: existing.severity,
      },
    });

    return { deleted: true };
  }
}
