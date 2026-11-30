import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { distanceMeters } from '@/app/api/issues/duplicates/distance';
import { getZoneVariants } from '@/features/issues/utils/building-watch';
import {
  DIAGNOSTIC_COMMENT_HEADER,
  parseDiagnosticWorkLog,
  type DiagnosticSummary,
} from '@/features/issues/utils/canned-updates';

const NON_ALPHANUMERIC_REGEX = /[^a-z0-9\s]/g;
const WHITESPACE_REGEX = /\s+/g;

function normalizeLocation(value: string) {
  return value
    .toLowerCase()
    .replace(NON_ALPHANUMERIC_REGEX, ' ')
    .replace(WHITESPACE_REGEX, ' ')
    .trim();
}

function locationTokens(value: string): string[] {
  const stopWords = new Set(['the', 'and', 'for', 'in', 'at', 'of', 'near', 'by']);
  return normalizeLocation(value)
    .split(' ')
    .filter((token) => token.length >= 2 && !stopWords.has(token));
}

function locationOverlap(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let matches = 0;
  for (const token of setA) {
    if (setB.has(token)) matches += 1;
  }
  return matches / Math.min(setA.size, setB.size);
}

function parseCoordinate(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const location = searchParams.get('location') ?? '';
  const building = searchParams.get('building') ?? '';
  const room = searchParams.get('room') ?? '';
  const assetId = searchParams.get('assetId') ?? '';
  const category = searchParams.get('category') ?? '';
  const excludeIssueId = searchParams.get('excludeIssueId') ?? '';
  const latitude = parseCoordinate(searchParams.get('lat') ?? searchParams.get('latitude'));
  const longitude = parseCoordinate(searchParams.get('lng') ?? searchParams.get('longitude'));

  const queryAnchor = [location, building, room].filter(Boolean).join(' ').trim();
  if (!queryAnchor && !assetId && latitude === undefined) {
    return NextResponse.json({ openIssues: [], recentResolved: [], totalResolvedAtLocation: 0 });
  }

  const targetTokens = locationTokens(queryAnchor);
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

  const baseWhere = {
    status: { not: 'REJECTED' as const },
    ...(category ? { category: category as never } : {}),
  };

  const selectFields = {
    id: true,
    title: true,
    category: true,
    status: true,
    priority: true,
    location: true,
    latitude: true,
    longitude: true,
    supportVotesCount: true,
    affectedStudentsCount: true,
    afterImageUrl: true,
    createdAt: true,
    updatedAt: true,
    assignedDepartment: { select: { name: true } },
    upvotes: {
      where: { userId: user.id },
      select: { id: true },
    },
  } as const;

  try {
    const [recentCandidates, targetedCandidates] = await Promise.all([
      prisma.issue.findMany({
        where: baseWhere,
        select: selectFields,
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      searchTerms.length > 0
        ? prisma.issue.findMany({
            where: {
              ...baseWhere,
              OR: searchTerms.map((term) => ({
                location: { contains: term, mode: 'insensitive' as const },
              })),
            },
            select: selectFields,
            orderBy: { createdAt: 'desc' },
            take: 200,
          })
        : Promise.resolve([]),
    ]);

    const candidateMap = new Map<string, (typeof recentCandidates)[number]>();
    for (const row of [...targetedCandidates, ...recentCandidates]) {
      if (!candidateMap.has(row.id)) {
        candidateMap.set(row.id, row);
      }
    }
    const candidates = Array.from(candidateMap.values());

    const matched = candidates.filter((issue) => {
      if (excludeIssueId && issue.id === excludeIssueId) {
        return false;
      }

      const normalizedIssueLoc = issue.location.toLowerCase();
      if (normalizedAsset && normalizedIssueLoc.includes(normalizedAsset)) {
        return true;
      }

      const issueTokens = locationTokens(issue.location);
      const overlap = locationOverlap(targetTokens, issueTokens);
      if (overlap >= 0.65) {
        return true;
      }

      const dist = distanceMeters(latitude, longitude, issue.latitude, issue.longitude);
      if (dist !== null && dist <= 45) {
        return true;
      }

      return false;
    });

    const openIssues = matched
      .filter((i) => i.status !== 'RESOLVED')
      .map(({ upvotes, ...rest }) => ({
        ...rest,
        hasUpvoted: upvotes.length > 0,
      }));

    const resolvedAll = matched.filter((i) => i.status === 'RESOLVED');
    const recentResolvedBase = resolvedAll.slice(0, 4).map(({ upvotes: _up, ...rest }) => {
      void _up;
      return rest;
    });

    // Attach completion diagnostic summaries for staff & admins (institutional repair memory)
    const diagnosticByIssueId = new Map<string, DiagnosticSummary>();
    if (
      (user.role === 'STAFF' || user.role === 'ADMIN') &&
      recentResolvedBase.length > 0
    ) {
      const commentClient = (
        prisma as unknown as {
          comment?: {
            findMany: (args: unknown) => Promise<Array<{ issueId: string; content: string }>>;
          };
        }
      ).comment;
      if (commentClient?.findMany) {
        const diagComments = await commentClient
          .findMany({
            where: {
              issueId: { in: recentResolvedBase.map((r) => r.id) },
              content: { startsWith: DIAGNOSTIC_COMMENT_HEADER },
            },
            orderBy: { createdAt: 'desc' },
            select: { issueId: true, content: true },
          })
          .catch(() => []);

        for (const c of diagComments) {
          if (diagnosticByIssueId.has(c.issueId)) continue;
          const parsedDiag = parseDiagnosticWorkLog(c.content);
          if (parsedDiag) {
            diagnosticByIssueId.set(c.issueId, parsedDiag);
          }
        }
      }
    }

    const recentResolved = recentResolvedBase.map((item) => ({
      ...item,
      ...(diagnosticByIssueId.has(item.id)
        ? { diagnosticSummary: diagnosticByIssueId.get(item.id) }
        : {}),
    }));

    return NextResponse.json({
      openIssues,
      recentResolved,
      totalResolvedAtLocation: resolvedAll.length,
    });
  } catch (error) {
    console.error('Failed to query location history:', error);
    return NextResponse.json(
      { message: 'Failed to inspect location history' },
      { status: 500 }
    );
  }
}
