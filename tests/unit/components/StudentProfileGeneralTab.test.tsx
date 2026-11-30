import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  computeStudentProfileStats,
  getIssueUpvoteCount,
  type ProfileIssue,
} from '@/app/(portal)/student/profile/_components/constants';
import { GeneralTab } from '@/app/(portal)/student/profile/_components/GeneralTab';

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe('Student profile upvote count & reputation helpers', () => {
  it('resolves upvotes from supportVotesCount, _count.upvotes, or upvotes array', () => {
    expect(getIssueUpvoteCount({ supportVotesCount: 7 })).toBe(7);
    expect(getIssueUpvoteCount({ supportVotesCount: 0, _count: { upvotes: 4 } })).toBe(4);
    expect(
      getIssueUpvoteCount({
        supportVotesCount: 0,
        upvotes: [{ id: 'u1' }, { id: 'u2' }, { id: 'u3' }],
      })
    ).toBe(3);
    expect(getIssueUpvoteCount({ supportVotesCount: -2 })).toBe(0);
    expect(getIssueUpvoteCount({})).toBe(0);
  });

  it('computes upvotesReceived and reputationPoints when serialized issues omit upvotes array', () => {
    const stats = computeStudentProfileStats([
      { status: 'RESOLVED', supportVotesCount: 5, _count: { upvotes: 5 } },
      { status: 'IN_PROGRESS', supportVotesCount: 3, _count: { upvotes: 3 } },
      { status: 'REPORTED', supportVotesCount: 0 },
    ]);

    expect(stats).toEqual({
      reportsSubmitted: 3,
      reportsResolved: 1,
      upvotesReceived: 8,
      reputationPoints: 8 * 10 + 1 * 50,
    });
  });
});

describe('Student profile GeneralTab', () => {
  it('displays supportVotesCount on recent reports instead of 0 when upvotes array is stripped', () => {
    const myIssues = [
      {
        id: 'issue-1',
        title: 'Broken AC in Library',
        description: 'Warm air only',
        category: 'ELECTRICITY',
        status: 'RESOLVED',
        priority: 'HIGH',
        location: 'Main Library, 3rd Floor',
        latitude: null,
        longitude: null,
        authorId: 'stu-1',
        assignedDepartmentId: 'dept-1',
        assignedStaffId: null,
        createdAt: new Date('2026-11-01T10:00:00Z'),
        updatedAt: new Date('2026-11-02T10:00:00Z'),
        affectedStudentsCount: 12,
        impactLevel: 'MEDIUM',
        supportVotesCount: 9,
        _count: { upvotes: 9 },
        hasUpvoted: true,
        afterImageUrl: null,
        afterImagePublicId: null,
        rating: 5,
        resolutionFeedback: null,
        escalatedAt: null,
        escalationCount: 0,
        assignedDepartment: { name: 'Electricity' },
      },
    ] as unknown as ProfileIssue[];

    const stats = computeStudentProfileStats(myIssues);

    render(
      <GeneralTab
        profile={{
          id: 'stu-1',
          email: 'student@campus.edu',
          name: 'Alex Student',
          role: 'STUDENT',
          savedZones: [],
        }}
        handleSaveProfile={vi.fn()}
        isUpdating={false}
        studentId="STU-12345678"
        reputationPoints={stats.reputationPoints}
        reportsSubmitted={stats.reportsSubmitted}
        reportsResolved={stats.reportsResolved}
        upvotesReceived={stats.upvotesReceived}
        myIssues={myIssues}
        router={{ push: vi.fn() } as unknown as ReturnType<typeof import('next/navigation').useRouter>}
      />
    );

    expect(screen.getByText('140')).toBeInTheDocument();
    expect(screen.getAllByText('9').length).toBeGreaterThanOrEqual(2);
  });
});
