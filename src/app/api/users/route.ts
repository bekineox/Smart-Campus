import { NextResponse } from 'next/server';
import type { Prisma, Role } from '@prisma/client';
import bcrypt from 'bcrypt';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { normalizeEmail } from '@/lib/auth-service';
import { createAuditLog } from '@/lib/audit';
import { AdminCreateUserSchema } from '@/shared';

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

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'users:manage')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const isPaginated = searchParams.has('page') || searchParams.has('limit');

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
    const users = await prisma.user.findMany({
      select: selectWithSessions,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(users);
  }

  const parsedLimit = parseInt(searchParams.get('limit') || '25', 10);
  const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 25 : parsedLimit, 1), 100);
  const parsedPage = parseInt(searchParams.get('page') || '1', 10);
  const page = Math.max(Number.isNaN(parsedPage) ? 1 : parsedPage, 1);
  const skip = (page - 1) * limit;

  const roleParam = searchParams.get('role')?.trim().toUpperCase();
  const statusParam = searchParams.get('status')?.trim().toUpperCase();
  const search = searchParams.get('search')?.trim();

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
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: selectWithSessions,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    }),
    prisma.user.count(),
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.user.count({ where: { role: 'STAFF' } }),
    prisma.user.count({ where: { role: 'ADMIN' } }),
    prisma.user.count({ where: { role: 'UNION_PRESIDENT' } }),
    prisma.user.count({ where: { isActive: false } }),
  ]);

  const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

  return NextResponse.json({
    data: users,
    meta: { total, page, limit, totalPages },
    counts: {
      ALL: allCount,
      STUDENT: studentCount,
      STAFF: staffCount,
      ADMIN: adminCount,
      UNION_PRESIDENT: presidentCount,
      SUSPENDED: suspendedCount,
    },
  });
}

export async function POST(req: Request) {
  const actor = await getAuthUser(req);
  if (!actor || !hasPermission(actor.role, 'users:manage')) {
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
