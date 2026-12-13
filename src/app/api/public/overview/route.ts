import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { listDynamicCategories } from '@/features/issues/utils/category-service';
import { parseLocationHierarchy } from '@/features/issues/utils/field-route';

export const dynamic = 'force-dynamic';

const OVERVIEW_CACHE_TTL_MS = 15_000;

interface OverviewPayload {
  hasLiveData: boolean;
  stats: {
    openCount: number;
    resolvedCount: number;
    teamsCount: number;
    avgResponseLabel: string;
  };
  categories: Array<{ value: string; label: string }>;
  issues: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    categoryLabel: string;
    status: string;
    priority: string;
    location: string;
    supportVotesCount: number;
    affectedStudentsCount: number;
    createdAt: string;
    updatedAt: string;
  }>;
  advisories: Array<{
    id: string;
    title: string;
    message: string;
    severity: string;
    audience: string;
    pinBanner: boolean;
    departmentName: string | null;
    createdAt: string;
    expiresAt: string | null;
  }>;
}

let cachedOverview: { data: OverviewPayload; expiresAt: number } | null = null;
let inFlightOverview: Promise<OverviewPayload> | null = null;

function formatDurationCompact(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '18m';
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h`;
  const days = Math.round(hours / 24);
  return `${days}d`;
}

async function fetchOverviewPayload(): Promise<OverviewPayload> {
  const now = new Date();

  // Batch queries in small groups (<= 3 concurrent) so Prisma's pool is never saturated
  const [openCount, resolvedCount] = await Promise.all([
    prisma.issue.count({
      where: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
    }),
    prisma.issue.count({ where: { status: 'RESOLVED' } }),
  ]);

  const [recentIssues, resolvedSample] = await Promise.all([
    prisma.issue.findMany({
      where: { status: { not: 'REJECTED' } },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        status: true,
        priority: true,
        location: true,
        supportVotesCount: true,
        affectedStudentsCount: true,
        createdAt: true,
        updatedAt: true,
        assignedDepartment: { select: { name: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 12,
    }),
    prisma.issue.findMany({
      where: { status: 'RESOLVED' },
      select: { createdAt: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 40,
    }),
  ]);

  const categoryCatalog = await listDynamicCategories();

  const activeAdvisories = prisma.campusAdvisory?.findMany
    ? await prisma.campusAdvisory.findMany({
        where: {
          isActive: true,
          audience: { in: ['ALL', 'STUDENTS'] },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: {
          id: true,
          title: true,
          message: true,
          severity: true,
          audience: true,
          pinBanner: true,
          createdAt: true,
          expiresAt: true,
          department: { select: { name: true } },
        },
        orderBy: [{ pinBanner: 'desc' }, { severity: 'desc' }, { createdAt: 'desc' }],
        take: 6,
      })
    : [];

  const durationsMs = resolvedSample
    .map((item) => item.updatedAt.getTime() - item.createdAt.getTime())
    .filter((ms) => ms > 0)
    .sort((a, b) => a - b);

  const medianMs =
    durationsMs.length > 0
      ? durationsMs[Math.floor(durationsMs.length / 2)]
      : 18 * 60 * 1000;

  const categoryLabelMap = new Map(
    categoryCatalog.categories.map((cat) => [cat.value, cat.label])
  );

  const publicIssues = recentIssues.map((issue) => ({
    id: issue.id,
    title: issue.title,
    description: issue.description,
    category: issue.category,
    categoryLabel:
      issue.assignedDepartment?.name ||
      categoryLabelMap.get(issue.category) ||
      issue.category,
    status: issue.status,
    priority: issue.priority,
    location: parseLocationHierarchy(issue.location).building || issue.location,
    supportVotesCount: issue.supportVotesCount,
    affectedStudentsCount: issue.affectedStudentsCount,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
  }));

  const publicAdvisories = activeAdvisories.map((advisory) => ({
    id: advisory.id,
    title: advisory.title,
    message: advisory.message,
    severity: advisory.severity,
    audience: advisory.audience,
    pinBanner: advisory.pinBanner,
    departmentName: advisory.department?.name ?? null,
    createdAt: advisory.createdAt.toISOString(),
    expiresAt: advisory.expiresAt ? advisory.expiresAt.toISOString() : null,
  }));

  return {
    hasLiveData: openCount + resolvedCount > 0 || publicAdvisories.length > 0,
    stats: {
      openCount,
      resolvedCount,
      teamsCount: categoryCatalog.reportable.length,
      avgResponseLabel: formatDurationCompact(medianMs),
    },
    categories: categoryCatalog.reportable.map((cat) => ({
      value: cat.value,
      label: cat.label,
    })),
    issues: publicIssues,
    advisories: publicAdvisories,
  };
}

export async function GET() {
  const isTestEnv = process.env.NODE_ENV === 'test';

  if (!isTestEnv && cachedOverview && Date.now() < cachedOverview.expiresAt) {
    return NextResponse.json(cachedOverview.data, {
      headers: {
        'Cache-Control': 'public, max-age=10, stale-while-revalidate=30',
      },
    });
  }

  try {
    let payload: OverviewPayload;

    if (isTestEnv) {
      payload = await fetchOverviewPayload();
    } else {
      if (!inFlightOverview) {
        inFlightOverview = fetchOverviewPayload().finally(() => {
          inFlightOverview = null;
        });
      }
      payload = await inFlightOverview;
      cachedOverview = {
        data: payload,
        expiresAt: Date.now() + OVERVIEW_CACHE_TTL_MS,
      };
    }

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': isTestEnv
          ? 'no-store'
          : 'public, max-age=10, stale-while-revalidate=30',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
    console.warn('Public overview fallback:', message);
    return NextResponse.json(
      {
        hasLiveData: false,
        stats: {
          openCount: 0,
          resolvedCount: 0,
          teamsCount: 0,
          avgResponseLabel: '18m',
        },
        categories: [],
        issues: [],
        advisories: [],
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
