import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  buildZonesLocationWhere,
  CAMPUS_ZONE_PRESETS,
  dedupeSavedZones,
  doesLocationMatchZone,
  getZoneVariants,
  isAdvisoryRelevantToZone,
  isAdvisoryVisibleToViewer,
  parseBlockerFromIssue,
  parseLocationHierarchy,
  type AuthenticatedUser,
  type BuildingWatchAdvisory,
  type BuildingWatchEntry,
  type StudentBuildingWatchResponse,
} from '@smart-campus/shared';
import { getClientIp, getUserAgent } from '../../common/utils/request-meta';
import { PrismaService } from '../../prisma/prisma.service';

export const SAVED_ZONES_AUDIT_ACTION = 'student.preferences.saved_zones';

@Injectable()
export class BuildingWatchService {
  constructor(private readonly prisma: PrismaService) {}

  async getStudentSavedZones(userId: string): Promise<string[]> {
    try {
      const userRecord = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { savedZones: true },
      });
      if (userRecord && Array.isArray(userRecord.savedZones)) {
        const normalizedFromUser = dedupeSavedZones(
          userRecord.savedZones.filter((z): z is string => typeof z === 'string'),
        );
        if (normalizedFromUser.length > 0) {
          return normalizedFromUser;
        }
      }

      const latest = await this.prisma.auditLog.findFirst({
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
          meta.savedZones.filter((z): z is string => typeof z === 'string'),
        );
      }
    } catch (err) {
      console.warn('Unable to read student saved campus zones:', err);
    }
    return [];
  }

  async setStudentSavedZones(
    user: AuthenticatedUser,
    zones: string[],
    req?: Request,
  ): Promise<string[]> {
    const normalized = dedupeSavedZones(zones);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { savedZones: normalized },
      select: { savedZones: true },
    });

    await this.prisma.auditLog
      .create({
        data: {
          actorId: user.id,
          action: SAVED_ZONES_AUDIT_ACTION,
          targetType: 'User',
          targetId: user.id,
          metadata: JSON.parse(JSON.stringify({ savedZones: normalized })),
          ipAddress: req ? getClientIp(req) : null,
          userAgent: req ? getUserAgent(req) : null,
        },
      })
      .catch((err) => {
        console.warn('Unable to log savedZones audit event:', err);
      });

    return normalized;
  }

  private collectAvailableZones(
    assetsRaw: Array<{ building: string }>,
    issueLocations: Array<{ location: string }>,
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

  async getStudentBuildingWatch(
    user: AuthenticatedUser,
    overrideZones?: string[],
  ): Promise<StudentBuildingWatchResponse> {
    const savedZones =
      overrideZones !== undefined
        ? dedupeSavedZones(overrideZones)
        : await this.getStudentSavedZones(user.id);

    const now = new Date();
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    if (savedZones.length === 0) {
      const [assetsRaw, discoveredLocationsRaw] = await Promise.all([
        this.prisma.campusAsset.findMany({ select: { building: true } }).catch(() => []),
        this.prisma.issue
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
        availableZones: this.collectAvailableZones(assetsRaw ?? [], discoveredLocationsRaw ?? []),
        buildings: [],
        highlightedAdvisories: [],
      };
    }

    const [assetsRaw, discoveredLocationsRaw, perZoneResults] = await Promise.all([
      this.prisma.campusAsset.findMany({ select: { building: true } }).catch(() => []),
      this.prisma.issue
        .findMany({
          where: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
          select: { location: true },
          distinct: ['location'],
          take: 200,
        })
        .catch(() => []),
      Promise.all(
        savedZones.map(async (zone) => {
          const zoneLocationWhere = buildZonesLocationWhere([zone]);
          const zoneVariants = getZoneVariants(zone);
          const advisoryVariantClauses = zoneVariants.flatMap((variant) => [
            { title: { contains: variant, mode: 'insensitive' as const } },
            { message: { contains: variant, mode: 'insensitive' as const } },
          ]);

          const [openIssuesRaw, recentResolvedRaw, preventiveRaw, advisoriesRaw] =
            await Promise.all([
              this.prisma.issue.findMany({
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
                  activeBlockerReason: true,
                  activeBlockerEtaNote: true,
                  activeBlockerSetAt: true,
                  activeBlockerSetById: true,
                  activeBlockerSetByName: true,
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
                take: 25,
              }),
              this.prisma.issue.findMany({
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
                take: 10,
              }),
              this.prisma.preventiveSchedule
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
                  take: 15,
                })
                .catch(() => []),
              advisoryVariantClauses.length > 0
                ? this.prisma.campusAdvisory
                    .findMany({
                      where: {
                        isActive: true,
                        pinBanner: true,
                        AND: [
                          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
                          { OR: advisoryVariantClauses },
                        ],
                      },
                      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
                      take: 15,
                    })
                    .catch(() => [])
                : Promise.resolve([]),
            ]);

          return {
            zone,
            openIssuesRaw,
            recentResolvedRaw,
            preventiveRaw,
            advisoriesRaw,
          };
        }),
      ),
    ]);

    const availableZones = this.collectAvailableZones(assetsRaw ?? [], [
      ...(discoveredLocationsRaw ?? []),
      ...perZoneResults.flatMap((entry) => entry.openIssuesRaw),
    ]);

    const advisoryMatchesMap = new Map<
      string,
      { advisory: BuildingWatchAdvisory; matchedZones: string[] }
    >();

    const buildings: BuildingWatchEntry[] = perZoneResults.map(
      ({ zone, openIssuesRaw, recentResolvedRaw, preventiveRaw, advisoriesRaw }) => {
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
              blocker: parseBlockerFromIssue(issue),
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

        const visibleAdvisories = advisoriesRaw.filter((adv) =>
          isAdvisoryVisibleToViewer(adv, user, now),
        );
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
              if (!existing.matchedZones.includes(zone)) {
                existing.matchedZones.push(zone);
              }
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
          (f) => f.priority === 'CRITICAL' || f.priority === 'HIGH',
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
      },
    );

    const highlightedAdvisories = Array.from(advisoryMatchesMap.values()).map(
      ({ advisory, matchedZones }) => ({
        ...advisory,
        matchedZones,
      }),
    );

    return {
      savedZones,
      availableZones,
      buildings,
      highlightedAdvisories,
    };
  }
}
