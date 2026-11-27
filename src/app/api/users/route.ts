import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { normalizeEmail } from '@/lib/auth-service';
import { createAuditLog } from '@/lib/audit';
import { AdminCreateUserSchema } from '@/shared';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const now = new Date();
  const users = await prisma.user.findMany({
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
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const actor = await getAuthUser(req);
  if (!actor || actor.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const validated = AdminCreateUserSchema.parse(body);
    const normalizedEmail = normalizeEmail(validated.email);

    const existing = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { message: 'An account with this email address already exists.' },
        { status: 409 }
      );
    }

    let departmentId: string | null = null;
    if (validated.role === 'STAFF') {
      if (!validated.departmentId) {
        return NextResponse.json(
          { message: 'Staff accounts must be assigned to an operational department.' },
          { status: 400 }
        );
      }
      const dept = await prisma.department.findFirst({
        where: { id: validated.departmentId, isOperational: true },
        select: { id: true },
      });
      if (!dept) {
        return NextResponse.json(
          { message: 'Selected department must exist and be operational.' },
          { status: 400 }
        );
      }
      departmentId = dept.id;
    } else if (validated.isManager) {
      return NextResponse.json(
        { message: 'Only staff users can be marked as department managers.' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(validated.password, 10);
    const specialty =
      validated.role === 'STAFF' ? validated.specialty?.trim() || null : null;

    const created = await prisma.user.create({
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

    await createAuditLog({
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

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Admin create user error:', error);
    return NextResponse.json(
      { message: 'Failed to create user account' },
      { status: 500 }
    );
  }
}
