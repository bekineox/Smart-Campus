import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, Role } from '@prisma/client';
import bcrypt from 'bcrypt';
import type { Request } from 'express';
import {
  findCoreCategoryForDepartmentName,
  getLoadLevel,
  getSlaInfo,
  isBlockerEligibleStatus,
  isCoreCategory,
  normalizeStaffSpecialty,
  slaPolicyToTargetMap,
  StaffAvailabilityEnum,
  StaffSpecialtySchema,
  toCategoryKey,
  type AdminCreateUserDto,
  type AuthenticatedUser,
  type StaffAvailability,
  type StaffWorkloadMember,
} from '@smart-campus/shared';
import { z } from 'zod';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { WorkBlockerService } from '../issues/work-blocker.service';
import { NotificationsService } from '../notifications/notifications.service';

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  departmentId: true,
  department: true,
  isManager: true,
  isActive: true,
  availability: true,
  specialty: true,
  createdAt: true,
  updatedAt: true,
} as const;

const RoleSchema = z.enum(['STUDENT', 'STAFF', 'ADMIN', 'UNION_PRESIDENT']);

export const UpdateUserScopeSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100).optional(),
    email: z.string().trim().email('Please enter a valid email address').max(160).optional(),
    newPassword: z
      .string()
      .min(8, 'Temporary password must be at least 8 characters')
      .max(100)
      .optional(),
    role: RoleSchema.optional(),
    isManager: z.boolean().optional(),
    departmentId: z.string().uuid().nullable().optional(),
    isActive: z.boolean().optional(),
    specialty: z.string().trim().max(80).nullable().optional(),
  })
  .strict();

export const UpdateStaffDispatchProfileSchema = z
  .object({
    availability: StaffAvailabilityEnum.optional(),
    specialty: StaffSpecialtySchema,
  })
  .strict();

export const CreateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2, 'Department name is required').max(80),
  })
  .strict();

export const UpdateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2, 'Department name is required').max(80).optional(),
    isOperational: z.boolean().optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.isOperational !== undefined, {
    message: 'Provide a department name or operational flag to update',
  });

const getDepartmentIcon = (name: string) => {
  if (name.includes('water')) return '🚰';
  if (name.includes('elect')) return '⚡';
  if (name.includes('ict')) return '🌐';
  if (name.includes('secur')) return '🔒';
  if (name.includes('dorm')) return '🏨';
  if (name.includes('class')) return '📚';
  if (name.includes('cafe')) return '☕';
  if (name.includes('env')) return '🌲';
  return '🏢';
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notifications: NotificationsService,
    private readonly workBlockerService: WorkBlockerService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async listUsers(query: {
    page?: string;
    limit?: string;
    role?: string;
    status?: string;
    search?: string;
  }) {
    const now = new Date();
    const isPaginated = query.page !== undefined || query.limit !== undefined;

    const selectWithSessions = {
      ...USER_SELECT,
      _count: {
        select: {
          refreshTokens: {
            where: {
              revokedAt: null,
              expiresAt: { gt: now },
            },
          },
        },
      },
    };

    if (!isPaginated) {
      return this.prisma.user.findMany({
        select: selectWithSessions,
        orderBy: { createdAt: 'desc' },
      });
    }

    const parsedLimit = Number.parseInt(query.limit || '25', 10);
    const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 25 : parsedLimit, 1), 100);
    const parsedPage = Number.parseInt(query.page || '1', 10);
    const page = Math.max(Number.isNaN(parsedPage) ? 1 : parsedPage, 1);
    const skip = (page - 1) * limit;

    const roleParam = query.role?.trim().toUpperCase();
    const statusParam = query.status?.trim().toUpperCase();
    const search = query.search?.trim();

    const clauses: Prisma.UserWhereInput[] = [];
    if (statusParam === 'SUSPENDED') {
      clauses.push({ isActive: false });
    } else if (
      roleParam === 'STUDENT' ||
      roleParam === 'STAFF' ||
      roleParam === 'ADMIN' ||
      roleParam === 'UNION_PRESIDENT'
    ) {
      clauses.push({ role: roleParam as Role });
    }

    if (search) {
      clauses.push({
        OR: [
          { id: search },
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { specialty: { contains: search, mode: 'insensitive' } },
          { department: { name: { contains: search, mode: 'insensitive' } } },
        ],
      });
    }

    const where: Prisma.UserWhereInput =
      clauses.length === 0 ? {} : clauses.length === 1 ? clauses[0] : { AND: clauses };

    const [
      total,
      users,
      allCount,
      studentCount,
      staffCount,
      adminCount,
      presidentCount,
      suspendedCount,
    ] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: selectWithSessions,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: 'STUDENT' } }),
      this.prisma.user.count({ where: { role: 'STAFF' } }),
      this.prisma.user.count({ where: { role: 'ADMIN' } }),
      this.prisma.user.count({ where: { role: 'UNION_PRESIDENT' } }),
      this.prisma.user.count({ where: { isActive: false } }),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: total > 0 ? Math.ceil(total / limit) : 0,
      },
      counts: {
        ALL: allCount,
        STUDENT: studentCount,
        STAFF: staffCount,
        ADMIN: adminCount,
        UNION_PRESIDENT: presidentCount,
        SUSPENDED: suspendedCount,
      },
    };
  }

  async createUser(actor: AuthenticatedUser, validated: AdminCreateUserDto, req: Request) {
    const normalizedEmail = this.normalizeEmail(validated.email);
    const existing = await this.prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email address already exists.');
    }

    let departmentId: string | null = null;
    if (validated.role === 'STAFF') {
      if (!validated.departmentId) {
        throw new BadRequestException('Staff accounts must be assigned to an operational department.');
      }
      const dept = await this.prisma.department.findFirst({
        where: { id: validated.departmentId, isOperational: true },
        select: { id: true },
      });
      if (!dept) {
        throw new BadRequestException('Selected department must exist and be operational.');
      }
      departmentId = dept.id;
    } else if (validated.isManager) {
      throw new BadRequestException('Only staff users can be marked as department managers.');
    }

    const hashedPassword = await bcrypt.hash(validated.password, 10);
    const specialty = validated.role === 'STAFF' ? validated.specialty?.trim() || null : null;

    const created = await this.prisma.user.create({
      data: {
        name: validated.name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: validated.role,
        departmentId,
        isManager: validated.role === 'STAFF' ? Boolean(validated.isManager) : false,
        specialty,
        isActive: true,
      },
      select: USER_SELECT,
    });

    await this.auditService.createAuditLog({
      req,
      actor,
      action: 'admin.user.create',
      targetType: 'User',
      targetId: created.id,
      metadata: {
        name: created.name,
        after: {
          email: created.email,
          role: created.role,
          departmentId: created.departmentId,
          isManager: created.isManager,
          specialty: created.specialty,
        },
      },
    });

    return created;
  }

  async updateUser(
    actor: AuthenticatedUser,
    id: string,
    data: z.infer<typeof UpdateUserScopeSchema>,
    req: Request,
  ) {
    const targetUser = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        departmentId: true,
        isManager: true,
        isActive: true,
        specialty: true,
        tokenVersion: true,
      },
    });

    if (!targetUser) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const nextName = data.name !== undefined ? data.name.trim() : targetUser.name;
    const nextEmail = data.email !== undefined ? this.normalizeEmail(data.email) : targetUser.email;
    const nextRole = data.role ?? targetUser.role;
    const nextDepartmentId =
      data.departmentId !== undefined ? data.departmentId : targetUser.departmentId;
    const nextIsManager =
      data.isManager !== undefined ? data.isManager : targetUser.isManager;
    const nextIsActive = data.isActive !== undefined ? data.isActive : targetUser.isActive;
    const nextSpecialty =
      data.specialty !== undefined ? data.specialty?.trim() || null : targetUser.specialty;

    if (nextEmail.toLowerCase() !== targetUser.email.toLowerCase()) {
      const duplicate = await this.prisma.user.findFirst({
        where: {
          email: { equals: nextEmail, mode: 'insensitive' },
          id: { not: id },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException('Another account already uses this email address.');
      }
    }

    const hashedPassword = data.newPassword ? await bcrypt.hash(data.newPassword, 10) : null;

    if (targetUser.id === actor.id && nextRole !== 'ADMIN') {
      throw new BadRequestException('You cannot remove your own admin role.');
    }
    if (targetUser.id === actor.id && nextIsActive === false) {
      throw new BadRequestException('You cannot suspend your own active admin account.');
    }

    if (targetUser.role === 'ADMIN' && (nextRole !== 'ADMIN' || nextIsActive === false)) {
      const activeAdminCount = await this.prisma.user.count({
        where: { role: 'ADMIN', isActive: true },
      });
      if (activeAdminCount <= 1) {
        throw new BadRequestException('Cannot deactivate or demote the last active admin account.');
      }
    }

    if (nextRole === 'STAFF') {
      if (!nextDepartmentId) {
        throw new BadRequestException('Staff users must be assigned to an operational department.');
      }
      const department = await this.prisma.department.findFirst({
        where: { id: nextDepartmentId, isOperational: true },
        select: { id: true, name: true },
      });
      if (!department) {
        throw new BadRequestException('Department must exist and be operational.');
      }
    } else {
      if (data.departmentId) {
        throw new BadRequestException('Only staff users can be assigned to departments.');
      }
      if (data.isManager === true) {
        throw new BadRequestException('Only staff users can be department managers.');
      }
    }

    const shouldRevokeSessions =
      nextIsActive === false ||
      nextRole !== targetUser.role ||
      nextDepartmentId !== targetUser.departmentId ||
      nextIsManager !== targetUser.isManager ||
      Boolean(hashedPassword);

    const lostStaffEligibility =
      targetUser.role === 'STAFF' &&
      (nextIsActive === false ||
        nextRole !== 'STAFF' ||
        nextDepartmentId !== targetUser.departmentId);

    const { updatedUser: updated, cleanupSummary } = await this.prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: nextName } : {}),
          ...(data.email !== undefined ? { email: nextEmail } : {}),
          ...(hashedPassword ? { password: hashedPassword } : {}),
          role: nextRole,
          departmentId: nextRole === 'STAFF' ? nextDepartmentId : null,
          isManager: nextRole === 'STAFF' ? Boolean(nextIsManager) : false,
          isActive: nextIsActive,
          specialty: nextRole === 'STAFF' ? nextSpecialty : null,
          ...(shouldRevokeSessions ? { tokenVersion: { increment: 1 } } : {}),
        },
        select: USER_SELECT,
      });

      if (shouldRevokeSessions) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      let unassignedIssuesCount = 0;
      let unassignedHelpersCount = 0;
      let unassignedSchedulesCount = 0;

      if (lostStaffEligibility) {
        const resIssues = await tx.issue.updateMany({
          where: {
            assignedStaffId: id,
            status: { notIn: ['RESOLVED', 'REJECTED'] },
          },
          data: { assignedStaffId: null },
        });
        unassignedIssuesCount = resIssues.count;

        const resHelpers = await tx.issueHelper.deleteMany({
          where: {
            userId: id,
            issue: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
          },
        });
        unassignedHelpersCount = resHelpers.count;

        const resSchedules = await tx.preventiveSchedule.updateMany({
          where: { assignedStaffId: id },
          data: { assignedStaffId: null },
        });
        unassignedSchedulesCount = resSchedules.count;
      }

      return {
        updatedUser,
        cleanupSummary: {
          unassignedIssuesCount,
          unassignedHelpersCount,
          unassignedSchedulesCount,
        },
      };
    });

    if (
      targetUser.departmentId &&
      (cleanupSummary.unassignedIssuesCount > 0 ||
        cleanupSummary.unassignedHelpersCount > 0 ||
        cleanupSummary.unassignedSchedulesCount > 0)
    ) {
      await this.notifications
        .notifyDepartmentManagers(
          targetUser.departmentId,
          `${updated.name} was removed from active department duty. Unassigned: ${cleanupSummary.unassignedIssuesCount} active ticket(s), ${cleanupSummary.unassignedHelpersCount} crew assignment(s), and ${cleanupSummary.unassignedSchedulesCount} preventive schedule(s).`,
        )
        .catch(() => undefined);
    }

    const action =
      data.isActive === false && targetUser.isActive !== false
        ? 'admin.user.suspend'
        : data.isActive === true && targetUser.isActive === false
          ? 'admin.user.reactivate'
          : hashedPassword &&
              data.role === undefined &&
              data.departmentId === undefined &&
              data.isActive === undefined
            ? 'admin.user.password_reset'
            : 'admin.user.update_scope';

    await this.auditService.createAuditLog({
      req,
      actor,
      action,
      targetType: 'User',
      targetId: id,
      metadata: {
        name: updated.name,
        passwordReset: Boolean(hashedPassword),
        ...(lostStaffEligibility ? { cleanupSummary } : {}),
        before: {
          name: targetUser.name,
          email: targetUser.email,
          role: targetUser.role,
          departmentId: targetUser.departmentId,
          isManager: targetUser.isManager,
          isActive: targetUser.isActive,
          specialty: targetUser.specialty,
        },
        after: {
          name: updated.name,
          email: updated.email,
          role: updated.role,
          departmentId: updated.departmentId,
          isManager: updated.isManager,
          isActive: updated.isActive,
          specialty: updated.specialty,
        },
      },
    });

    return {
      ...updated,
      ...(lostStaffEligibility ? { cleanupSummary } : {}),
    };
  }

  async deleteUser(actor: AuthenticatedUser, id: string, req: Request) {
    if (id === actor.id) {
      throw new BadRequestException('You cannot delete your own active admin account.');
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!targetUser) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (targetUser.role === 'ADMIN' && targetUser.isActive) {
      const activeAdminCount = await this.prisma.user.count({
        where: { role: 'ADMIN', isActive: true },
      });
      if (activeAdminCount <= 1) {
        throw new BadRequestException('Cannot delete the last active admin account.');
      }
    }

    const authoredIssuesCount = await this.prisma.issue.count({ where: { authorId: id } });
    if (authoredIssuesCount > 0) {
      throw new ConflictException(
        `Cannot delete user with ${authoredIssuesCount} reported issue(s). Suspend the account instead to preserve campus records.`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.issue.updateMany({
        where: { assignedStaffId: id },
        data: { assignedStaffId: null },
      });
      await tx.user.delete({ where: { id } });
    });

    await this.auditService.createAuditLog({
      req,
      actor,
      action: 'admin.user.delete',
      targetType: 'User',
      targetId: id,
      metadata: {
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
      },
    });

    return { deleted: true, id };
  }

  async revokeSessions(actor: AuthenticatedUser, id: string, req: Request) {
    const target = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, tokenVersion: true },
    });

    if (!target) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      const updatedUser = await tx.user.update({
        where: { id },
        data: { tokenVersion: { increment: 1 } },
        select: { tokenVersion: true },
      });

      return {
        revokedSessions: revoked.count,
        tokenVersion: updatedUser.tokenVersion,
      };
    });

    await this.auditService.createAuditLog({
      req,
      actor,
      action: 'admin.user.revoke_sessions',
      targetType: 'User',
      targetId: id,
      metadata: {
        name: target.name,
        email: target.email,
        after: {
          revokedSessions: result.revokedSessions,
          tokenVersion: result.tokenVersion,
        },
      },
    });

    return result;
  }

  async getPlatformStats() {
    const [
      totalIssues,
      resolvedIssues,
      openIssuesCount,
      criticalIssues,
      activeStaffCount,
      departments,
      deptAvgResolutionRaw,
      globalAvgRaw,
      ratingAgg,
      announcementsCount,
      recentAuditLogs,
      recentIssues,
    ] = await Promise.all([
      this.prisma.issue.count(),
      this.prisma.issue.count({ where: { status: 'RESOLVED' } }),
      this.prisma.issue.count({
        where: {
          status: { in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'] },
        },
      }),
      this.prisma.issue.count({
        where: { priority: { in: ['HIGH', 'CRITICAL'] } },
      }),
      this.prisma.user.count({
        where: { role: { in: ['STAFF', 'ADMIN'] }, isActive: true },
      }),
      this.prisma.department.findMany({
        where: { isOperational: true },
        include: {
          _count: {
            select: {
              issues: {
                where: {
                  status: { in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'] },
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      this.prisma.$queryRaw<Array<{ departmentId: string; avgResolutionMs: number }>>`
        SELECT
          "assignedDepartmentId" as "departmentId",
          AVG(EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) * 1000) as "avgResolutionMs"
        FROM "Issue"
        WHERE "status" = 'RESOLVED' AND "assignedDepartmentId" IS NOT NULL
        GROUP BY "assignedDepartmentId"
      `,
      this.prisma.$queryRaw<Array<{ avgResolutionMs: number }>>`
        SELECT AVG(EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) * 1000) as "avgResolutionMs"
        FROM "Issue"
        WHERE "status" = 'RESOLVED'
      `,
      this.prisma.issue.aggregate({
        where: { status: 'RESOLVED', rating: { not: null } },
        _sum: { rating: true },
        _count: { rating: true },
      }),
      this.prisma.campusAdvisory.count().catch(() => 0),
      this.prisma.auditLog
        .findMany({
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: { action: true, targetType: true, createdAt: true },
        })
        .catch(() => []),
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

    const deptAvgMap = new Map<string, number>();
    for (const row of deptAvgResolutionRaw) {
      deptAvgMap.set(row.departmentId, Number(row.avgResolutionMs));
    }

    const mappedDepartments = departments.map((dept) => {
      let avgResHours = 'N/A';
      const avgMs = deptAvgMap.get(dept.id);
      if (avgMs !== undefined && avgMs !== null && !Number.isNaN(avgMs)) {
        avgResHours = Math.round(avgMs / (1000 * 60 * 60)) + 'h';
      }

      return {
        id: dept.id,
        name: dept.name,
        icon: getDepartmentIcon(dept.name.toLowerCase()),
        openIssues: dept._count.issues,
        avgResolution: avgResHours,
      };
    });

    let globalAvgRes = 'N/A';
    if (globalAvgRaw.length > 0 && globalAvgRaw[0].avgResolutionMs !== null) {
      const avgMs = Number(globalAvgRaw[0].avgResolutionMs);
      globalAvgRes = Math.round(avgMs / (1000 * 60 * 60)) + 'h';
    }

    let studentSatisfaction = 'N/A';
    if (ratingAgg._count.rating > 0) {
      const totalRating = ratingAgg._sum.rating || 0;
      const maxPossible = ratingAgg._count.rating * 5;
      studentSatisfaction = Math.round((totalRating / maxPossible) * 100) + '%';
    }

    const recentActivity =
      recentAuditLogs.length > 0
        ? recentAuditLogs.map((log) => ({
            text: `${log.action} (${log.targetType})`,
            time: log.createdAt,
            category: log.targetType,
          }))
        : recentIssues.map((issue) => ({
            text: `Issue ${issue.status}: ${issue.title}`,
            time: issue.createdAt,
            category: issue.category,
          }));

    return {
      platformStats: {
        totalIssues,
        resolvedIssues,
        departments: departments.length,
        activeStaff: activeStaffCount,
        announcementsSent: announcementsCount,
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

  async listDepartmentStaff(
    user: AuthenticatedUser,
    query: { departmentId?: string; includeManagers?: string },
  ) {
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    if (user.role === 'STAFF' && !user.isManager) {
      throw new ForbiddenException('Only department managers can list department staff.');
    }

    const includeManagers = query.includeManagers === 'true' || user.role === 'ADMIN';
    const targetDepartmentId =
      user.role === 'ADMIN' ? query.departmentId || user.departmentId : user.departmentId;

    if (!targetDepartmentId) {
      return [];
    }

    const [staff, slaPolicy] = await Promise.all([
      this.prisma.user.findMany({
        where: {
          role: 'STAFF',
          departmentId: targetDepartmentId,
          ...(includeManagers ? {} : { isManager: false }),
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          email: true,
          isManager: true,
          availability: true,
          specialty: true,
          assignedIssues: {
            where: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
            select: {
              id: true,
              status: true,
              priority: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          helpingIssues: {
            where: { issue: { status: { notIn: ['RESOLVED', 'REJECTED'] } } },
            select: {
              issue: {
                select: {
                  id: true,
                  status: true,
                  priority: true,
                  createdAt: true,
                  updatedAt: true,
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      this.prisma.slaPolicy.findUnique({ where: { id: 'default' } }).catch(() => null),
    ]);

    const slaTargets = slaPolicyToTargetMap(slaPolicy);

    const payload: StaffWorkloadMember[] = staff.map((member) => {
      const uniqueIssues = new Map<
        string,
        { id: string; status: string; priority: string; createdAt: Date; updatedAt: Date }
      >();

      for (const issue of member.assignedIssues) {
        uniqueIssues.set(issue.id, issue);
      }
      for (const helper of member.helpingIssues) {
        uniqueIssues.set(helper.issue.id, helper.issue);
      }

      const activeList = Array.from(uniqueIssues.values());
      const activeCount = activeList.length;
      const overdueCount = activeList.filter((issue) => {
        const sla = getSlaInfo(
          {
            status: issue.status,
            priority: issue.priority,
            createdAt: issue.createdAt,
            updatedAt: issue.updatedAt,
          },
          slaTargets,
        );
        return sla.state === 'overdue';
      }).length;

      return {
        id: member.id,
        name: member.name,
        email: member.email,
        isManager: Boolean(member.isManager),
        availability: (member.availability ?? 'AVAILABLE') as StaffAvailability,
        specialty: member.specialty,
        activeCount,
        overdueCount,
        loadLevel: getLoadLevel(activeCount),
      };
    });

    payload.sort((a, b) => {
      const availRankA = a.availability === 'AVAILABLE' ? 0 : a.availability === 'ON_SITE' ? 1 : 2;
      const availRankB = b.availability === 'AVAILABLE' ? 0 : b.availability === 'ON_SITE' ? 1 : 2;
      if (availRankA !== availRankB) return availRankA - availRankB;
      if (a.overdueCount !== b.overdueCount) return a.overdueCount - b.overdueCount;
      if (a.activeCount !== b.activeCount) return a.activeCount - b.activeCount;
      return a.name.localeCompare(b.name);
    });

    return payload;
  }

  async updateDepartmentStaffDispatch(
    user: AuthenticatedUser,
    id: string,
    data: z.infer<typeof UpdateStaffDispatchProfileSchema>,
    req: Request,
  ) {
    if (user.role !== 'ADMIN' && (user.role !== 'STAFF' || !user.isManager)) {
      throw new ForbiddenException('Forbidden');
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Provide availability or specialty to update.');
    }

    const target = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        role: true,
        departmentId: true,
        availability: true,
        specialty: true,
      },
    });

    if (!target) {
      throw new NotFoundException('Technician not found');
    }

    if (target.role !== 'STAFF') {
      throw new BadRequestException('Dispatch attributes can only be set on staff accounts.');
    }

    if (user.role === 'STAFF' && (!user.departmentId || target.departmentId !== user.departmentId)) {
      throw new ForbiddenException('You can only manage technicians inside your own department.');
    }

    const normalizedSpecialty = normalizeStaffSpecialty(data.specialty);

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(data.availability !== undefined ? { availability: data.availability } : {}),
        ...(normalizedSpecialty !== undefined ? { specialty: normalizedSpecialty } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        availability: true,
        specialty: true,
      },
    });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'staff.dispatch_profile.update',
      targetType: 'User',
      targetId: id,
      metadata: {
        name: target.name,
        before: { availability: target.availability, specialty: target.specialty },
        after: { availability: updated.availability, specialty: updated.specialty },
      },
    });

    return updated;
  }

  async createDepartment(
    user: AuthenticatedUser,
    data: z.infer<typeof CreateDepartmentSchema>,
    req: Request,
  ) {
    const existing = await this.prisma.department.findFirst({
      where: { name: { equals: data.name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      throw new BadRequestException('A department with this name already exists');
    }

    const categoryKey =
      findCoreCategoryForDepartmentName(data.name) ?? toCategoryKey(data.name);

    const dept = await this.prisma.$transaction(async (tx) => {
      const created = await tx.department.create({
        data: { name: data.name, isOperational: true },
      });

      if (categoryKey.length >= 2) {
        const existingRule = await tx.categoryRoutingRule.findUnique({
          where: { category: categoryKey },
          select: { id: true },
        });
        if (!existingRule) {
          await tx.categoryRoutingRule.create({
            data: {
              category: categoryKey,
              departmentId: created.id,
              autoAssign: true,
              updatedById: user.id,
            },
          });
        }
      }

      return created;
    });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'admin.department.create',
      targetType: 'Department',
      targetId: dept.id,
      metadata: {
        name: dept.name,
        isOperational: dept.isOperational,
        categoryKey,
      },
    });

    return dept;
  }

  async getDepartmentWorkload(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      select: { id: true, name: true, isOperational: true },
    });

    if (!department) {
      throw new NotFoundException(`Department with ID ${id} not found`);
    }

    const [staffMembers, rawIssues, routingRules, slaPolicy] = await Promise.all([
      this.prisma.user.findMany({
        where: { departmentId: id, role: 'STAFF' },
        select: {
          id: true,
          name: true,
          email: true,
          isManager: true,
          isActive: true,
          availability: true,
          specialty: true,
        },
        orderBy: [{ isManager: 'desc' }, { name: 'asc' }],
      }),
      this.prisma.issue.findMany({
        where: { assignedDepartmentId: id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          priority: true,
          location: true,
          assignedStaffId: true,
          createdAt: true,
          updatedAt: true,
          rating: true,
          affectedStudentsCount: true,
          author: { select: { id: true, name: true } },
          assignedStaff: { select: { id: true, name: true, availability: true } },
        },
      }),
      this.prisma.categoryRoutingRule.findMany({
        where: { departmentId: id },
        select: { category: true, autoAssign: true },
        orderBy: { category: 'asc' },
      }),
      this.prisma.slaPolicy.findUnique({ where: { id: 'default' } }),
    ]);

    const slaTargets = slaPolicyToTargetMap(slaPolicy);
    const openIssues = rawIssues.filter((i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED');
    const blockerMap = await this.workBlockerService.getLatestBlockersForIssues(
      openIssues.map((i) => i.id),
    );

    let resolvedCount = 0;
    let overdueCount = 0;
    let dueSoonCount = 0;
    let unassignedCount = 0;
    let slaTrackedTotal = 0;
    let slaOnTimeCount = 0;
    let totalResolutionMs = 0;

    const staffActiveCounts = new Map<string, number>();
    const staffOverdueCounts = new Map<string, number>();
    const staffResolvedCounts = new Map<string, number>();

    const issues = rawIssues.map((issue) => {
      const sla = getSlaInfo(
        {
          priority: issue.priority,
          status: issue.status,
          createdAt: issue.createdAt,
          updatedAt: issue.updatedAt,
        },
        slaTargets,
      );

      const isClosed = issue.status === 'RESOLVED' || issue.status === 'REJECTED';
      if (issue.status === 'RESOLVED') {
        resolvedCount += 1;
        totalResolutionMs += Math.max(0, issue.updatedAt.getTime() - issue.createdAt.getTime());
        slaTrackedTotal += 1;
        if (issue.updatedAt.getTime() <= sla.dueAt.getTime()) {
          slaOnTimeCount += 1;
        }
        if (issue.assignedStaffId) {
          staffResolvedCounts.set(
            issue.assignedStaffId,
            (staffResolvedCounts.get(issue.assignedStaffId) ?? 0) + 1,
          );
        }
      } else if (!isClosed) {
        if (!issue.assignedStaffId) {
          unassignedCount += 1;
        } else {
          staffActiveCounts.set(
            issue.assignedStaffId,
            (staffActiveCounts.get(issue.assignedStaffId) ?? 0) + 1,
          );
        }

        if (sla.state === 'overdue') {
          overdueCount += 1;
          slaTrackedTotal += 1;
          if (issue.assignedStaffId) {
            staffOverdueCounts.set(
              issue.assignedStaffId,
              (staffOverdueCounts.get(issue.assignedStaffId) ?? 0) + 1,
            );
          }
        } else if (sla.state === 'due-soon') {
          dueSoonCount += 1;
          slaTrackedTotal += 1;
          slaOnTimeCount += 1;
        } else if (sla.state === 'on-track' || sla.state === 'verification') {
          slaTrackedTotal += 1;
          slaOnTimeCount += 1;
        }
      }

      return {
        id: issue.id,
        title: issue.title,
        category: issue.category,
        status: issue.status,
        priority: issue.priority,
        location: issue.location,
        assignedStaffId: issue.assignedStaffId,
        assignedStaff: issue.assignedStaff,
        author: issue.author,
        affectedStudentsCount: issue.affectedStudentsCount,
        rating: issue.rating,
        createdAt: issue.createdAt.toISOString(),
        updatedAt: issue.updatedAt.toISOString(),
        sla: {
          state: sla.state,
          statusText: sla.statusText,
          detailText: sla.detailText,
          dueLabel: sla.dueLabel,
          targetLabel: sla.targetLabel,
          progressPercent: sla.progressPercent,
        },
        blocker: isBlockerEligibleStatus(issue.status)
          ? blockerMap.get(issue.id) ?? null
          : null,
      };
    });

    const staffWorkload = staffMembers.map((member) => {
      const activeCount = staffActiveCounts.get(member.id) ?? 0;
      return {
        id: member.id,
        name: member.name,
        email: member.email,
        isManager: member.isManager,
        isActive: member.isActive,
        availability: member.availability,
        specialty: member.specialty,
        activeCount,
        overdueCount: staffOverdueCounts.get(member.id) ?? 0,
        resolvedCount: staffResolvedCounts.get(member.id) ?? 0,
        loadLevel: getLoadLevel(activeCount),
      };
    });

    const activeStaffCount = staffMembers.filter(
      (m) => m.isActive && m.availability !== 'OFF_DUTY',
    ).length;

    const avgResolutionHours =
      resolvedCount > 0
        ? Math.round((totalResolutionMs / resolvedCount / (1000 * 60 * 60)) * 10) / 10
        : 0;

    const slaComplianceRate =
      slaTrackedTotal > 0 ? Math.round((slaOnTimeCount / slaTrackedTotal) * 100) : 100;

    return {
      department,
      summary: {
        totalIssues: rawIssues.length,
        openIssues: openIssues.length,
        resolvedIssues: resolvedCount,
        unassignedIssues: unassignedCount,
        overdueCount,
        dueSoonCount,
        slaComplianceRate,
        avgResolutionHours,
        staffCount: staffMembers.length,
        activeStaffCount,
      },
      staffWorkload,
      routingRules,
      issues,
    };
  }

  async updateDepartment(
    user: AuthenticatedUser,
    id: string,
    data: z.infer<typeof UpdateDepartmentSchema>,
    req: Request,
  ) {
    const existing = await this.prisma.department.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Department with ID ${id} not found`);
    }

    const nextName = data.name ?? existing.name;
    const nextOperational = data.isOperational ?? existing.isOperational;

    if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await this.prisma.department.findFirst({
        where: {
          id: { not: id },
          name: { equals: nextName, mode: 'insensitive' },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new BadRequestException('Another department with this name already exists');
      }
    }

    const oldCore = findCoreCategoryForDepartmentName(existing.name);
    const oldKey = oldCore ?? toCategoryKey(existing.name);
    const newCore = findCoreCategoryForDepartmentName(nextName);
    const newKey = newCore ?? toCategoryKey(nextName);

    const updated = await this.prisma.$transaction(async (tx) => {
      const dept = await tx.department.update({
        where: { id },
        data: {
          name: nextName,
          isOperational: nextOperational,
        },
      });

      if (nextName !== existing.name) {
        if (oldCore) {
          await tx.categoryRoutingRule.upsert({
            where: { category: oldCore },
            create: {
              category: oldCore,
              departmentId: id,
              autoAssign: nextOperational,
              updatedById: user.id,
            },
            update: {
              departmentId: id,
              autoAssign: nextOperational,
              updatedById: user.id,
            },
          });
        } else if (oldKey && newKey && oldKey !== newKey && !isCoreCategory(newKey)) {
          const conflictingRule = await tx.categoryRoutingRule.findUnique({
            where: { category: newKey },
            select: { id: true, departmentId: true },
          });

          if (!conflictingRule || conflictingRule.departmentId === id) {
            await tx.issue.updateMany({
              where: { category: oldKey },
              data: { category: newKey },
            });
            await tx.preventiveSchedule.updateMany({
              where: { category: oldKey },
              data: { category: newKey },
            });

            if (conflictingRule) {
              await tx.categoryRoutingRule.deleteMany({
                where: { category: oldKey, departmentId: id },
              });
            } else {
              const oldRule = await tx.categoryRoutingRule.findUnique({
                where: { category: oldKey },
                select: { id: true, departmentId: true },
              });
              if (oldRule && oldRule.departmentId === id) {
                await tx.categoryRoutingRule.update({
                  where: { id: oldRule.id },
                  data: {
                    category: newKey,
                    autoAssign: nextOperational,
                    updatedById: user.id,
                  },
                });
              } else {
                await tx.categoryRoutingRule.create({
                  data: {
                    category: newKey,
                    departmentId: id,
                    autoAssign: nextOperational,
                    updatedById: user.id,
                  },
                });
              }
            }
          }
        }
      }

      return dept;
    });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'admin.department.update',
      targetType: 'Department',
      targetId: id,
      metadata: {
        title: `${existing.name} -> ${updated.name}`,
        before: { name: existing.name, isOperational: existing.isOperational },
        after: { name: updated.name, isOperational: updated.isOperational },
      },
    });

    return updated;
  }

  async deleteDepartment(user: AuthenticatedUser, id: string, req: Request) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      include: {
        _count: {
          select: { staff: true, issues: true },
        },
      },
    });

    if (!department) {
      throw new NotFoundException(`Department with ID ${id} not found`);
    }

    if (department._count.staff > 0 || department._count.issues > 0) {
      throw new BadRequestException(
        'Cannot delete a department that still has staff or issue history.',
      );
    }

    const deleted = await this.prisma.$transaction(async (tx) => {
      await tx.categoryRoutingRule.deleteMany({ where: { departmentId: id } });
      return tx.department.delete({ where: { id } });
    });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'admin.department.delete',
      targetType: 'Department',
      targetId: id,
      metadata: { name: department.name, isOperational: department.isOperational },
    });

    return deleted;
  }
}
