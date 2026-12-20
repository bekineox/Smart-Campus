import type { IssueStatus, Priority, Prisma } from '@prisma/client';
import {
  buildZonesLocationWhere,
  CLAIMABLE_POOL_PRIORITIES,
  CLAIMABLE_POOL_STATUSES,
  getSlaHoursForPriority,
  slaPolicyToTargetMap,
  toCategoryKey,
  type SlaTargetHoursMap,
} from '@smart-campus/shared';

export interface IssueQueryUser {
  id: string;
  role: string;
  isManager?: boolean;
  departmentId?: string | null;
}

const VALID_STATUSES = new Set<IssueStatus>([
  'REPORTED',
  'ASSIGNED',
  'IN_PROGRESS',
  'VERIFICATION',
  'RESOLVED',
  'REJECTED',
]);

const VALID_PRIORITIES = new Set<Priority>(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

export function buildSlaBreachedWhere(
  slaTargets: SlaTargetHoursMap = slaPolicyToTargetMap(null),
  now: Date = new Date(),
): Prisma.IssueWhereInput {
  const priorities: Priority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const nowMs = now.getTime();
  return {
    AND: [
      { status: { notIn: ['RESOLVED', 'REJECTED', 'VERIFICATION'] } },
      { activeBlockerReason: null },
      {
        OR: priorities.map((priority) => ({
          priority,
          createdAt: {
            lt: new Date(nowMs - getSlaHoursForPriority(priority, slaTargets) * 60 * 60 * 1000),
          },
        })),
      },
    ],
  };
}

export interface IssueListQueryParams {
  status?: string;
  category?: string;
  priority?: string;
  departmentId?: string;
  unassigned?: string;
  assignment?: string;
  breached?: string;
  scope?: string;
  building?: string;
  search?: string;
}

export function buildIssuesWhereClause(
  user: IssueQueryUser,
  params: IssueListQueryParams,
  slaTargets?: SlaTargetHoursMap,
): Prisma.IssueWhereInput {
  const clauses: Prisma.IssueWhereInput[] = [];

  if (user.role === 'STAFF') {
    if (user.isManager) {
      clauses.push(
        user.departmentId
          ? { assignedDepartmentId: user.departmentId }
          : { id: '__no_department__' },
      );
    } else {
      const claimableClause: Prisma.IssueWhereInput[] = user.departmentId
        ? [
            {
              assignedDepartmentId: user.departmentId,
              assignedStaffId: null,
              status: { in: [...CLAIMABLE_POOL_STATUSES] },
              priority: { in: [...CLAIMABLE_POOL_PRIORITIES] },
            },
          ]
        : [];
      clauses.push({
        OR: [
          { assignedStaffId: user.id },
          { helpers: { some: { userId: user.id } } },
          ...claimableClause,
        ],
      });
    }
  } else if (user.role !== 'ADMIN' && user.role !== 'STUDENT') {
    clauses.push({ id: '__unauthorized_role__' });
  }

  const rawStatus = params.status?.trim();
  if (rawStatus && rawStatus.toUpperCase() !== 'ALL') {
    const upper = rawStatus.toUpperCase();
    if (upper === 'ACTIVE' || upper === 'OPEN') {
      clauses.push({ status: { notIn: ['RESOLVED', 'REJECTED'] } });
    } else {
      const requested = upper
        .split(',')
        .map((s) => s.trim() as IssueStatus)
        .filter((s) => VALID_STATUSES.has(s));
      if (requested.length === 1) {
        clauses.push({ status: requested[0] });
      } else if (requested.length > 1) {
        clauses.push({ status: { in: requested } });
      }
    }
  }

  const rawCategory = params.category?.trim();
  if (rawCategory && rawCategory.toUpperCase() !== 'ALL') {
    const normalized = toCategoryKey(rawCategory);
    if (normalized) {
      clauses.push({
        category: { equals: normalized, mode: 'insensitive' },
      });
    }
  }

  const rawPriority = params.priority?.trim();
  if (rawPriority && rawPriority.toUpperCase() !== 'ALL') {
    const requested = rawPriority
      .toUpperCase()
      .split(',')
      .map((p) => p.trim() as Priority)
      .filter((p) => VALID_PRIORITIES.has(p));
    if (requested.length === 1) {
      clauses.push({ priority: requested[0] });
    } else if (requested.length > 1) {
      clauses.push({ priority: { in: requested } });
    }
  }

  const rawDepartmentId = params.departmentId?.trim();
  if (rawDepartmentId && rawDepartmentId.toUpperCase() !== 'ALL') {
    if (rawDepartmentId.toUpperCase() === 'UNASSIGNED') {
      clauses.push({ assignedDepartmentId: null });
    } else {
      clauses.push({ assignedDepartmentId: rawDepartmentId });
    }
  }

  if (params.unassigned === 'true') {
    if (user.role === 'STAFF') {
      clauses.push({ assignedStaffId: null });
    } else {
      clauses.push({ assignedDepartmentId: null });
    }
  }

  const assignment = params.assignment?.trim().toLowerCase();
  if (assignment === 'unassigned') {
    clauses.push({ assignedStaffId: null });
  } else if (assignment === 'assigned') {
    clauses.push({ assignedStaffId: { not: null } });
  }

  if (params.breached === 'true') {
    clauses.push(buildSlaBreachedWhere(slaTargets ?? slaPolicyToTargetMap(null)));
  }

  const scope = params.scope?.trim().toLowerCase();
  if (scope === 'mine') {
    clauses.push({ authorId: user.id });
  } else if (scope === 'supported') {
    clauses.push({ upvotes: { some: { userId: user.id } } });
  }

  const building = params.building?.trim();
  if (building && building.toUpperCase() !== 'ALL') {
    const zoneWhere = buildZonesLocationWhere([building]);
    if (zoneWhere) {
      clauses.push(zoneWhere);
    }
  }

  const search = params.search?.trim();
  if (search) {
    clauses.push({
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ],
    });
  }

  if (clauses.length === 0) return {};
  if (clauses.length === 1) return clauses[0];
  return { AND: clauses };
}
