import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/public/overview/route';

const mocks = vi.hoisted(() => ({
  issueCount: vi.fn(),
  issueFindMany: vi.fn(),
  advisoryFindMany: vi.fn(),
  listDynamicCategories: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      count: mocks.issueCount,
      findMany: mocks.issueFindMany,
    },
    campusAdvisory: {
      findMany: mocks.advisoryFindMany,
    },
  },
}));

vi.mock('@/features/issues/utils/category-service', () => ({
  listDynamicCategories: mocks.listDynamicCategories,
}));

describe('GET /api/public/overview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns anonymized live counts, categories, public issues, and student-visible advisories without PII', async () => {
    const now = new Date();
    const earlier = new Date(now.getTime() - 25 * 60 * 1000);

    mocks.issueCount
      .mockResolvedValueOnce(7) // openCount
      .mockResolvedValueOnce(14); // resolvedCount

    mocks.issueFindMany
      .mockResolvedValueOnce([
        {
          id: 'iss-1',
          title: 'Projector flickering in Lab 204',
          description: 'Signal drops during slides.',
          category: 'CLASSROOM',
          status: 'IN_PROGRESS',
          priority: 'HIGH',
          location: 'Science Building, Room 204',
          supportVotesCount: 5,
          affectedStudentsCount: 12,
          createdAt: earlier,
          updatedAt: now,
          assignedDepartment: { name: 'Classroom' },
        },
      ])
      .mockResolvedValueOnce([{ createdAt: earlier, updatedAt: now }]);

    mocks.advisoryFindMany.mockResolvedValueOnce([
      {
        id: 'adv-1',
        title: 'Library Extended Finals Hours',
        message: 'Central Library remains open 24/7 during exam week.',
        severity: 'INFO',
        audience: 'STUDENTS',
        pinBanner: true,
        createdAt: earlier,
        expiresAt: null,
        department: { name: 'Student Union' },
      },
    ]);

    mocks.listDynamicCategories.mockResolvedValue({
      categories: [{ value: 'CLASSROOM', label: 'Classroom' }],
      reportable: [{ value: 'CLASSROOM', label: 'Classroom' }],
    });

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.hasLiveData).toBe(true);
    expect(body.stats).toEqual({
      openCount: 7,
      resolvedCount: 14,
      teamsCount: 1,
      avgResponseLabel: '25m',
    });
    expect(body.issues).toHaveLength(1);
    expect(body.issues[0].location).toBe('Science Building');
    expect(body.issues[0]).not.toHaveProperty('authorId');
    expect(body.issues[0]).not.toHaveProperty('author');

    expect(body.advisories).toHaveLength(1);
    expect(body.advisories[0]).toMatchObject({
      id: 'adv-1',
      title: 'Library Extended Finals Hours',
      severity: 'INFO',
      audience: 'STUDENTS',
      departmentName: 'Student Union',
    });
    expect(mocks.advisoryFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true,
          audience: { in: ['ALL', 'STUDENTS'] },
        }),
      })
    );
  });
});
