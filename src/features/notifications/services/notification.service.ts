import { prisma } from '@/lib/prisma';
import { notificationEmitter } from '@/lib/events';
import {
  classifyNotificationPreferenceCategory,
  getStudentNotificationPreferences,
} from '@/features/notifications/services/notification-preferences.service';

export async function createNotification(
  userId: string,
  message: string,
  issueId?: string,
) {
  const prefs = await getStudentNotificationPreferences(userId);
  const category = classifyNotificationPreferenceCategory(message);
  if (prefs[category] === false) {
    return null;
  }

  const notification = await prisma.notification.create({
    data: {
      userId,
      message,
      issueId,
    },
  });
  notificationEmitter.emit('notification:created', notification);
  return notification;
}

export async function notifyAdmins(message: string, issueId?: string) {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true },
  });

  if (admins.length > 0) {
    // ⚡ Bolt: Bulk insert notifications instead of N+1 independent queries
    const created = await prisma.notification.createManyAndReturn({
      data: admins.map((admin) => ({
        userId: admin.id,
        message,
        issueId,
      })),
    });

    for (const notification of created) {
      notificationEmitter.emit('notification:created', notification);
    }

    return created;
  }
}

export async function notifyDepartmentManagers(
  departmentId: string,
  message: string,
  issueId?: string,
) {
  const managers = await prisma.user.findMany({
    where: {
      role: 'STAFF',
      departmentId,
      isManager: true,
    },
    select: { id: true },
  });

  if (managers.length > 0) {
    // ⚡ Bolt: Bulk insert notifications instead of N+1 independent queries
    const created = await prisma.notification.createManyAndReturn({
      data: managers.map((manager) => ({
        userId: manager.id,
        message,
        issueId,
      })),
    });

    for (const notification of created) {
      notificationEmitter.emit('notification:created', notification);
    }

    return created;
  }
}