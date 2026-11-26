import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/issues/[id]/route';
import { POST } from '@/app/api/issues/route';
import { UploadValidationError } from '@/lib/upload-validation';
import { ZodError } from 'zod';

import { NextRequest } from 'next/server';

const { getAuthUser, prismaFindUnique, canViewIssue, canViewInternalIssueData, createIssue } = vi.hoisted(() => ({
  createIssue: vi.fn(),
  getAuthUser: vi.fn(),
  prismaFindUnique: vi.fn(),
  canViewIssue: vi.fn(),
  canViewInternalIssueData: vi.fn(),
}));

// Mock dependencies
vi.mock('@/features/issues/services/issue.service', () => ({
  IssueService: {
    createIssue,
  },
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser,
}));

vi.mock('@/features/issues/utils/issue-permissions', () => ({
  canViewIssue,
  canViewInternalIssueData,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: prismaFindUnique,
    },
  },
}));

describe('issues api', () => {
  beforeEach(() => {
    prismaFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky faucet',
      description: 'Drip drip',
      category: 'WATER',
      status: 'REPORTED',
      priority: 'MEDIUM',
      location: 'Room 101',
      latitude: null,
      longitude: null,
      authorId: 'user-1',
      assignedDepartmentId: null,
      assignedStaffId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      affectedStudentsCount: 1,
      impactLevel: 'LOW',
      supportVotesCount: 0,
      afterImageUrl: null,
      rating: null,
      resolutionFeedback: null,
      author: { name: 'Student 1', email: 's1@example.com' },
      assignedDepartment: null,
      assignedStaff: null,
      upvotes: [],
      images: [],
      impacts: [{ id: 'impact-1' }],
      comments: [],
      // Internal/unwanted fields that shouldn't be leaked
      internalNote: 'Super secret note',
      passwordHash: 'should-not-be-here',
    });
    canViewIssue.mockReturnValue(true);
    canViewInternalIssueData.mockReturnValue(false);
  });

  describe('GET /api/issues/:id', () => {
    it('returns only explicit public fields and does not leak internal data', async () => {
      getAuthUser.mockResolvedValue({
        id: 'user-1',
        role: 'STUDENT',
      });

      const req = new NextRequest('http://localhost/api/issues/issue-1', {
        headers: {
          authorization: 'Bearer fake-token',
        },
      });
      const res = await GET(req, { params: Promise.resolve({ id: 'issue-1' }) });
      const data = await res.json();

      // Check allowed fields
      expect(data).toHaveProperty('id', 'issue-1');
      expect(data).toHaveProperty('title', 'Leaky faucet');
      expect(data).toHaveProperty('isAffected', true);

      // Check leaked fields
      expect(data).not.toHaveProperty('internalNote');
      expect(data).not.toHaveProperty('passwordHash');
      expect(data).not.toHaveProperty('impacts'); // 'impacts' should be flattened to 'isAffected'
    });
  });
});


describe('POST /api/issues', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 if not authenticated', async () => {
    getAuthUser.mockResolvedValue(null);
    const req = new NextRequest('http://localhost/api/issues', { method: 'POST' });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('returns 403 if user is not a student', async () => {
    getAuthUser.mockResolvedValue({ id: 'user-1', role: 'STAFF' });
    const req = new NextRequest('http://localhost/api/issues', { method: 'POST' });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it('creates an issue with JSON payload', async () => {
    const user = { id: 'user-1', role: 'STUDENT' };
    getAuthUser.mockResolvedValue(user);
    const payload = { title: 'Test Issue', description: 'Test Description' };
    const req = new NextRequest('http://localhost/api/issues', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: {
        'content-type': 'application/json',
      },
    });

    createIssue.mockResolvedValue({ id: 'issue-1', ...payload });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.id).toBe('issue-1');
    expect(createIssue).toHaveBeenCalledWith(payload, user, []);
  });

  it('creates an issue with multipart/form-data payload', async () => {
    const user = { id: 'user-1', role: 'STUDENT' };
    getAuthUser.mockResolvedValue(user);

    const formData = new FormData();
    formData.append('title', 'Test Issue');
    formData.append('description', 'Test Description');
    formData.append('category', 'PLUMBING');
    formData.append('location', 'Room 101');

    // add file
    const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
    formData.append('images', file);

    const req = new NextRequest('http://localhost/api/issues', {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=something'
      }
    });

    req.formData = vi.fn().mockResolvedValue(formData);

    createIssue.mockResolvedValue({ id: 'issue-2', title: 'Test Issue' });

    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(createIssue).toHaveBeenCalledWith(
      {
        title: 'Test Issue',
        description: 'Test Description',
        category: 'PLUMBING',
        location: 'Room 101',
        priority: undefined,
        latitude: undefined,
        longitude: undefined,
      },
      user,
      [file]
    );
  });

  it('handles UploadValidationError', async () => {
    const user = { id: 'user-1', role: 'STUDENT' };
    getAuthUser.mockResolvedValue(user);
    const req = new NextRequest('http://localhost/api/issues', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test Issue' }),
      headers: { 'content-type': 'application/json' },
    });

    createIssue.mockRejectedValue(new UploadValidationError('File too large'));

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.message).toBe('File too large');
  });

  it('handles ZodError', async () => {
    const user = { id: 'user-1', role: 'STUDENT' };
    getAuthUser.mockResolvedValue(user);
    const req = new NextRequest('http://localhost/api/issues', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test Issue' }),
      headers: { 'content-type': 'application/json' },
    });

    createIssue.mockRejectedValue(new ZodError([]));

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.message).toBe('Validation failed');
  });

  it('handles custom 403 error', async () => {
    const user = { id: 'user-1', role: 'STUDENT' };
    getAuthUser.mockResolvedValue(user);
    const req = new NextRequest('http://localhost/api/issues', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test Issue' }),
      headers: { 'content-type': 'application/json' },
    });

    const err: any = new Error('Forbidden');
    err.status = 403;
    createIssue.mockRejectedValue(err);

    const res = await POST(req);
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.message).toBe('Failed to create issue: Forbidden');
  });

  it('handles generic errors', async () => {
    const user = { id: 'user-1', role: 'STUDENT' };
    getAuthUser.mockResolvedValue(user);
    const req = new NextRequest('http://localhost/api/issues', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test Issue' }),
      headers: { 'content-type': 'application/json' },
    });

    createIssue.mockRejectedValue(new Error('Something went wrong'));

    const res = await POST(req);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.message).toBe('Failed to create issue');
  });
});
