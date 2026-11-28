import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import {
  findCoreCategoryForDepartmentName,
  isCoreCategory,
  toCategoryKey,
} from '@/features/issues/utils/categories';

const UpdateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2, 'Department name is required').max(80).optional(),
    isOperational: z.boolean().optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.isOperational !== undefined, {
    message: 'Provide a department name or operational flag to update',
  });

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
    const parsed = UpdateDepartmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Validation failed', errors: parsed.error.errors },
        { status: 400 }
      );
    }

    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: `Department with ID ${id} not found` }, { status: 404 });
    }

    const nextName = parsed.data.name ?? existing.name;
    const nextOperational = parsed.data.isOperational ?? existing.isOperational;

    if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await prisma.department.findFirst({
        where: {
          id: { not: id },
          name: { equals: nextName, mode: 'insensitive' },
        },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json(
          { message: 'Another department with this name already exists' },
          { status: 400 }
        );
      }
    }

    const oldCore = findCoreCategoryForDepartmentName(existing.name);
    const oldKey = oldCore ?? toCategoryKey(existing.name);
    const newCore = findCoreCategoryForDepartmentName(nextName);
    const newKey = newCore ?? toCategoryKey(nextName);

    const updated = await prisma.$transaction(async (tx) => {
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

    await createAuditLog({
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

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { message: 'Failed to update department' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const department = await prisma.department.findUnique({
      where: { id },
      include: {
        _count: {
          select: { staff: true, issues: true },
        },
      },
    });

    if (!department) {
      return NextResponse.json({ message: `Department with ID ${id} not found` }, { status: 404 });
    }

    if (department._count.staff > 0 || department._count.issues > 0) {
      return NextResponse.json(
        { message: 'Cannot delete a department that still has staff or issue history.' },
        { status: 400 }
      );
    }

    const deleted = await prisma.$transaction(async (tx) => {
      await tx.categoryRoutingRule.deleteMany({
        where: { departmentId: id },
      });
      return tx.department.delete({
        where: { id },
      });
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.department.delete',
      targetType: 'Department',
      targetId: id,
      metadata: { name: department.name, isOperational: department.isOperational },
    });

    return NextResponse.json(deleted);
  } catch {
    return NextResponse.json(
      { message: 'Failed to delete department' },
      { status: 500 }
    );
  }
}
