import { prisma } from './prisma';
import { notificationEmitter } from './events';

export async function createNotification(userId: string, message: string, issueId?: string) {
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
    // ⚡ Bolt: Replaced N+1 `createNotification` calls with a batched `createManyAndReturn`
    // This reduces the database roundtrips from O(N) to O(1) for high performance.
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
    // ⚡ Bolt: Replaced N+1 `createNotification` calls with a batched `createManyAndReturn`
    // This significantly cuts down I/O overhead and speeds up notifications broadcast.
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

