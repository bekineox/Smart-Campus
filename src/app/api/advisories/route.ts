import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { notificationEmitter } from '@/lib/events';
import { CreateCampusAdvisorySchema } from '@/shared';
import {
  buildAdvisoryRecipientWhere,
  deriveAdvisoryTitle,
  formatNotificationPrefix,
  isAdvisoryVisibleToViewer,
} from '@/features/notifications/utils/advisory-targeting';

export async function GET(req: Request) {
  const scope = new URL(req.url).searchParams.get('scope') ?? 'active';

  try {
    if (scope === 'all') {
      const user = await getAuthUser(req);
      if (!user || user.role !== 'ADMIN') {
        return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
      }

      const advisories = await prisma.campusAdvisory.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: {
          department: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true, email: true } },
        },
      });

      return NextResponse.json({ advisories });
    }

    const user = await getAuthUser(req).catch(() => null);
    const now = new Date();

    const activeCandidates = await prisma.campusAdvisory.findMany({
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
      isAdvisoryVisibleToViewer(item, user, now)
    );

    return NextResponse.json({ advisories: visible });
  } catch (error) {
    console.error('Failed to fetch campus advisories:', error);
    return NextResponse.json(
      { message: 'Failed to load campus advisories' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const parsed = CreateCampusAdvisorySchema.parse(rawBody);
    const title = deriveAdvisoryTitle(parsed.title, parsed.severity);
    const departmentId = parsed.audience === 'DEPARTMENT' ? (parsed.departmentId ?? null) : null;

    let departmentName: string | null = null;
    if (departmentId) {
      const dept = await prisma.department.findUnique({
        where: { id: departmentId },
        select: { id: true, name: true },
      });
      if (!dept) {
        return NextResponse.json({ message: 'Selected department not found' }, { status: 400 });
      }
      departmentName = dept.name;
    }

    const recipientWhere = buildAdvisoryRecipientWhere(parsed.audience, departmentId);
    const recipients = await prisma.user.findMany({
      where: recipientWhere,
      select: { id: true },
    });

    const notifText = `${formatNotificationPrefix(parsed.severity, title)}${parsed.message}`;
    const expiresAtDate = parsed.expiresAt ? new Date(parsed.expiresAt) : null;

    const { advisory, createdNotifications } = await prisma.$transaction(async (tx) => {
      const createdAdvisory = await tx.campusAdvisory.create({
        data: {
          title,
          message: parsed.message,
          audience: parsed.audience,
          severity: parsed.severity,
          departmentId,
          pinBanner: parsed.pinBanner,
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
              })),
            })
          : [];

      return { advisory: createdAdvisory, createdNotifications: notifs };
    });

    for (const notification of createdNotifications) {
      notificationEmitter.emit('notification:created', notification);
    }

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.advisory.create',
      targetType: 'CampusAdvisory',
      targetId: advisory.id,
      metadata: {
        title,
        audience: parsed.audience,
        severity: parsed.severity,
        departmentId,
        departmentName,
        pinBanner: parsed.pinBanner,
        expiresAt: expiresAtDate ? expiresAtDate.toISOString() : null,
        recipients: createdNotifications.length,
        messagePreview: parsed.message.slice(0, 500),
      },
    });

    return NextResponse.json(
      { advisory, count: createdNotifications.length },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      const detail = error.errors[0]?.message;
      return NextResponse.json(
        { message: detail || 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Failed to dispatch campus advisory:', error);
    return NextResponse.json(
      { message: 'Failed to dispatch campus advisory' },
      { status: 500 }
    );
  }
}
