import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { normalizeEmail } from '@/lib/auth-service';
import { createAuditLog } from '@/lib/audit';
import { notifyDepartmentManagers } from '@/features/notifications/services/notification.service';

const RoleSchema = z.enum(['STUDENT', 'STAFF', 'ADMIN', 'UNION_PRESIDENT']);

const UpdateUserScopeSchema = z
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

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'users:manage')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = UpdateUserScopeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Validation failed', errors: parsed.error.errors },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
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
      return NextResponse.json({ message: `User with ID ${id} not found` }, { status: 404 });
    }

    const nextName = parsed.data.name !== undefined ? parsed.data.name.trim() : targetUser.name;
    const nextEmail =
      parsed.data.email !== undefined ? normalizeEmail(parsed.data.email) : targetUser.email;
    const nextRole = parsed.data.role ?? targetUser.role;
    const nextDepartmentId =
      parsed.data.departmentId !== undefined ? parsed.data.departmentId : targetUser.departmentId;
    const nextIsManager =
      parsed.data.isManager !== undefined ? parsed.data.isManager : targetUser.isManager;
    const nextIsActive =
      parsed.data.isActive !== undefined ? parsed.data.isActive : targetUser.isActive;
    const nextSpecialty =
      parsed.data.specialty !== undefined
        ? parsed.data.specialty?.trim() || null
        : targetUser.specialty;

    if (nextEmail.toLowerCase() !== targetUser.email.toLowerCase()) {
      const duplicate = await prisma.user.findFirst({
        where: {
          email: { equals: nextEmail, mode: 'insensitive' },
          id: { not: id },
        },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json(
          { message: 'Another account already uses this email address.' },
          { status: 409 }
        );
      }
    }

    const hashedPassword = parsed.data.newPassword
      ? await bcrypt.hash(parsed.data.newPassword, 10)
      : null;

    if (targetUser.id === user.id && nextRole !== 'ADMIN') {
      return NextResponse.json(
        { message: 'You cannot remove your own admin role.' },
        { status: 400 }
      );
    }

    if (targetUser.id === user.id && nextIsActive === false) {
      return NextResponse.json(
        { message: 'You cannot suspend your own active admin account.' },
        { status: 400 }
      );
    }

    if (targetUser.role === 'ADMIN' && (nextRole !== 'ADMIN' || nextIsActive === false)) {
      const activeAdminCount = await prisma.user.count({
        where: { role: 'ADMIN', isActive: true },
      });
      if (activeAdminCount <= 1) {
        return NextResponse.json(
          { message: 'Cannot deactivate or demote the last active admin account.' },
          { status: 400 }
        );
      }
    }

    if (nextRole === 'STAFF') {
      if (!nextDepartmentId) {
        return NextResponse.json(
          { message: 'Staff users must be assigned to an operational department.' },
          { status: 400 }
        );
      }

      const department = await prisma.department.findFirst({
        where: { id: nextDepartmentId, isOperational: true },
        select: { id: true, name: true },
      });

      if (!department) {
        return NextResponse.json(
          { message: 'Department must exist and be operational.' },
          { status: 400 }
        );
      }
    } else {
      if (parsed.data.departmentId) {
        return NextResponse.json(
          { message: 'Only staff users can be assigned to departments.' },
          { status: 400 }
        );
      }
      if (parsed.data.isManager === true) {
        return NextResponse.json(
          { message: 'Only staff users can be department managers.' },
          { status: 400 }
        );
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

    const { updatedUser: updated, cleanupSummary } = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id },
        data: {
          ...(parsed.data.name !== undefined ? { name: nextName } : {}),
          ...(parsed.data.email !== undefined ? { email: nextEmail } : {}),
          ...(hashedPassword ? { password: hashedPassword } : {}),
          role: nextRole,
          departmentId: nextRole === 'STAFF' ? nextDepartmentId : null,
          isManager: nextRole === 'STAFF' ? Boolean(nextIsManager) : false,
          isActive: nextIsActive,
          specialty: nextRole === 'STAFF' ? nextSpecialty : null,
          ...(shouldRevokeSessions ? { tokenVersion: { increment: 1 } } : {}),
        },
        select: {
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
        },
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
        const txClients = tx as unknown as {
          issue?: {
            updateMany?: (args: {
              where: { assignedStaffId: string; status: { notIn: string[] } };
              data: { assignedStaffId: null };
            }) => Promise<{ count: number }>;
          };
          issueHelper?: {
            deleteMany?: (args: {
              where: { userId: string; issue: { status: { notIn: string[] } } };
            }) => Promise<{ count: number }>;
          };
          preventiveSchedule?: {
            updateMany?: (args: {
              where: { assignedStaffId: string };
              data: { assignedStaffId: null };
            }) => Promise<{ count: number }>;
          };
        };

        if (typeof txClients.issue?.updateMany === 'function') {
          const res = await txClients.issue.updateMany({
            where: {
              assignedStaffId: id,
              status: { notIn: ['RESOLVED', 'REJECTED'] },
            },
            data: { assignedStaffId: null },
          });
          unassignedIssuesCount = res.count;
        }

        if (typeof txClients.issueHelper?.deleteMany === 'function') {
          const res = await txClients.issueHelper.deleteMany({
            where: {
              userId: id,
              issue: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
            },
          });
          unassignedHelpersCount = res.count;
        }

        if (typeof txClients.preventiveSchedule?.updateMany === 'function') {
          const res = await txClients.preventiveSchedule.updateMany({
            where: { assignedStaffId: id },
            data: { assignedStaffId: null },
          });
          unassignedSchedulesCount = res.count;
        }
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
      await notifyDepartmentManagers(
        targetUser.departmentId,
        `${updated.name} was removed from active department duty. Unassigned: ${cleanupSummary.unassignedIssuesCount} active ticket(s), ${cleanupSummary.unassignedHelpersCount} crew assignment(s), and ${cleanupSummary.unassignedSchedulesCount} preventive schedule(s).`
      ).catch(() => undefined);
    }

    const action =
      parsed.data.isActive === false && targetUser.isActive !== false
        ? 'admin.user.suspend'
        : parsed.data.isActive === true && targetUser.isActive === false
          ? 'admin.user.reactivate'
          : hashedPassword &&
              parsed.data.role === undefined &&
              parsed.data.departmentId === undefined &&
              parsed.data.isActive === undefined
            ? 'admin.user.password_reset'
            : 'admin.user.update_scope';

    await createAuditLog({
      req,
      actor: user,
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

    return NextResponse.json({
      ...updated,
      ...(lostStaffEligibility ? { cleanupSummary } : {}),
    });
  } catch (error) {
    console.error('Failed to update user:', error);
    return NextResponse.json({ message: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'users:manage')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  if (id === user.id) {
    return NextResponse.json(
      { message: 'You cannot delete your own active admin account.' },
      { status: 400 }
    );
  }

  try {
    const targetUser = await prisma.user.findUnique({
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
      return NextResponse.json({ message: `User with ID ${id} not found` }, { status: 404 });
    }

    if (targetUser.role === 'ADMIN' && targetUser.isActive) {
      const activeAdminCount = await prisma.user.count({
        where: { role: 'ADMIN', isActive: true },
      });
      if (activeAdminCount <= 1) {
        return NextResponse.json(
          { message: 'Cannot delete the last active admin account.' },
          { status: 400 }
        );
      }
    }

    const prismaClients = prisma as unknown as {
      issue?: { count?: (args: { where: { authorId: string } }) => Promise<number> };
    };
    const authoredIssuesCount =
      typeof prismaClients.issue?.count === 'function'
        ? await prismaClients.issue.count({ where: { authorId: id } })
        : 0;

    if (authoredIssuesCount > 0) {
      return NextResponse.json(
        {
          message: `Cannot delete user with ${authoredIssuesCount} reported issue(s). Suspend the account instead to preserve campus records.`,
        },
        { status: 409 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const txClients = tx as unknown as {
        issue?: {
          updateMany?: (args: {
            where: { assignedStaffId: string };
            data: { assignedStaffId: null };
          }) => Promise<unknown>;
        };
        user: {
          delete: (args: { where: { id: string } }) => Promise<unknown>;
        };
      };

      if (typeof txClients.issue?.updateMany === 'function') {
        await txClients.issue.updateMany({
          where: { assignedStaffId: id },
          data: { assignedStaffId: null },
        });
      }

      await txClients.user.delete({ where: { id } });
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.user.delete',
      targetType: 'User',
      targetId: id,
      metadata: {
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
      },
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('Failed to delete user:', error);
    return NextResponse.json({ message: 'Failed to delete user' }, { status: 500 });
  }
}
