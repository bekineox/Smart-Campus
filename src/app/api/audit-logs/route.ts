import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { getAuthUser } from '@/lib/auth';
import { getAuditLogClient } from '@/lib/audit';
import { prisma } from '@/lib/prisma';

function parseDateBoundary(raw: string | null, endOfDay: boolean): Date | null {
  if (!raw?.trim()) return null;
  const parsed = new Date(raw.trim());
  if (Number.isNaN(parsed.getTime())) return null;
  if (endOfDay && !raw.includes('T')) {
    parsed.setHours(23, 59, 59, 999);
  }
  return parsed;
}

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const format = searchParams.get('format');
  const action = searchParams.get('action')?.trim();
  const targetType = searchParams.get('targetType')?.trim();
  const actorId = searchParams.get('actorId')?.trim();
  const search = searchParams.get('search')?.trim();
  const fromDate = parseDateBoundary(searchParams.get('from'), false);
  const toDate = parseDateBoundary(searchParams.get('to'), true);

  // Legacy array format preserved for existing lightweight widgets
  if (format !== 'paged') {
    const parsedTake = parseInt(searchParams.get('take') || '50', 10);
    const take = Math.min(Math.max(Number.isNaN(parsedTake) ? 50 : parsedTake, 1), 100);

    const logs = await getAuditLogClient().findMany({
      where: action ? { action } : undefined,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        actor: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return NextResponse.json(logs);
  }

  const parsedTake = parseInt(searchParams.get('take') || '200', 10);
  const take = Math.min(Math.max(Number.isNaN(parsedTake) ? 200 : parsedTake, 1), 500);

  const where: Prisma.AuditLogWhereInput = {};
  if (action) where.action = action;
  if (targetType) where.targetType = targetType;
  if (actorId) where.actorId = actorId;

  if (fromDate || toDate) {
    where.createdAt = {
      ...(fromDate ? { gte: fromDate } : {}),
      ...(toDate ? { lte: toDate } : {}),
    };
  }

  if (search) {
    where.OR = [
      { action: { contains: search, mode: 'insensitive' } },
      { targetId: { contains: search, mode: 'insensitive' } },
      { targetType: { contains: search, mode: 'insensitive' } },
      { actor: { name: { contains: search, mode: 'insensitive' } } },
      { actor: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const userClient = (
    prisma as unknown as {
      user?: {
        findMany: (args: unknown) => Promise<
          Array<{ id: string; name: string; email: string; role: string }>
        >;
      };
    }
  ).user;

  const [logs, totalCount, distinctActions, distinctTargets, distinctActors] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        actor: { select: { id: true, name: true, email: true, role: true } },
      },
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      distinct: ['action'],
      select: { action: true },
      orderBy: { action: 'asc' },
      take: 100,
    }),
    prisma.auditLog.findMany({
      distinct: ['targetType'],
      select: { targetType: true },
      orderBy: { targetType: 'asc' },
      take: 50,
    }),
    userClient?.findMany
      ? userClient
          .findMany({
            where: { auditLogs: { some: {} } },
            select: { id: true, name: true, email: true, role: true },
            orderBy: { name: 'asc' },
            take: 100,
          })
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  return NextResponse.json({
    logs,
    totalCount,
    facets: {
      actions: distinctActions.map((a) => a.action),
      targetTypes: distinctTargets.map((t) => t.targetType),
      actors: distinctActors,
    },
  });
}
