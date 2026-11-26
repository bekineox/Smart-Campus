import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/issues/[id]/route';

import { NextRequest } from 'next/server';

const { getAuthUser, prismaFindUnique, canViewIssue, canViewInternalIssueData } = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  prismaFindUnique: vi.fn(),
  canViewIssue: vi.fn(),
  canViewInternalIssueData: vi.fn(),
}));

// Mock dependencies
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
