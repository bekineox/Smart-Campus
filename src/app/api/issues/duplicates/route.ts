import { distanceMeters } from "./distance";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { toCategoryKey } from '@/features/issues/utils/categories';
import { getZoneVariants } from '@/features/issues/utils/building-watch';
import { parseLocationHierarchy } from '@/features/issues/utils/field-route';
import type { IssueStatus, Prisma } from '@prisma/client';

const ACTIVE_STATUSES: IssueStatus[] = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'];

type CandidateIssue = {
  id: string;
  title: string;
  description: string;
  status: IssueStatus;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  supportVotesCount: number;
  affectedStudentsCount: number;
  upvotes?: Array<{ id: string }>;
};

type ScoredDuplicate = {
  issue: CandidateIssue;
  score: number;
  distanceMeters: number | null;
  reasons: string[];
};

const NON_ALPHANUMERIC_REGEX = /[^a-z0-9\s]/g;
const WHITESPACE_REGEX = /\s+/g;

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(NON_ALPHANUMERIC_REGEX, ' ')
    .replace(WHITESPACE_REGEX, ' ')
    .trim();
}

function tokens(value: string) {
  const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'room', 'floor', 'block', 'building', 'in', 'at', 'a', 'an']);
  return normalizeText(value)
    .split(' ')
    .filter((token) => token.length >= 2 && !stopWords.has(token));
}

function overlapScore(leftTokens: Set<string>, right: string) {
  const rightTokens = new Set(tokens(right));
  if (leftTokens.size === 0 || rightTokens.size === 0) return 0;

  let matches = 0;
  if (leftTokens.size > rightTokens.size) {
    for (const token of rightTokens) {
      if (leftTokens.has(token)) matches += 1;
    }
  } else {
    for (const token of leftTokens) {
      if (rightTokens.has(token)) matches += 1;
    }
  }
  return matches / Math.max(leftTokens.size, rightTokens.size);
}


function buildDuplicateSearchTerms(title: string, location: string): {
  locationTerms: string[];
  titleTerms: string[];
} {
  const locationTermSet = new Set<string>();
  const trimmedLocation = location.trim();
  if (trimmedLocation) {
    const { buildingKey, room } = parseLocationHierarchy(trimmedLocation);
    if (buildingKey && buildingKey !== 'unspecified building') {
      for (const variant of getZoneVariants(buildingKey)) {
        locationTermSet.add(variant.toLowerCase());
      }
    }
    if (room) {
      locationTermSet.add(room.trim().toLowerCase());
    }
    for (const token of tokens(trimmedLocation)) {
      locationTermSet.add(token);
    }
  }

  const titleTerms = Array.from(new Set(tokens(title))).slice(0, 5);
  return {
    locationTerms: Array.from(locationTermSet).slice(0, 8),
    titleTerms,
  };
}

function parseCoordinate(value: string | null) {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Only students can check duplicate reports.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const title = searchParams.get('title') ?? '';
  const description = searchParams.get('description') ?? '';
  const category = searchParams.get('category') ?? undefined;
  const location = searchParams.get('location') ?? '';
  const latitude = parseCoordinate(searchParams.get('latitude'));
  const longitude = parseCoordinate(searchParams.get('longitude'));

  if (!title.trim() && !location.trim() && !description.trim()) {
    return NextResponse.json([]);
  }

  const where: Prisma.IssueWhereInput = {
    status: { in: ACTIVE_STATUSES },
  };
  const normalizedCategory = category ? toCategoryKey(category) : '';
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
    upvotes: {
      where: { userId: user.id },
      select: { id: true },
    },
  } as const;

  const { locationTerms, titleTerms } = buildDuplicateSearchTerms(title, location);
  const targetedClauses: Prisma.IssueWhereInput[] = [
    ...locationTerms.map((term) => ({
      location: { contains: term, mode: 'insensitive' as const },
    })),
    ...titleTerms.map((term) => ({
      title: { contains: term, mode: 'insensitive' as const },
    })),
  ];

  const recentPromise = prisma.issue.findMany({
    where,
    select: selectFields,
    orderBy: { createdAt: 'desc' },
    take: 150,
  });

  const targetedPromise =
    targetedClauses.length > 0
      ? prisma.issue.findMany({
          where: {
            ...where,
            OR: targetedClauses,
          },
          select: selectFields,
          orderBy: { createdAt: 'desc' },
          take: 150,
        })
      : Promise.resolve([]);

  const [recentCandidates, targetedCandidates] = await Promise.all([
    recentPromise,
    targetedPromise,
  ]);

  const candidateMap = new Map<string, CandidateIssue>();
  for (const row of [...(targetedCandidates as CandidateIssue[]), ...(recentCandidates as CandidateIssue[])]) {
    if (!candidateMap.has(row.id)) {
      candidateMap.set(row.id, row);
    }
  }
  const candidates = Array.from(candidateMap.values());

  const titleTokens = new Set(tokens(title));
  const locationTokens = new Set(tokens(location));
  const descriptionTokens = new Set(tokens(description));

  const scored = candidates
    .map<ScoredDuplicate>((issue) => {
      const titleScore = overlapScore(titleTokens, issue.title);
      const locationScore = overlapScore(locationTokens, issue.location);
      const descriptionScore = overlapScore(descriptionTokens, issue.description);
      const distance = distanceMeters(latitude, longitude, issue.latitude, issue.longitude);
      const coordinateScore = distance === null ? 0 : distance <= 40 ? 1 : distance <= 100 ? 0.75 : distance <= 250 ? 0.45 : 0;
      const score = titleScore * 0.45 + locationScore * 0.3 + descriptionScore * 0.15 + coordinateScore * 0.1;

      return {
        issue,
        score,
        distanceMeters: distance === null ? null : Math.round(distance),
        reasons: [
          titleScore >= 0.35 ? 'similar title' : null,
          locationScore >= 0.35 ? 'similar location' : null,
          descriptionScore >= 0.35 ? 'similar description' : null,
          coordinateScore >= 0.45 ? 'nearby map pin' : null,
        ].filter((reason): reason is string => Boolean(reason)),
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
      hasUpvoted: Boolean(item.issue.upvotes && item.issue.upvotes.length > 0),
      duplicateScore: Math.round(item.score * 100),
      duplicateReasons: item.reasons,
      distanceMeters: item.distanceMeters,
    }));

  return NextResponse.json(scored);
}
