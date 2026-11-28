import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import {
  findCoreCategoryForDepartmentName,
  toCategoryKey,
} from '@/features/issues/utils/categories';

const CreateDepartmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name is required').max(80),
}).strict();

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = CreateDepartmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ message: 'Validation failed', errors: parsed.error.errors }, { status: 400 });
    }

    const existing = await prisma.department.findFirst({
      where: { name: { equals: parsed.data.name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ message: 'A department with this name already exists' }, { status: 400 });
    }

    const categoryKey =
      findCoreCategoryForDepartmentName(parsed.data.name) ?? toCategoryKey(parsed.data.name);

    const dept = await prisma.$transaction(async (tx) => {
      const created = await tx.department.create({
        data: { name: parsed.data.name, isOperational: true },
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

    await createAuditLog({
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

    return NextResponse.json(dept, { status: 201 });
  } catch {
    return NextResponse.json(
      { message: 'Failed to create department' },
      { status: 500 }
    );
  }
}
