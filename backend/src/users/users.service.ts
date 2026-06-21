import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { User, Prisma } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async user(
    userWhereUniqueInput: Prisma.UserWhereUniqueInput,
  ): Promise<any | null> {
    return this.prisma.user.findUnique({
      where: userWhereUniqueInput,
      include: {
        department: true,
      },
    });
  }

  async updateUser(params: {
    where: Prisma.UserWhereUniqueInput;
    data: Prisma.UserUpdateInput;
  }): Promise<any> {
    return this.prisma.user.update({
      where: params.where,
      data: params.data,
      include: {
        department: true,
      },
    });
  }

  async createUser(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({
      data,
    });
  }

  async getDepartments() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findAllUsers() {
    return this.prisma.user.findMany({
      include: {
        department: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findDepartmentStaff(departmentId: string) {
    return this.prisma.user.findMany({
      where: {
        role: 'STAFF',
        departmentId,
        isManager: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async createDepartment(name: string) {
    return this.prisma.department.create({
      data: { name, isOperational: true },
    });
  }

  async deleteDepartment(id: string) {
    return this.prisma.department.delete({
      where: { id },
    });
  }

  async getAdminStats() {
    const [
      totalIssues,
      resolvedIssues,
      openIssues,
      criticalIssues,
      departmentsCount,
      activeStaffCount,
      departments,
    ] = await Promise.all([
      this.prisma.issue.count(),
      this.prisma.issue.count({ where: { status: 'RESOLVED' } }),
      this.prisma.issue.count({ where: { status: { in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'] } } }),
      this.prisma.issue.count({ where: { priority: { in: ['HIGH', 'CRITICAL'] } } }),
      this.prisma.department.count({ where: { isOperational: true } }),
      this.prisma.user.count({ where: { role: { in: ['STAFF', 'ADMIN'] } } }),
      this.prisma.department.findMany({
        where: { isOperational: true },
        include: {
          _count: {
            select: { issues: { where: { status: { in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'] } } } }
          }
        },
        orderBy: { name: 'asc' }
      })
    ]);

    const mappedDepartments = departments.map(dept => {
      // Mock icon selection
      let icon = '🏢';
      const name = dept.name.toLowerCase();
      if (name.includes('water')) icon = '🚰';
      else if (name.includes('elect')) icon = '⚡';
      else if (name.includes('ict')) icon = '🌐';
      else if (name.includes('secur')) icon = '🔒';
      else if (name.includes('dorm')) icon = '🏨';
      else if (name.includes('class')) icon = '📚';
      else if (name.includes('cafe')) icon = '☕';
      else if (name.includes('env')) icon = '🌲';

      return {
        id: dept.id,
        name: dept.name,
        icon,
        openIssues: dept._count.issues,
        // Mock average resolution since we lack exact timestamps
        avgResolution: Math.floor(Math.random() * 24 + 2) + ' Hours',
      };
    });

    return {
      platformStats: {
        totalIssues,
        resolvedIssues,
        departments: departmentsCount,
        activeStaff: activeStaffCount,
        announcementsSent: 128, // Mock for now
      },
      health: {
        openIssues,
        criticalIssues,
        avgResolution: '48h', // Mock for now
        studentSatisfaction: '92%', // Mock for now
      },
      departmentOversight: mappedDepartments,
    };
  }
}
