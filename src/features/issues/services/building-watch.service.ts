import { prisma } from '@/lib/prisma';
import { getClientIp, type AuthenticatedUser } from '@/lib/auth';
import {
  buildZonesLocationWhere,
  CAMPUS_ZONE_PRESETS,
  dedupeSavedZones,
  doesLocationMatchZone,
  isAdvisoryRelevantToZone,
  type BuildingWatchAdvisory,
  type BuildingWatchEntry,
  type StudentBuildingWatchResponse,
} from '@/features/issues/utils/building-watch';
import { parseLocationHierarchy } from '@/features/issues/utils/field-route';
import { getLatestBlockersForIssues } from '@/features/issues/services/work-blocker.service';
import { isBlockerEligibleStatus } from '@/features/issues/utils/work-blocker';
import { isAdvisoryVisibleToViewer } from '@/features/notifications/utils/advisory-targeting';

export const SAVED_ZONES_AUDIT_ACTION = 'student.preferences.saved_zones';

export async function getStudentSavedZones(userId: string): Promise<string[]> {
  try {
    const userClient = (
      prisma as unknown as {
        user?: {
          findUnique?: (args: unknown) => Promise<{ savedZones?: unknown } | null>;
        };
      }
    ).user;

    if (userClient?.findUnique) {
      const userRecord = await userClient.findUnique({
        where: { id: userId },
        select: { savedZones: true },
      });
      if (userRecord && Array.isArray(userRecord.savedZones)) {
        const normalizedFromUser = dedupeSavedZones(
          userRecord.savedZones.filter((z): z is string => typeof z === 'string')
        );
        if (normalizedFromUser.length > 0) {
          return normalizedFromUser;
        }
      }
    }

    // Legacy fallback for pre-migration records or older mocks where AuditLog stored savedZones
    const auditClient = (
      prisma as unknown as {
        auditLog?: {
          findFirst?: (args: unknown) => Promise<{ metadata?: unknown } | null>;
        };
      }
    ).auditLog;

    if (!auditClient?.findFirst) return [];

    const latest = await auditClient.findFirst({
      where: {
        targetType: 'User',
        targetId: userId,
        action: SAVED_ZONES_AUDIT_ACTION,
      },
      orderBy: { createdAt: 'desc' },
      select: { metadata: true },
    });

    const meta =
      latest?.metadata && typeof latest.metadata === 'object'
        ? (latest.metadata as Record<string, unknown>)
        : {};

    if (Array.isArray(meta.savedZones)) {
      return dedupeSavedZones(
        meta.savedZones.filter((z): z is string => typeof z === 'string')
      );
    }
  } catch (err) {
    console.warn('Unable to read student saved campus zones:', err);
  }
  return [];
}

export async function setStudentSavedZones(
  user: AuthenticatedUser,
  zones: string[],
  req: Request
): Promise<string[]> {
  const normalized = dedupeSavedZones(zones);

  await prisma.user.update({
    where: { id: user.id },
    data: { savedZones: normalized },
    select: { savedZones: true },
  });

  // Record an optional best-effort audit trail without relying on AuditLog as storage
  const auditClient = (
    prisma as unknown as {
      auditLog?: {
        create?: (args: unknown) => Promise<unknown>;
      };
    }
  ).auditLog;

  if (auditClient?.create) {
    await auditClient
      .create({
        data: {
          actorId: user.id,
          action: SAVED_ZONES_AUDIT_ACTION,
          targetType: 'User',
          targetId: user.id,
          metadata: JSON.parse(JSON.stringify({ savedZones: normalized })),
          ipAddress: getClientIp(req),
          userAgent: req.headers.get('user-agent'),
        },
      })
      .catch((err) => {
        console.warn('Unable to log savedZones audit event:', err);
      });
  }

  return normalized;
}

function collectAvailableZones(
  assetsRaw: Array<{ building: string }>,
  issueLocations: Array<{ location: string }>
): string[] {
  const zoneOptionsSet = new Set<string>(CAMPUS_ZONE_PRESETS);
  for (const asset of assetsRaw) {
    if (asset.building?.trim()) {
      zoneOptionsSet.add(asset.building.trim());
    }
  }
  for (const issue of issueLocations) {
    if (!issue?.location) continue;
    const parsed = parseLocationHierarchy(issue.location);
    if (parsed.building && parsed.building !== 'Unspecified Building') {
      zoneOptionsSet.add(parsed.building);
    }
  }
  return Array.from(zoneOptionsSet);
}

export async function getStudentBuildingWatch(
  user: AuthenticatedUser,
  overrideZones?: string[]
): Promise<StudentBuildingWatchResponse> {
  const savedZones =
    overrideZones !== undefined
      ? dedupeSavedZones(overrideZones)
      : await getStudentSavedZones(user.id);

  const now = new Date();
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const preventiveClient = (
    prisma as unknown as {
      preventiveSchedule?: {
        findMany: (args: unknown) => Promise<
          Array<{
            id: string;
            title: string;
            category: string;
            location: string;
            nextDueAt: Date;
            intervalDays: number;
          }>
        >;
      };
    }
  ).preventiveSchedule;

  const advisoryClient = (
    prisma as unknown as {
      campusAdvisory?: {
        findMany: (args: unknown) => Promise<
          Array<{
            id: string;
            title: string;
            message: string;
            audience: 'ALL' | 'STUDENTS' | 'STAFF' | 'MANAGERS' | 'DEPARTMENT';
            severity: 'INFO' | 'MAINTENANCE' | 'EMERGENCY';
            departmentId: string | null;
            isActive: boolean;
            pinBanner: boolean;
            expiresAt: Date | null;
            createdAt: Date;
          }>
        >;
      };
    }
  ).campusAdvisory;

  const assetClient = (
    prisma as unknown as {
      campusAsset?: {
        findMany: (args: unknown) => Promise<Array<{ building: string }>>;
      };
    }
  ).campusAsset;

  if (savedZones.length === 0) {
    const [assetsRaw, discoveredLocationsRaw] = await Promise.all([
      assetClient?.findMany
        ? assetClient.findMany({ select: { building: true } }).catch(() => [])
        : Promise.resolve([]),
      prisma.issue
        .findMany({
          where: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
          select: { location: true },
          distinct: ['location'],
          take: 200,
        })
        .catch(() => []),
    ]);

    return {
      savedZones: [],
      availableZones: collectAvailableZones(assetsRaw ?? [], discoveredLocationsRaw ?? []),
      buildings: [],
      highlightedAdvisories: [],
    };
  }

  const zoneLocationWhere = buildZonesLocationWhere(savedZones);

  const [
    openIssuesRaw,
    recentResolvedRaw,
    preventiveRaw,
    advisoriesRaw,
    assetsRaw,
    discoveredLocationsRaw,
  ] = await Promise.all([
    prisma.issue.findMany({
      where: {
        status: { notIn: ['RESOLVED', 'REJECTED'] },
        ...(zoneLocationWhere ?? {}),
      },
      select: {
        id: true,
        title: true,
        category: true,
        status: true,
        priority: true,
        location: true,
        affectedStudentsCount: true,
        supportVotesCount: true,
        createdAt: true,
        updatedAt: true,
        impacts: {
          where: { studentId: user.id },
          select: { id: true },
        },
        upvotes: {
          where: { userId: user.id },
          select: { id: true },
        },
      },
      orderBy: [{ priority: 'desc' }, { updatedAt: 'desc' }],
    }),
    prisma.issue.findMany({
      where: {
        status: 'RESOLVED',
        updatedAt: { gte: fourteenDaysAgo },
        ...(zoneLocationWhere ?? {}),
      },
      select: {
        id: true,
        title: true,
        category: true,
        location: true,
        updatedAt: true,
        rating: true,
        afterImageUrl: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 60,
    }),
    preventiveClient?.findMany
      ? preventiveClient
          .findMany({
            where: {
              status: 'ACTIVE',
              ...(zoneLocationWhere ?? {}),
            },
            select: {
              id: true,
              title: true,
              category: true,
              location: true,
              nextDueAt: true,
              intervalDays: true,
            },
            orderBy: { nextDueAt: 'asc' },
            take: 50,
          })
          .catch(() => [])
      : Promise.resolve([]),
    advisoryClient?.findMany
      ? advisoryClient
          .findMany({
            where: {
              isActive: true,
              OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            },
            orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
            take: 25,
          })
          .catch(() => [])
      : Promise.resolve([]),
    assetClient?.findMany
      ? assetClient
          .findMany({
            select: { building: true },
          })
          .catch(() => [])
      : Promise.resolve([]),
    prisma.issue
      .findMany({
        where: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
        select: { location: true },
        distinct: ['location'],
        take: 200,
      })
      .catch(() => []),
  ]);

  const availableZones = collectAvailableZones(assetsRaw ?? [], [
    ...(discoveredLocationsRaw ?? []),
    ...openIssuesRaw,
  ]);

  const blockerMap = await getLatestBlockersForIssues(
    openIssuesRaw.map((i) => i.id)
  );

  const visibleAdvisories = advisoriesRaw.filter((adv) =>
    isAdvisoryVisibleToViewer(adv, user, now)
  );

  const advisoryMatchesMap = new Map<
    string,
    { advisory: BuildingWatchAdvisory; matchedZones: string[] }
  >();

  const buildings: BuildingWatchEntry[] = savedZones.map((zone) => {
    const openFaults = openIssuesRaw
      .filter((issue) => doesLocationMatchZone(issue.location, zone))
      .map((issue) => {
        const parsed = parseLocationHierarchy(issue.location);
        return {
          id: issue.id,
          title: issue.title,
          category: issue.category,
          status: issue.status,
          priority: issue.priority,
          location: issue.location,
          floorLabel: parsed.floor,
          roomLabel: parsed.room,
          floorRoomLabel: parsed.floorRoomLabel,
          affectedStudentsCount: issue.affectedStudentsCount,
          supportVotesCount: issue.supportVotesCount,
          isAffected: (issue.impacts?.length ?? 0) > 0,
          hasUpvoted: (issue.upvotes?.length ?? 0) > 0,
          createdAt: issue.createdAt.toISOString(),
          updatedAt: issue.updatedAt.toISOString(),
          blocker: isBlockerEligibleStatus(issue.status)
            ? blockerMap.get(issue.id) ?? null
            : null,
        };
      });

    const preventiveCheckups = preventiveRaw
      .filter((pm) => doesLocationMatchZone(pm.location, zone))
      .map((pm) => ({
        id: pm.id,
        title: pm.title,
        category: pm.category,
        location: pm.location,
        nextDueAt: pm.nextDueAt.toISOString(),
        intervalDays: pm.intervalDays,
      }));

    const matchedAdvisories: BuildingWatchAdvisory[] = [];
    for (const adv of visibleAdvisories) {
      if (isAdvisoryRelevantToZone(adv, zone)) {
        const mapped: BuildingWatchAdvisory = {
          id: adv.id,
          title: adv.title,
          message: adv.message,
          severity: adv.severity,
          expiresAt: adv.expiresAt ? adv.expiresAt.toISOString() : null,
          createdAt: adv.createdAt.toISOString(),
        };
        matchedAdvisories.push(mapped);

        const existing = advisoryMatchesMap.get(adv.id);
        if (existing) {
          existing.matchedZones.push(zone);
        } else {
          advisoryMatchesMap.set(adv.id, {
            advisory: mapped,
            matchedZones: [zone],
          });
        }
      }
    }

    const verifiedFixes = recentResolvedRaw
      .filter((fix) => doesLocationMatchZone(fix.location, zone))
      .slice(0, 4)
      .map((fix) => ({
        id: fix.id,
        title: fix.title,
        category: fix.category,
        location: fix.location,
        updatedAt: fix.updatedAt.toISOString(),
        rating: fix.rating ?? null,
        afterImageUrl: fix.afterImageUrl ?? null,
      }));

    const blockedCount = openFaults.filter((f) => Boolean(f.blocker)).length;
    const criticalHighCount = openFaults.filter(
      (f) => f.priority === 'CRITICAL' || f.priority === 'HIGH'
    ).length;

    return {
      zone,
      openFaults,
      preventiveCheckups,
      advisories: matchedAdvisories,
      verifiedFixes,
      summary: {
        openCount: openFaults.length,
        blockedCount,
        criticalHighCount,
        preventiveCount: preventiveCheckups.length,
        advisoryCount: matchedAdvisories.length,
        verifiedCount: verifiedFixes.length,
      },
    };
  });

  const highlightedAdvisories = Array.from(advisoryMatchesMap.values()).map(
    ({ advisory, matchedZones }) => ({
      ...advisory,
      matchedZones,
    })
  );

  return {
    savedZones,
    availableZones,
    buildings,
    highlightedAdvisories,
  };
}
