import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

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

    const dept = await prisma.department.create({
      data: { name: parsed.data.name, isOperational: true },
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.department.create',
      targetType: 'Department',
      targetId: dept.id,
      metadata: { name: dept.name, isOperational: dept.isOperational },
    });

    return NextResponse.json(dept, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Failed to create department' },
      { status: 500 }
    );
  }
}
