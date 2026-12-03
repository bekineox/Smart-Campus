import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { IssueService } from '@/features/issues/services/issue.service';
import { getLatestBlockersForIssues } from '@/features/issues/services/work-blocker.service';
import { isBlockerEligibleStatus } from '@/features/issues/utils/work-blocker';
import {
  buildIssuesWhereClause,
  buildSlaBreachedWhere,
} from '@/features/issues/utils/issue-query';
import { slaPolicyToTargetMap } from '@/features/issues/utils/sla';
import {
  canViewParticipantEmails,
  sanitizeIssueParticipants,
} from '@/features/issues/utils/issue-privacy';
import { resolveImageUploadError } from '@/lib/cloudinary';
import { UploadValidationError } from '@/lib/upload-validation';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const sortBy = searchParams.get('sortBy') || undefined;
  const sortOrder = searchParams.get('sortOrder') || 'desc';
  const MAX_LIMIT = 100;
  const parsedLimit = parseInt(searchParams.get('limit') || '50', 10);
  const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 50 : parsedLimit, 1), MAX_LIMIT);
  const parsedPage = parseInt(searchParams.get('page') || '1', 10);
  const page = Math.max(Number.isNaN(parsedPage) ? 1 : parsedPage, 1);
  const skip = (page - 1) * limit;

  const validSortBy = [
    'impactLevel',
    'affectedStudentsCount',
    'supportVotesCount',
    'createdAt',
    'priority',
  ] as const;
  const isValidSortBy = (v: string | undefined): v is (typeof validSortBy)[number] =>
    v !== undefined && validSortBy.includes(v as (typeof validSortBy)[number]);

  const order = sortOrder === 'asc' ? 'asc' : 'desc';
  const needSlaTargets =
    searchParams.get('breached') === 'true' || searchParams.get('includeCounts') === 'true';

  const slaPolicyClient = (
    prisma as unknown as {
      slaPolicy?: {
        findUnique?: (args: { where: { id: string } }) => Promise<{
          criticalHours: number;
          highHours: number;
          mediumHours: number;
          lowHours: number;
        } | null>;
      };
    }
  ).slaPolicy;

  const slaPolicyRow =
    needSlaTargets && typeof slaPolicyClient?.findUnique === 'function'
      ? await slaPolicyClient.findUnique({ where: { id: 'default' } }).catch(() => null)
      : null;
  const slaTargets = slaPolicyToTargetMap(slaPolicyRow);

  const where = buildIssuesWhereClause(user, searchParams, slaTargets);

  const orderBy: Prisma.IssueOrderByWithRelationInput[] =
    sortBy === 'priority'
      ? [{ priority: order }, { createdAt: 'asc' }]
      : isValidSortBy(sortBy) && sortBy !== 'createdAt'
        ? [{ [sortBy]: order }, { createdAt: 'desc' }]
        : [{ createdAt: isValidSortBy(sortBy) ? order : 'desc' }];

  const includeEmails = canViewParticipantEmails(user);
  const includeCounts = searchParams.get('includeCounts') === 'true';
  const baseRoleWhere = includeCounts
    ? buildIssuesWhereClause(user, new URLSearchParams(), slaTargets)
    : {};

  const combineWhere = (...extra: Prisma.IssueWhereInput[]): Prisma.IssueWhereInput => {
    const parts = [baseRoleWhere, ...extra].filter(
      (part) => Object.keys(part).length > 0
    );
    if (parts.length === 0) return {};
    if (parts.length === 1) return parts[0];
    return { AND: parts };
  };

  const [total, issues, countsPayload] = await Promise.all([
    prisma.issue.count({ where }),
    prisma.issue.findMany({
      where,
      orderBy,
      take: limit,
      skip,
      include: {
        author: { select: { name: true, ...(includeEmails ? { email: true } : {}) } },
        assignedDepartment: true,
        assignedStaff: {
          select: {
            id: true,
            name: true,
            ...(includeEmails ? { email: true } : {}),
            availability: true,
            specialty: true,
          },
        },
        helpers: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                ...(includeEmails ? { email: true } : {}),
                availability: true,
                specialty: true,
              },
            },
          },
        },
        images: true,
        _count: { select: { upvotes: true } },
        upvotes: {
          where: { userId: user.id },
          select: { id: true },
        },
      },
    }),
    includeCounts
      ? Promise.all([
          prisma.issue.count({
            where: combineWhere({ status: { notIn: ['RESOLVED', 'REJECTED'] } }),
          }),
          prisma.issue.count({
            where: combineWhere({
              status: { notIn: ['RESOLVED', 'REJECTED'] },
              assignedDepartmentId: null,
            }),
          }),
          prisma.issue.count({
            where: combineWhere(buildSlaBreachedWhere(slaTargets)),
          }),
          prisma.issue.count({
            where: combineWhere({
              status: { notIn: ['RESOLVED', 'REJECTED'] },
              priority: 'CRITICAL',
            }),
          }),
          prisma.issue.count({
            where: combineWhere({ status: { in: ['RESOLVED', 'REJECTED'] } }),
          }),
          prisma.issue.count({ where: baseRoleWhere }),
        ]).then(([active, unassigned, breached, critical, resolved, all]) => ({
          active,
          unassigned,
          breached,
          critical,
          resolved,
          all,
        }))
      : Promise.resolve(undefined),
  ]);

  const blockerMap = await getLatestBlockersForIssues(issues.map((i) => i.id));

  const data = issues.map(({ upvotes, ...issue }) =>
    sanitizeIssueParticipants(
      {
        ...issue,
        // ⚡ Bolt: Check nested upvotes array length directly to determine upvote status,
        // avoiding a separate N+1 query and in-memory set mapping.
        hasUpvoted: upvotes.length > 0,
        blocker: isBlockerEligibleStatus(issue.status) ? blockerMap.get(issue.id) ?? null : null,
      },
      includeEmails
    )
  );

  const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

  return NextResponse.json({
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
    },
    ...(countsPayload ? { counts: countsPayload } : {}),
  });
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Only students can report new issues.' }, { status: 403 });
  }

  try {
    const contentType = req.headers.get('content-type') || '';
    let payload: Record<string, unknown> = {};
    let imageFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      payload = {
        title: formData.get('title') as string,
        description: formData.get('description') as string,
        category: formData.get('category') as string,
        location: formData.get('location') as string,
        priority: (formData.get('priority') as string) || undefined,
        latitude: (formData.get('latitude') as string) || undefined,
        longitude: (formData.get('longitude') as string) || undefined,
      };
      imageFiles = formData.getAll('images') as File[];
    } else {
      payload = await req.json();
    }

    const issueWithImages = await IssueService.createIssue(payload, user, imageFiles);

    return NextResponse.json(issueWithImages, { status: 201 });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    if (error instanceof ZodError) {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    const imageErr = resolveImageUploadError(error, 'Failed to create issue');
    if (imageErr.status === 503 || imageErr.status === 502) {
      console.error('Issue creation upload error:', error);
      return NextResponse.json({ message: imageErr.message }, { status: imageErr.status });
    }
    if (error instanceof Error) {
      const status = 'status' in error ? (error as Record<string, unknown>).status : undefined;
      if (status === 403) {
        return NextResponse.json({ message: 'Failed to create issue: Forbidden' }, { status: 403 });
      }
      if (status === 503) {
        return NextResponse.json({ message: error.message }, { status: 503 });
      }
      return NextResponse.json({ message: 'Failed to create issue' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Failed to create issue' }, { status: 500 });
  }
}
