import type { IssueStatus, Priority, Prisma } from '@prisma/client';
import { toCategoryKey } from '@/features/issues/utils/categories';
import { buildZonesLocationWhere } from '@/features/issues/utils/building-watch';
import {
  getSlaHoursForPriority,
  slaPolicyToTargetMap,
  type SlaTargetHoursMap,
} from '@/features/issues/utils/sla';
import {
  CLAIMABLE_POOL_PRIORITIES,
  CLAIMABLE_POOL_STATUSES,
} from '@/features/issues/utils/issue-permissions';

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

const VALID_PRIORITIES = new Set<Priority>([
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
]);

export function buildSlaBreachedWhere(
  slaTargets: SlaTargetHoursMap = slaPolicyToTargetMap(null),
  now: Date = new Date()
): Prisma.IssueWhereInput {
  const priorities: Priority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const nowMs = now.getTime();
  return {
    AND: [
      { status: { notIn: ['RESOLVED', 'REJECTED', 'VERIFICATION'] } },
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

/**
 * Builds a strict Prisma `IssueWhereInput` combining mandatory role-visibility
 * boundaries with optional server-side filter parameters (`status`, `category`,
 * `priority`, `departmentId`, `unassigned`, `assignment`, `breached`, `scope`,
 * `building`, `search`).
 */
export function buildIssuesWhereClause(
  user: IssueQueryUser,
  searchParams: URLSearchParams,
  slaTargets?: SlaTargetHoursMap
): Prisma.IssueWhereInput {
  const clauses: Prisma.IssueWhereInput[] = [];

  if (user.role === 'STAFF') {
    if (user.isManager) {
      clauses.push({
        assignedDepartmentId: user.departmentId || undefined,
      });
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
  }

  const rawStatus = searchParams.get('status')?.trim();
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

  const rawCategory = searchParams.get('category')?.trim();
  if (rawCategory && rawCategory.toUpperCase() !== 'ALL') {
    const normalized = toCategoryKey(rawCategory);
    if (normalized) {
      clauses.push({
        category: { equals: normalized, mode: 'insensitive' },
      });
    }
  }

  const rawPriority = searchParams.get('priority')?.trim();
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

  const rawDepartmentId = searchParams.get('departmentId')?.trim();
  if (rawDepartmentId && rawDepartmentId.toUpperCase() !== 'ALL') {
    if (rawDepartmentId.toUpperCase() === 'UNASSIGNED') {
      clauses.push({ assignedDepartmentId: null });
    } else {
      clauses.push({ assignedDepartmentId: rawDepartmentId });
    }
  }

  if (searchParams.get('unassigned') === 'true') {
    if (user.role === 'STAFF') {
      clauses.push({ assignedStaffId: null });
    } else {
      clauses.push({ assignedDepartmentId: null });
    }
  }

  const assignment = searchParams.get('assignment')?.trim().toLowerCase();
  if (assignment === 'unassigned') {
    clauses.push({ assignedStaffId: null });
  } else if (assignment === 'assigned') {
    clauses.push({ assignedStaffId: { not: null } });
  }

  if (searchParams.get('breached') === 'true') {
    clauses.push(buildSlaBreachedWhere(slaTargets ?? slaPolicyToTargetMap(null)));
  }

  const scope = searchParams.get('scope')?.trim().toLowerCase();
  if (scope === 'mine') {
    clauses.push({ authorId: user.id });
  } else if (scope === 'supported') {
    clauses.push({ upvotes: { some: { userId: user.id } } });
  }

  const building = searchParams.get('building')?.trim();
  if (building && building.toUpperCase() !== 'ALL') {
    const zoneWhere = buildZonesLocationWhere([building]);
    if (zoneWhere) {
      clauses.push(zoneWhere);
    }
  }

  const search = searchParams.get('search')?.trim();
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
