import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import type { IssueStatus, Prisma } from '@prisma/client';
import type { Request } from 'express';
import {
  canAccessIssueWorkspace,
  canViewInternalIssueData,
  canViewIssue,
  CORE_CATEGORIES,
  DIAGNOSTIC_COMMENT_HEADER,
  distanceMeters,
  findCoreCategoryForDepartmentName,
  getCategoryEmoji,
  getCategoryTicketPrefix,
  getZoneVariants,
  hasPermission,
  humanizeCategoryKey,
  parseDiagnosticWorkLog,
  parseLocationHierarchy,
  toCategoryKey,
  type AuthenticatedUser,
  type DiagnosticSummary,
  type IssueCategoryOption,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import { CloudinaryService } from '../../common/services/cloudinary.service';
import {
  PG_NOTIFY_CHANNELS,
  PgPubSubService,
} from '../../common/services/pg-pubsub.service';
import {
  UploadValidationError,
  validateMulterImageFile,
  type UploadedFileLike,
} from '../../common/utils/upload-validation';
import { PrismaService } from '../../prisma/prisma.service';
import { buildIssuesWhereClause } from './issue-query.util';

const ACTIVE_STATUSES: IssueStatus[] = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'];
const NON_ALPHANUMERIC_REGEX = /[^a-z0-9\s]/g;
const WHITESPACE_REGEX = /\s+/g;
const TYPING_TTL_MS = 4_500;
const TYPING_PRUNE_INTERVAL_MS = 60_000;
const MAX_TYPING_ISSUES = 500;
const MAX_TYPING_USERS_PER_ISSUE = 20;

interface DuplicateCandidateRow {
  id: string;
  title: string;
  description: string;
  status: IssueStatus;
  location: string;
  latitude: number | null;
  longitude: number | null;
  supportVotesCount: number;
  affectedStudentsCount: number;
  hasUpvoted: boolean;
  ftsRank?: number | null;
  titleSim?: number | null;
  locationSim?: number | null;
}

interface TypingEntry {
  userId: string;
  userName: string;
  isInternal: boolean;
  expiresAt: number;
}

function buildBoundingBox(
  latitude: number | undefined,
  longitude: number | undefined,
  radiusMeters: number,
): Prisma.IssueWhereInput | null {
  if (latitude === undefined || longitude === undefined) return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const latDelta = radiusMeters / 111_320;
  const cosLat = Math.max(Math.cos((latitude * Math.PI) / 180), 0.01);
  const lngDelta = radiusMeters / (111_320 * cosLat);
  return {
    latitude: { gte: latitude - latDelta, lte: latitude + latDelta },
    longitude: { gte: longitude - lngDelta, lte: longitude + lngDelta },
  };
}

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(NON_ALPHANUMERIC_REGEX, ' ')
    .replace(WHITESPACE_REGEX, ' ')
    .trim();
}

function tokens(value: string, stopWords: Set<string>) {
  return normalizeText(value)
    .split(' ')
    .filter((token) => token.length >= 2 && !stopWords.has(token));
}

interface TypingEventPayload {
  issueId: string;
  userId: string;
  entry: TypingEntry | null;
}

@Injectable()
export class IssueDiscoveryService implements OnModuleInit, OnModuleDestroy {
  private readonly typingStore = new Map<string, Map<string, TypingEntry>>();
  private unsubscribeTypingPubSub: (() => void) | null = null;
  private pruneTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
    @Optional() private readonly auditService?: AuditService,
    @Optional() private readonly pubSub?: PgPubSubService,
  ) {}

  onModuleInit(): void {
    if (!this.pruneTimer) {
      this.pruneTimer = setInterval(() => {
        this.pruneExpiredTypingEntries();
      }, TYPING_PRUNE_INTERVAL_MS);
      this.pruneTimer.unref?.();
    }

    if (!this.pubSub) return;
    this.unsubscribeTypingPubSub = this.pubSub.subscribe<TypingEventPayload>(
      PG_NOTIFY_CHANNELS.TYPING,
      (payload) => {
        if (!payload?.issueId || !payload.userId) return;
        this.applyTypingEntry(payload.issueId, payload.userId, payload.entry);
      },
    );
  }

  onModuleDestroy(): void {
    if (this.pruneTimer) {
      clearInterval(this.pruneTimer);
      this.pruneTimer = null;
    }
    this.unsubscribeTypingPubSub?.();
    this.unsubscribeTypingPubSub = null;
  }

  pruneExpiredTypingEntries(now: number = Date.now()): number {
    let removed = 0;
    for (const [issueId, issueMap] of this.typingStore.entries()) {
      for (const [uid, existingEntry] of issueMap.entries()) {
        if (existingEntry.expiresAt <= now) {
          issueMap.delete(uid);
          removed += 1;
        }
      }
      if (issueMap.size === 0) {
        this.typingStore.delete(issueId);
      }
    }
    while (this.typingStore.size > MAX_TYPING_ISSUES) {
      const oldestIssueId = this.typingStore.keys().next().value;
      if (oldestIssueId === undefined) break;
      const evicted = this.typingStore.get(oldestIssueId);
      removed += evicted?.size ?? 0;
      this.typingStore.delete(oldestIssueId);
    }
    return removed;
  }

  private applyTypingEntry(issueId: string, userId: string, entry: TypingEntry | null): void {
    const now = Date.now();
    const clampedExpiry = entry ? Math.min(entry.expiresAt, now + TYPING_TTL_MS) : 0;
    if (!entry || clampedExpiry <= now) {
      const existing = this.typingStore.get(issueId);
      if (existing) {
        existing.delete(userId);
        if (existing.size === 0) this.typingStore.delete(issueId);
      }
      return;
    }

    let issueMap = this.typingStore.get(issueId);
    if (!issueMap) {
      issueMap = new Map<string, TypingEntry>();
    } else {
      // Refresh LRU insertion order for active issues
      this.typingStore.delete(issueId);
    }
    for (const [uid, existingEntry] of issueMap.entries()) {
      if (existingEntry.expiresAt <= now) issueMap.delete(uid);
    }
    if (issueMap.has(userId)) {
      issueMap.delete(userId);
    }
    issueMap.set(userId, { ...entry, expiresAt: clampedExpiry });
    while (issueMap.size > MAX_TYPING_USERS_PER_ISSUE) {
      const oldestUid = issueMap.keys().next().value;
      if (oldestUid === undefined) break;
      issueMap.delete(oldestUid);
    }
    this.typingStore.set(issueId, issueMap);

    if (this.typingStore.size > MAX_TYPING_ISSUES) {
      this.pruneExpiredTypingEntries(now);
    }
  }

  async findDuplicates(
    user: AuthenticatedUser,
    query: {
      title?: string;
      description?: string;
      category?: string;
      location?: string;
      latitude?: string;
      longitude?: string;
    },
  ) {
    if (!canAccessIssueWorkspace(user)) {
      throw new ForbiddenException('You do not have permission to check duplicate reports.');
    }

    const title = query.title ?? '';
    const description = query.description ?? '';
    const location = query.location ?? '';
    const titleTrimmed = title.trim();
    const descriptionTrimmed = description.trim();
    const locationTrimmed = location.trim();
    const latNum = query.latitude ? Number(query.latitude) : NaN;
    const lonNum = query.longitude ? Number(query.longitude) : NaN;
    const latitude = Number.isFinite(latNum) ? latNum : undefined;
    const longitude = Number.isFinite(lonNum) ? lonNum : undefined;

    if (!titleTrimmed && !locationTrimmed && !descriptionTrimmed) {
      return [];
    }

    const stopWords = new Set([
      'the',
      'and',
      'for',
      'with',
      'from',
      'room',
      'floor',
      'block',
      'building',
      'in',
      'at',
      'a',
      'an',
    ]);

    const tokenize = (v: string) => tokens(v, stopWords);
    const overlapScore = (leftTokens: Set<string>, right: string) => {
      const rightTokens = new Set(tokenize(right));
      if (leftTokens.size === 0 || rightTokens.size === 0) return 0;
      let matches = 0;
      for (const t of rightTokens) {
        if (leftTokens.has(t)) matches += 1;
      }
      return matches / Math.max(leftTokens.size, rightTokens.size);
    };

    const normalizedCategory = query.category ? toCategoryKey(query.category) : '';
    const searchQueryText = [titleTrimmed, descriptionTrimmed, locationTrimmed]
      .filter(Boolean)
      .join(' ')
      .trim();

    let candidates: DuplicateCandidateRow[] | null = null;

    // Prefer PostgreSQL FTS + pg_trgm similarity so matching happens in the DB via GIN indexes.
    if (typeof this.prisma.$queryRaw === 'function') {
      try {
        const latDelta = 260 / 111_320;
        const lngDelta =
          latitude !== undefined
            ? 260 / (111_320 * Math.max(Math.cos((latitude * Math.PI) / 180), 0.01))
            : 0;
        const hasCoords = latitude !== undefined && longitude !== undefined;
        const minLat = hasCoords ? latitude - latDelta : null;
        const maxLat = hasCoords ? latitude + latDelta : null;
        const minLng = hasCoords ? longitude - lngDelta : null;
        const maxLng = hasCoords ? longitude + lngDelta : null;
        const categoryFilter = normalizedCategory || null;

        candidates = await this.prisma.$queryRaw<DuplicateCandidateRow[]>`
          SELECT
            i."id",
            i."title",
            i."description",
            i."status",
            i."location",
            i."latitude",
            i."longitude",
            i."supportVotesCount",
            i."affectedStudentsCount",
            EXISTS (
              SELECT 1 FROM "Upvote" u
              WHERE u."issueId" = i."id" AND u."userId" = ${user.id}
            ) AS "hasUpvoted",
            ts_rank_cd(
              to_tsvector(
                'english',
                coalesce(i."title", '') || ' ' || coalesce(i."description", '') || ' ' || coalesce(i."location", '')
              ),
              plainto_tsquery('english', ${searchQueryText})
            ) AS "ftsRank",
            CASE WHEN ${titleTrimmed} <> '' THEN similarity(lower(i."title"), lower(${titleTrimmed})) ELSE 0 END AS "titleSim",
            CASE WHEN ${locationTrimmed} <> '' THEN similarity(lower(i."location"), lower(${locationTrimmed})) ELSE 0 END AS "locationSim"
          FROM "Issue" i
          WHERE i."status" IN ('REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION')
            AND (${categoryFilter}::text IS NULL OR LOWER(i."category") = LOWER(${categoryFilter}))
            AND (
              (
                ${searchQueryText} <> ''
                AND to_tsvector(
                  'english',
                  coalesce(i."title", '') || ' ' || coalesce(i."description", '') || ' ' || coalesce(i."location", '')
                ) @@ plainto_tsquery('english', ${searchQueryText})
              )
              OR (${titleTrimmed} <> '' AND similarity(lower(i."title"), lower(${titleTrimmed})) >= 0.22)
              OR (${locationTrimmed} <> '' AND similarity(lower(i."location"), lower(${locationTrimmed})) >= 0.25)
              OR (
                ${hasCoords}
                AND i."latitude" BETWEEN ${minLat} AND ${maxLat}
                AND i."longitude" BETWEEN ${minLng} AND ${maxLng}
              )
            )
          ORDER BY
            (
              LEAST(ts_rank_cd(
                to_tsvector(
                  'english',
                  coalesce(i."title", '') || ' ' || coalesce(i."description", '') || ' ' || coalesce(i."location", '')
                ),
                plainto_tsquery('english', ${searchQueryText})
              ), 1) * 0.4
              + CASE WHEN ${titleTrimmed} <> '' THEN similarity(lower(i."title"), lower(${titleTrimmed})) ELSE 0 END * 0.35
              + CASE WHEN ${locationTrimmed} <> '' THEN similarity(lower(i."location"), lower(${locationTrimmed})) ELSE 0 END * 0.25
            ) DESC,
            i."createdAt" DESC
          LIMIT 25
        `;
      } catch {
        // Fall back to Prisma query if pg_trgm/FTS is unavailable (e.g., older Postgres or test double).
        candidates = null;
      }
    }

    if (candidates === null) {
      const where: Prisma.IssueWhereInput = { status: { in: ACTIVE_STATUSES } };
      if (normalizedCategory) {
        where.category = { equals: normalizedCategory, mode: 'insensitive' };
      }

      const selectFields = {
        id: true,
        title: true,
        description: true,
        status: true,
        location: true,
        latitude: true,
        longitude: true,
        supportVotesCount: true,
        affectedStudentsCount: true,
        upvotes: { where: { userId: user.id }, select: { id: true } },
      } as const;

      const locationTermSet = new Set<string>();
      if (locationTrimmed) {
        const { buildingKey, room } = parseLocationHierarchy(locationTrimmed);
        if (buildingKey && buildingKey !== 'unspecified building') {
          for (const variant of getZoneVariants(buildingKey)) {
            locationTermSet.add(variant.toLowerCase());
          }
        }
        if (room) locationTermSet.add(room.trim().toLowerCase());
        for (const t of tokenize(location)) locationTermSet.add(t);
      }

      const locationTerms = Array.from(locationTermSet).slice(0, 8);
      const titleTerms = Array.from(new Set(tokenize(title))).slice(0, 5);
      const descriptionTerms = Array.from(new Set(tokenize(description))).slice(0, 5);
      const duplicateBbox = buildBoundingBox(latitude, longitude, 260);
      const targetedClauses: Prisma.IssueWhereInput[] = [
        ...locationTerms.map((term) => ({
          location: { contains: term, mode: 'insensitive' as const },
        })),
        ...titleTerms.map((term) => ({
          title: { contains: term, mode: 'insensitive' as const },
        })),
        ...descriptionTerms.map((term) => ({
          description: { contains: term, mode: 'insensitive' as const },
        })),
        ...(duplicateBbox ? [duplicateBbox] : []),
      ];

      const [recentCandidates, targetedCandidates] = await Promise.all([
        this.prisma.issue.findMany({
          where,
          select: selectFields,
          orderBy: { createdAt: 'desc' },
          take: 150,
        }),
        targetedClauses.length > 0
          ? this.prisma.issue.findMany({
              where: { ...where, OR: targetedClauses },
              select: selectFields,
              orderBy: { createdAt: 'desc' },
              take: 150,
            })
          : Promise.resolve([]),
      ]);

      const candidateMap = new Map<string, DuplicateCandidateRow>();
      for (const row of [...targetedCandidates, ...recentCandidates]) {
        if (!candidateMap.has(row.id)) {
          candidateMap.set(row.id, {
            id: row.id,
            title: row.title,
            description: row.description,
            status: row.status,
            location: row.location,
            latitude: row.latitude,
            longitude: row.longitude,
            supportVotesCount: row.supportVotesCount ?? 0,
            affectedStudentsCount: row.affectedStudentsCount ?? 0,
            hasUpvoted: Boolean(row.upvotes && row.upvotes.length > 0),
          });
        }
      }
      candidates = Array.from(candidateMap.values());
    }

    const titleTokens = new Set(tokenize(title));
    const locationTokens = new Set(tokenize(location));
    const descriptionTokens = new Set(tokenize(description));

    return candidates
      .map((issue) => {
        const titleScore = Math.max(
          overlapScore(titleTokens, issue.title),
          typeof issue.titleSim === 'number' ? issue.titleSim : 0,
        );
        const locationScore = Math.max(
          overlapScore(locationTokens, issue.location),
          typeof issue.locationSim === 'number' ? issue.locationSim : 0,
        );
        const descriptionScore = Math.max(
          overlapScore(descriptionTokens, issue.description),
          typeof issue.ftsRank === 'number' ? Math.min(issue.ftsRank, 1) * 0.7 : 0,
        );
        const distance = distanceMeters(latitude, longitude, issue.latitude, issue.longitude);
        const coordinateScore =
          distance === null
            ? 0
            : distance <= 40
              ? 1
              : distance <= 100
                ? 0.75
                : distance <= 250
                  ? 0.45
                  : 0;
        const score =
          titleScore * 0.45 +
          locationScore * 0.3 +
          descriptionScore * 0.15 +
          coordinateScore * 0.1;

        return {
          issue,
          score,
          distanceMeters: distance === null ? null : Math.round(distance),
          reasons: [
            titleScore >= 0.35 ? 'similar title' : null,
            locationScore >= 0.35 ? 'similar location' : null,
            descriptionScore >= 0.35 ? 'similar description' : null,
            coordinateScore >= 0.45 ? 'nearby map pin' : null,
          ].filter((r): r is string => Boolean(r)),
        };
      })
      .filter((item) => item.score >= 0.28 || item.reasons.length >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((item) => ({
        id: item.issue.id,
        title: item.issue.title,
        description: item.issue.description,
        status: item.issue.status,
        location: item.issue.location,
        latitude: item.issue.latitude,
        longitude: item.issue.longitude,
        supportVotesCount: item.issue.supportVotesCount ?? 0,
        affectedStudentsCount: item.issue.affectedStudentsCount ?? 0,
        hasUpvoted: item.issue.hasUpvoted,
        duplicateScore: Math.round(item.score * 100),
        duplicateReasons: item.reasons,
        distanceMeters: item.distanceMeters,
      }));
  }

  async getLocationHistory(
    user: AuthenticatedUser,
    query: {
      location?: string;
      building?: string;
      room?: string;
      assetId?: string;
      category?: string;
      excludeIssueId?: string;
      lat?: string;
      latitude?: string;
      lng?: string;
      longitude?: string;
    },
  ) {
    if (!canAccessIssueWorkspace(user)) {
      throw new ForbiddenException('You do not have permission to view location issue history.');
    }

    const location = query.location ?? '';
    const building = query.building ?? '';
    const room = query.room ?? '';
    const assetId = query.assetId ?? '';
    const category = query.category ?? '';
    const excludeIssueId = query.excludeIssueId ?? '';
    const latRaw = query.lat ?? query.latitude;
    const lngRaw = query.lng ?? query.longitude;
    const latitude = latRaw && Number.isFinite(Number(latRaw)) ? Number(latRaw) : undefined;
    const longitude = lngRaw && Number.isFinite(Number(lngRaw)) ? Number(lngRaw) : undefined;

    const queryAnchor = [location, building, room].filter(Boolean).join(' ').trim();
    if (!queryAnchor && !assetId && latitude === undefined) {
      return { openIssues: [], recentResolved: [], totalResolvedAtLocation: 0 };
    }

    const stopWords = new Set(['the', 'and', 'for', 'in', 'at', 'of', 'near', 'by']);
    const targetTokens = tokens(queryAnchor, stopWords);
    const normalizedAsset = assetId.trim().toLowerCase();

    const searchTermsSet = new Set<string>();
    if (normalizedAsset) searchTermsSet.add(normalizedAsset);
    if (room.trim()) searchTermsSet.add(room.trim().toLowerCase());
    if (building.trim()) {
      for (const variant of getZoneVariants(building)) {
        searchTermsSet.add(variant.toLowerCase());
      }
    }
    for (const token of targetTokens.slice(0, 6)) {
      searchTermsSet.add(token);
    }
    const searchTerms = Array.from(searchTermsSet).slice(0, 10);

    const baseWhere: Prisma.IssueWhereInput = {
      status: { not: 'REJECTED' as const },
      ...(category ? { category } : {}),
    };
    const roleScopeWhere = buildIssuesWhereClause(user, {});
    const scopedWhere: Prisma.IssueWhereInput =
      Object.keys(roleScopeWhere).length > 0 ? { AND: [baseWhere, roleScopeWhere] } : baseWhere;

    const selectFields = {
      id: true,
      title: true,
      category: true,
      status: true,
      priority: true,
      location: true,
      latitude: true,
      longitude: true,
      authorId: true,
      assignedDepartmentId: true,
      assignedStaffId: true,
      helpers: { select: { userId: true } },
      supportVotesCount: true,
      affectedStudentsCount: true,
      afterImageUrl: true,
      createdAt: true,
      updatedAt: true,
      assignedDepartment: { select: { name: true } },
      upvotes: { where: { userId: user.id }, select: { id: true } },
    } as const;

    const locationBbox = buildBoundingBox(latitude, longitude, 60);
    const targetedLocationClauses: Prisma.IssueWhereInput[] = [
      ...searchTerms.map((term) => ({
        location: { contains: term, mode: 'insensitive' as const },
      })),
      ...(locationBbox ? [locationBbox] : []),
    ];

    const [recentCandidates, targetedCandidates] = await Promise.all([
      this.prisma.issue.findMany({
        where: scopedWhere,
        select: selectFields,
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      targetedLocationClauses.length > 0
        ? this.prisma.issue.findMany({
            where: {
              AND: [
                scopedWhere,
                {
                  OR: targetedLocationClauses,
                },
              ],
            },
            select: selectFields,
            orderBy: { createdAt: 'desc' },
            take: 200,
          })
        : Promise.resolve([]),
    ]);

    const candidateMap = new Map<string, (typeof recentCandidates)[number]>();
    for (const row of [...targetedCandidates, ...recentCandidates]) {
      if (!candidateMap.has(row.id)) candidateMap.set(row.id, row);
    }

    const locationOverlap = (a: string[], b: string[]) => {
      if (a.length === 0 || b.length === 0) return 0;
      const setA = new Set(a);
      const setB = new Set(b);
      let matches = 0;
      for (const token of setA) {
        if (setB.has(token)) matches += 1;
      }
      return matches / Math.min(setA.size, setB.size);
    };

    const matched = Array.from(candidateMap.values()).filter((issue) => {
      if (excludeIssueId && issue.id === excludeIssueId) return false;
      if (normalizedAsset && issue.location.toLowerCase().includes(normalizedAsset)) return true;
      if (locationOverlap(targetTokens, tokens(issue.location, stopWords)) >= 0.65) return true;
      const dist = distanceMeters(latitude, longitude, issue.latitude, issue.longitude);
      return dist !== null && dist <= 45;
    });

    const openIssues = matched
      .filter((i) => i.status !== 'RESOLVED')
      .map(
        ({
          upvotes,
          authorId: _authorId,
          assignedDepartmentId: _deptId,
          assignedStaffId: _staffId,
          helpers: _helpers,
          ...rest
        }) => {
          void _authorId;
          void _deptId;
          void _staffId;
          void _helpers;
          return {
            ...rest,
            hasUpvoted: upvotes.length > 0,
          };
        },
      );

    const resolvedAll = matched.filter((i) => i.status === 'RESOLVED');
    const recentResolvedRaw = resolvedAll.slice(0, 4);
    const internalEligibleIds = recentResolvedRaw
      .filter((item) => canViewInternalIssueData(user, item))
      .map((item) => item.id);

    const diagnosticByIssueId = new Map<string, DiagnosticSummary>();
    if (internalEligibleIds.length > 0) {
      const diagComments = await this.prisma.comment
        .findMany({
          where: {
            issueId: { in: internalEligibleIds },
            content: { startsWith: DIAGNOSTIC_COMMENT_HEADER },
          },
          orderBy: { createdAt: 'desc' },
          select: { issueId: true, content: true },
        })
        .catch(() => []);

      for (const c of diagComments) {
        if (diagnosticByIssueId.has(c.issueId)) continue;
        const parsedDiag = parseDiagnosticWorkLog(c.content);
        if (parsedDiag) diagnosticByIssueId.set(c.issueId, parsedDiag);
      }
    }

    const recentResolved = recentResolvedRaw.map(
      ({
        upvotes: _up,
        authorId: _authorId,
        assignedDepartmentId: _deptId,
        assignedStaffId: _staffId,
        helpers: _helpers,
        ...rest
      }) => {
        void _up;
        void _authorId;
        void _deptId;
        void _staffId;
        void _helpers;
        return {
          ...rest,
          ...(diagnosticByIssueId.has(rest.id)
            ? { diagnosticSummary: diagnosticByIssueId.get(rest.id) }
            : {}),
        };
      },
    );

    return {
      openIssues,
      recentResolved,
      totalResolvedAtLocation: resolvedAll.length,
    };
  }

  async uploadCommentImage(
    file: UploadedFileLike | undefined,
    user: AuthenticatedUser,
    req?: Request,
  ) {
    if (!hasPermission(user.role, 'comments:create')) {
      throw new ForbiddenException('You do not have permission to upload comment attachments.');
    }

    try {
      const buffer = validateMulterImageFile(file, { fieldName: 'Comment image' });
      const folder = this.cloudinary.buildCommentImageFolder(user.id);
      const result = await this.cloudinary.uploadImageBuffer(buffer, folder);

      await this.auditService?.createAuditLog({
        req,
        actor: user,
        action: 'issue.comment_media.upload',
        targetType: 'CommentMedia',
        targetId: result.publicId,
        metadata: { url: result.url },
      });

      return [{ url: result.url, publicId: result.publicId }];
    } catch (error) {
      if (error instanceof UploadValidationError || error instanceof ForbiddenException) {
        throw error;
      }
      const resolved = this.cloudinary.resolveImageUploadError(error, 'Failed to upload image');
      throw new HttpException(resolved.message, resolved.status);
    }
  }

  async deleteCommentImage(
    imageUrlRaw: unknown,
    user: AuthenticatedUser,
    req?: Request,
  ) {
    if (!hasPermission(user.role, 'comments:create')) {
      throw new ForbiddenException('You do not have permission to delete comment attachments.');
    }

    const imageUrl = typeof imageUrlRaw === 'string' ? imageUrlRaw.trim() : '';
    const publicId = this.cloudinary.extractCommentImagePublicId(imageUrl);
    if (!publicId) {
      throw new BadRequestException('Valid comment attachment URL is required');
    }

    if (!this.cloudinary.isCommentImageOwnedByUser(publicId, user.id)) {
      throw new ForbiddenException('You can only delete your own pending comment attachments.');
    }

    const candidates = await this.prisma.comment
      .findMany({
        where: {
          OR: [{ imageUrl }, { imageUrl: { contains: publicId } }],
        },
        select: { id: true, imageUrl: true },
        take: 10,
      })
      .catch(() => []);

    const isLinked = candidates.some(
      (comment) =>
        comment.imageUrl === imageUrl ||
        this.cloudinary.extractCommentImagePublicId(comment.imageUrl) === publicId,
    );
    if (isLinked) {
      throw new ConflictException('Attachment is already linked to a posted comment');
    }

    await this.cloudinary.deleteImage(publicId);
    await this.auditService?.createAuditLog({
      req,
      actor: user,
      action: 'issue.comment_media.delete',
      targetType: 'CommentMedia',
      targetId: publicId,
    });

    return { success: true, publicId };
  }

  async getTypingStatus(issueId: string, user: AuthenticatedUser) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      select: {
        id: true,
        status: true,
        priority: true,
        authorId: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        helpers: { select: { userId: true } },
      },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const includeInternal = canViewInternalIssueData(user, issue);
    const now = Date.now();
    const issueMap = this.typingStore.get(issueId);
    if (!issueMap) return { typingUsers: [] };

    for (const [uid, entry] of issueMap.entries()) {
      if (entry.expiresAt <= now) issueMap.delete(uid);
    }
    if (issueMap.size === 0) {
      this.typingStore.delete(issueId);
      return { typingUsers: [] };
    }

    const typingUsers: Array<{ userId: string; userName: string }> = [];
    for (const entry of issueMap.values()) {
      if (entry.userId === user.id) continue;
      if (entry.isInternal && !includeInternal) continue;
      typingUsers.push({ userId: entry.userId, userName: entry.userName });
    }
    return { typingUsers };
  }

  async setTypingStatus(
    issueId: string,
    user: AuthenticatedUser,
    body: { isTyping?: unknown; isInternal?: unknown },
  ) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      select: {
        id: true,
        status: true,
        priority: true,
        authorId: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        helpers: { select: { userId: true } },
      },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const isTyping = typeof body?.isTyping === 'boolean' ? body.isTyping : true;
    const isInternal = body?.isInternal === true && canViewInternalIssueData(user, issue);

    if (!isTyping) {
      this.applyTypingEntry(issueId, user.id, null);
      this.pubSub?.publish<TypingEventPayload>(PG_NOTIFY_CHANNELS.TYPING, {
        issueId,
        userId: user.id,
        entry: null,
      });
      return { ok: true };
    }

    const entry: TypingEntry = {
      userId: user.id,
      userName: user.name,
      isInternal,
      expiresAt: Date.now() + TYPING_TTL_MS,
    };
    this.applyTypingEntry(issueId, user.id, entry);
    this.pubSub?.publish<TypingEventPayload>(PG_NOTIFY_CHANNELS.TYPING, {
      issueId,
      userId: user.id,
      entry,
    });

    return { ok: true };
  }

  async listDynamicCategories(): Promise<{
    categories: IssueCategoryOption[];
    reportable: IssueCategoryOption[];
  }> {
    const [operationalDepts, storedRules, issueCategoryGroups] = await Promise.all([
      this.prisma.department.findMany({
        where: { isOperational: true },
        select: { id: true, name: true, isOperational: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.categoryRoutingRule.findMany({
        include: {
          department: { select: { id: true, name: true, isOperational: true } },
        },
      }),
      this.prisma.issue.groupBy({
        by: ['category'],
        _count: { _all: true },
      }),
    ]);

    const deptById = new Map(operationalDepts.map((d) => [d.id, d]));
    const ruleByCategory = new Map(storedRules.map((r) => [toCategoryKey(r.category), r]));
    const map = new Map<string, IssueCategoryOption>();

    for (const core of CORE_CATEGORIES) {
      const rule = ruleByCategory.get(core.value);
      let matchedDept: { id: string; name: string } | undefined;

      if (rule?.department?.isOperational) {
        matchedDept = { id: rule.department.id, name: rule.department.name };
      } else if (!rule) {
        matchedDept = operationalDepts.find((d) =>
          core.aliases.some((alias) => alias.toLowerCase() === d.name.toLowerCase()),
        );
      }

      const linkedIsAliasOrCustom =
        matchedDept &&
        (core.aliases.some((a) => a.toLowerCase() === matchedDept.name.toLowerCase()) ||
          Boolean(rule?.department?.isOperational));

      const label = linkedIsAliasOrCustom && matchedDept ? matchedDept.name : core.defaultLabel;

      map.set(core.value, {
        value: core.value,
        label,
        emoji: core.emoji,
        prefix: core.prefix,
        departmentId: matchedDept?.id ?? null,
        departmentName: matchedDept?.name ?? null,
        isOperational: Boolean(matchedDept),
        isCore: true,
        isReportable: true,
      });
    }

    for (const dept of operationalDepts) {
      const mappedCore = findCoreCategoryForDepartmentName(dept.name);
      const key = mappedCore ?? toCategoryKey(dept.name);
      if (!key) continue;

      if (map.has(key)) {
        const existing = map.get(key)!;
        if (!existing.departmentId) {
          map.set(key, {
            ...existing,
            label: dept.name,
            departmentId: dept.id,
            departmentName: dept.name,
            isOperational: true,
          });
        }
        continue;
      }

      const rule = ruleByCategory.get(key);
      const effectiveDept =
        rule?.department?.isOperational ? deptById.get(rule.department.id) ?? dept : dept;

      map.set(key, {
        value: key,
        label: dept.name,
        emoji: getCategoryEmoji(key),
        prefix: getCategoryTicketPrefix(key),
        departmentId: effectiveDept.id,
        departmentName: effectiveDept.name,
        isOperational: true,
        isCore: false,
        isReportable: true,
      });
    }

    for (const rule of storedRules) {
      const key = toCategoryKey(rule.category);
      if (!key || map.has(key)) continue;
      const activeDept = rule.department?.isOperational ? rule.department : null;
      map.set(key, {
        value: key,
        label: activeDept?.name ?? humanizeCategoryKey(key),
        emoji: getCategoryEmoji(key),
        prefix: getCategoryTicketPrefix(key),
        departmentId: activeDept?.id ?? null,
        departmentName: activeDept?.name ?? null,
        isOperational: Boolean(activeDept),
        isCore: false,
        isReportable: Boolean(activeDept || !rule.autoAssign),
      });
    }

    for (const row of issueCategoryGroups) {
      const key = toCategoryKey(row.category);
      if (!key || map.has(key)) continue;
      map.set(key, {
        value: key,
        label: humanizeCategoryKey(key),
        emoji: getCategoryEmoji(key),
        prefix: getCategoryTicketPrefix(key),
        departmentId: null,
        departmentName: null,
        isOperational: false,
        isCore: false,
        isReportable: false,
      });
    }

    const all = Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
    const reportable = all.filter((c) => c.isReportable);

    return { categories: all, reportable };
  }
}
