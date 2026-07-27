import { prisma } from './prisma';

export async function createNotification(userId: string, message: string, issueId?: string) {
  return prisma.notification.create({
    data: {
      userId,
      message,
      issueId,
    },
  });
}

export async function notifyAdmins(message: string, issueId?: string) {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true },
  });
  const notifications = admins.map((admin) => ({
    userId: admin.id,
    message,
    issueId,
  }));
  if (notifications.length > 0) {
    return prisma.notification.createMany({ data: notifications });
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
  const notifications = managers.map((manager) => ({
    userId: manager.id,
    message,
    issueId,
  }));
  if (notifications.length > 0) {
    return prisma.notification.createMany({ data: notifications });
  }
}
