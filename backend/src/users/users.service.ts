import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { User, Prisma } from '@prisma/client';

const userInclude = {
  department: true,
} as const satisfies Prisma.UserInclude;

type UserWithDepartment = Prisma.UserGetPayload<{
  include: typeof userInclude;
}>;

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async user(
    userWhereUniqueInput: Prisma.UserWhereUniqueInput,
  ): Promise<UserWithDepartment | null> {
    return this.prisma.user.findUnique({
      where: userWhereUniqueInput,
      include: userInclude,
    });
  }

  async updateUser(params: {
    where: Prisma.UserWhereUniqueInput;
    data: Prisma.UserUpdateInput;
  }): Promise<UserWithDepartment> {
    return this.prisma.user.update({
      where: params.where,
      data: params.data,
      include: userInclude,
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
      openIssuesCount,
      criticalIssues,
      departmentsCount,
      activeStaffCount,
      departments,
      resolvedIssuesList,
      notificationsCount,
      recentIssues,
    ] = await Promise.all([
      this.prisma.issue.count(),
      this.prisma.issue.count({ where: { status: 'RESOLVED' } }),
      this.prisma.issue.count({
        where: {
          status: {
            in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'],
          },
        },
      }),
      this.prisma.issue.count({
        where: { priority: { in: ['HIGH', 'CRITICAL'] } },
      }),
      this.prisma.department.count({ where: { isOperational: true } }),
      this.prisma.user.count({ where: { role: { in: ['STAFF', 'ADMIN'] } } }),
      this.prisma.department.findMany({
        where: { isOperational: true },
        include: {
          _count: {
            select: {
              issues: {
                where: {
                  status: {
                    in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'],
                  },
                },
              },
            },
          },
          issues: {
            where: { status: 'RESOLVED' },
            select: { createdAt: true, updatedAt: true },
          },
        },
        orderBy: { name: 'asc' },
      }),
      this.prisma.issue.findMany({
        where: { status: 'RESOLVED' },
        select: { createdAt: true, updatedAt: true, rating: true },
      }),
      // Count unique announcements by filtering out standard system notifications
      this.prisma.notification
        .groupBy({
          by: ['message', 'createdAt'],
          where: {
            issueId: null,
            NOT: {
              OR: [
                { message: { startsWith: 'Your report' } },
                { message: { startsWith: 'You have been assigned' } },
                { message: { startsWith: 'New issue assigned' } },
              ],
            },
          },
        })
        .then((res) => res.length),
      this.prisma.issue.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          createdAt: true,
          category: true,
          status: true,
        },
      }),
    ]);

    const mappedDepartments = departments.map((dept) => {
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

      // Compute exact average resolution for this department
      let avgResHours = 'N/A';
      if (dept.issues.length > 0) {
        const totalMs = dept.issues.reduce(
          (acc, issue) =>
            acc + (issue.updatedAt.getTime() - issue.createdAt.getTime()),
          0,
        );
        const avgMs = totalMs / dept.issues.length;
        avgResHours = Math.round(avgMs / (1000 * 60 * 60)) + 'h';
      }

      return {
        id: dept.id,
        name: dept.name,
        icon,
        openIssues: dept._count.issues,
        avgResolution: avgResHours,
      };
    });

    // Compute global average resolution
    let globalAvgRes = 'N/A';
    if (resolvedIssuesList.length > 0) {
      const totalMs = resolvedIssuesList.reduce(
        (acc, issue) =>
          acc + (issue.updatedAt.getTime() - issue.createdAt.getTime()),
        0,
      );
      const avgMs = totalMs / resolvedIssuesList.length;
      globalAvgRes = Math.round(avgMs / (1000 * 60 * 60)) + 'h';
    }

    // Compute student satisfaction (assuming ratings are 1-5)
    let studentSatisfaction = 'N/A';
    const ratedIssues = resolvedIssuesList.filter((i) => i.rating !== null);
    if (ratedIssues.length > 0) {
      const totalRating = ratedIssues.reduce(
        (acc, issue) => acc + (issue.rating || 0),
        0,
      );
      const maxPossible = ratedIssues.length * 5;
      studentSatisfaction = Math.round((totalRating / maxPossible) * 100) + '%';
    }

    // Map recent activity
    const recentActivity = recentIssues.map((issue) => ({
      text: `Issue ${issue.status}: ${issue.title}`,
      time: issue.createdAt,
      category: issue.category,
    }));

    return {
      platformStats: {
        totalIssues,
        resolvedIssues,
        departments: departmentsCount,
        activeStaff: activeStaffCount,
        announcementsSent: notificationsCount,
      },
      health: {
        openIssues: openIssuesCount,
        criticalIssues,
        avgResolution: globalAvgRes,
        studentSatisfaction,
      },
      departmentOversight: mappedDepartments,
      recentActivity,
    };
  }
}
