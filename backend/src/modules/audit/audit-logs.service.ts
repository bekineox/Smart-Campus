import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface AuditLogQueryDto {
  format?: string;
  action?: string;
  targetType?: string;
  actorId?: string;
  search?: string;
  from?: string;
  to?: string;
  take?: string;
  limit?: string;
  page?: string;
  skip?: string;
}

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseDateBoundary(raw: string | undefined, endOfDay: boolean): Date | null {
    if (!raw?.trim()) return null;
    const parsed = new Date(raw.trim());
    if (Number.isNaN(parsed.getTime())) return null;
    if (endOfDay && !raw.includes('T')) {
      parsed.setHours(23, 59, 59, 999);
    }
    return parsed;
  }

  async queryLogs(query: AuditLogQueryDto) {
    const action = query.action?.trim();

    if (query.format !== 'paged') {
      const parsedTake = parseInt(query.take || '50', 10);
      const take = Math.min(Math.max(Number.isNaN(parsedTake) ? 50 : parsedTake, 1), 100);

      return this.prisma.auditLog.findMany({
        where: action ? { action } : undefined,
        orderBy: { createdAt: 'desc' },
        take,
        include: {
          actor: { select: { id: true, name: true, email: true, role: true } },
        },
      });
    }

    const targetType = query.targetType?.trim();
    const actorId = query.actorId?.trim();
    const search = query.search?.trim();
    const fromDate = this.parseDateBoundary(query.from, false);
    const toDate = this.parseDateBoundary(query.to, true);

    const parsedLimit = parseInt(query.limit || query.take || '50', 10);
    const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 50 : parsedLimit, 1), 250);
    const parsedPage = parseInt(query.page || '1', 10);
    const page = Math.max(Number.isNaN(parsedPage) ? 1 : parsedPage, 1);
    const parsedSkip = parseInt(query.skip || '', 10);
    const skip = !Number.isNaN(parsedSkip) && parsedSkip >= 0 ? parsedSkip : (page - 1) * limit;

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

    const [logs, totalCount, distinctActions, distinctTargets, distinctActors] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
        include: {
          actor: { select: { id: true, name: true, email: true, role: true } },
        },
      }),
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        distinct: ['action'],
        select: { action: true },
        orderBy: { action: 'asc' },
        take: 100,
      }),
      this.prisma.auditLog.findMany({
        distinct: ['targetType'],
        select: { targetType: true },
        orderBy: { targetType: 'asc' },
        take: 50,
      }),
      this.prisma.user
        .findMany({
          where: { auditLogs: { some: {} } },
          select: { id: true, name: true, email: true, role: true },
          orderBy: { name: 'asc' },
          take: 100,
        })
        .catch(() => []),
    ]);

    const totalPages = totalCount > 0 ? Math.ceil(totalCount / limit) : 0;

    return {
      logs,
      totalCount,
      page,
      limit,
      totalPages,
      facets: {
        actions: distinctActions.map((a) => a.action),
        targetTypes: distinctTargets.map((t) => t.targetType),
        actors: distinctActors,
      },
    };
  }
}
