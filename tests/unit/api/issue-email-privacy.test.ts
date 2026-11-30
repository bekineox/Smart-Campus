import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueCount: vi.fn(),
  issueFindMany: vi.fn(),
  issueFindUnique: vi.fn(),
  commentFindMany: vi.fn(),
  getLatestBlockersForIssues: vi.fn(),
  getLatestBlockerForIssue: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/features/issues/services/work-blocker.service', () => ({
  getLatestBlockersForIssues: mocks.getLatestBlockersForIssues,
  getLatestBlockerForIssue: mocks.getLatestBlockerForIssue,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      count: mocks.issueCount,
      findMany: mocks.issueFindMany,
      findUnique: mocks.issueFindUnique,
    },
    comment: {
      findMany: mocks.commentFindMany,
    },
  },
}));

import { GET as issuesListGet } from '@/app/api/issues/route';
import { GET as issueDetailGet } from '@/app/api/issues/[id]/route';
import { GET as commentsGet } from '@/app/api/issues/[id]/comments/route';

const MOCK_ISSUE_ROW = {
  id: 'iss-1',
  title: 'Broken heater in Dorm A',
  description: 'Radiator valve is leaking water.',
  category: 'DORMITORY',
  status: 'IN_PROGRESS',
  priority: 'HIGH',
  location: 'Dormitory Block A · Room 101',
  latitude: null,
  longitude: null,
  authorId: 'stu-other',
  assignedDepartmentId: 'dept-1',
  assignedStaffId: 'tech-1',
  createdAt: new Date('2026-11-30T10:00:00Z'),
  updatedAt: new Date('2026-11-30T10:00:00Z'),
  affectedStudentsCount: 5,
  impactLevel: 'MEDIUM',
  supportVotesCount: 3,
  afterImageUrl: null,
  rating: null,
  resolutionFeedback: null,
  author: { name: 'Other Student', email: 'other.student@campus.edu' },
  assignedDepartment: { id: 'dept-1', name: 'Dormitory' },
  assignedStaff: {
    id: 'tech-1',
    name: 'Alex Tech',
    email: 'alex.tech@campus.edu',
    availability: 'AVAILABLE',
    specialty: 'HVAC',
  },
  helpers: [
    {
      userId: 'tech-2',
      user: {
        id: 'tech-2',
        name: 'Sam Helper',
        email: 'sam.helper@campus.edu',
        availability: 'AVAILABLE',
        specialty: 'Plumbing',
      },
    },
  ],
  images: [],
  upvotes: [],
  impacts: [],
  comments: [
    {
      id: 'com-1',
      content: 'On my way',
      isInternal: false,
      createdAt: new Date('2026-11-30T11:00:00Z'),
      updatedAt: new Date('2026-11-30T11:00:00Z'),
      authorId: 'tech-1',
      author: { id: 'tech-1', name: 'Alex Tech', email: 'alex.tech@campus.edu', role: 'STAFF' },
    },
  ],
  _count: { upvotes: 3 },
};

describe('Issue & comment participant email privacy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getLatestBlockersForIssues.mockResolvedValue(new Map());
    mocks.getLatestBlockerForIssue.mockResolvedValue(null);
  });

  it('strips author, assignedStaff, and helpers emails from GET /api/issues for STUDENT callers', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-viewer', role: 'STUDENT' });
    mocks.issueCount.mockResolvedValue(1);
    mocks.issueFindMany.mockResolvedValue([MOCK_ISSUE_ROW]);

    const res = await issuesListGet(new NextRequest('http://localhost/api/issues'));
    expect(res.status).toBe(200);

    const findManyArg = mocks.issueFindMany.mock.calls[0]?.[0];
    expect(findManyArg.include.author.select.email).toBeUndefined();
    expect(findManyArg.include.assignedStaff.select.email).toBeUndefined();
    expect(findManyArg.include.helpers.include.user.select.email).toBeUndefined();

    const body = await res.json();
    expect(body.data[0].author).toEqual({ name: 'Other Student' });
    expect(body.data[0].assignedStaff.email).toBeUndefined();
    expect(body.data[0].helpers[0].user.email).toBeUndefined();
  });

  it('preserves participant emails on GET /api/issues for ADMIN callers', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'adm-1', role: 'ADMIN' });
    mocks.issueCount.mockResolvedValue(1);
    mocks.issueFindMany.mockResolvedValue([MOCK_ISSUE_ROW]);

    const res = await issuesListGet(new NextRequest('http://localhost/api/issues'));
    expect(res.status).toBe(200);

    const findManyArg = mocks.issueFindMany.mock.calls[0]?.[0];
    expect(findManyArg.include.author.select.email).toBe(true);

    const body = await res.json();
    expect(body.data[0].author.email).toBe('other.student@campus.edu');
    expect(body.data[0].assignedStaff.email).toBe('alex.tech@campus.edu');
    expect(body.data[0].helpers[0].user.email).toBe('sam.helper@campus.edu');
  });

  it('strips participant and comment author emails from GET /api/issues/[id] and GET /comments for STUDENT callers', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-viewer', role: 'STUDENT' });
    mocks.issueFindUnique.mockResolvedValue(MOCK_ISSUE_ROW);
    mocks.commentFindMany.mockResolvedValue(MOCK_ISSUE_ROW.comments);

    const detailRes = await issueDetailGet(
      new NextRequest('http://localhost/api/issues/iss-1'),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(detailRes.status).toBe(200);
    const detailBody = await detailRes.json();
    expect(detailBody.author.email).toBeUndefined();
    expect(detailBody.assignedStaff.email).toBeUndefined();
    expect(detailBody.helpers[0].user.email).toBeUndefined();
    expect(detailBody.comments[0].author.email).toBeUndefined();

    const commentsRes = await commentsGet(
      new NextRequest('http://localhost/api/issues/iss-1/comments'),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(commentsRes.status).toBe(200);
    const commentsBody = await commentsRes.json();
    expect(commentsBody[0].author.email).toBeUndefined();
  });
});
