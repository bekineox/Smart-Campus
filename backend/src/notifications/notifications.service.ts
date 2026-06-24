import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, message: string, issueId?: string) {
    return this.prisma.notification.create({
      data: {
        userId,
        message,
        issueId,
      },
    });
  }

  async markAsRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });
    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
    if (notification.userId !== userId) {
      throw new NotFoundException(`Notification not found for this user`);
    }
    return this.prisma.notification.update({
      where: { id },
      data: { read: true },
    });
  }

  async createAnnouncement(message: string) {
    const users = await this.prisma.user.findMany({ select: { id: true } });
    const notifications = users.map((user) => ({
      userId: user.id,
      message,
    }));
    return this.prisma.notification.createMany({
      data: notifications,
    });
  }

  async notifyAdmins(message: string, issueId?: string) {
    const admins = await this.prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });
    const notifications = admins.map((admin) => ({
      userId: admin.id,
      message,
      issueId,
    }));
    if (notifications.length > 0) {
      return this.prisma.notification.createMany({ data: notifications });
    }
  }

  async notifyDepartmentManagers(
    departmentId: string,
    message: string,
    issueId?: string,
  ) {
    const managers = await this.prisma.user.findMany({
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
      return this.prisma.notification.createMany({ data: notifications });
    }
  }
}
