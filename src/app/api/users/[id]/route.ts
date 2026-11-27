import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

const RoleSchema = z.enum(['STUDENT', 'STAFF', 'ADMIN']);

const UpdateUserScopeSchema = z
  .object({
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
  if (!user || user.role !== 'ADMIN') {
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
      nextIsManager !== targetUser.isManager;

    const updated = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id },
        data: {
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

      return updatedUser;
    });

    const action =
      parsed.data.isActive === false && targetUser.isActive !== false
        ? 'admin.user.suspend'
        : parsed.data.isActive === true && targetUser.isActive === false
          ? 'admin.user.reactivate'
          : 'admin.user.update_scope';

    await createAuditLog({
      req,
      actor: user,
      action,
      targetType: 'User',
      targetId: id,
      metadata: {
        name: targetUser.name,
        before: {
          role: targetUser.role,
          departmentId: targetUser.departmentId,
          isManager: targetUser.isManager,
          isActive: targetUser.isActive,
          specialty: targetUser.specialty,
        },
        after: {
          role: updated.role,
          departmentId: updated.departmentId,
          isManager: updated.isManager,
          isActive: updated.isActive,
          specialty: updated.specialty,
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update user:', error);
    return NextResponse.json({ message: 'Failed to update user' }, { status: 500 });
  }
}
