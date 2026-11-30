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

  it('computes unified Campus Impact Score matching Dashboard formula and counts upvotesReceived', () => {
    const stats = computeStudentProfileStats(
      [
        {
          status: 'RESOLVED',
          supportVotesCount: 5,
          _count: { upvotes: 5 },
          affectedStudentsCount: 10,
          rating: 5,
        },
        {
          status: 'IN_PROGRESS',
          supportVotesCount: 3,
          _count: { upvotes: 3 },
          affectedStudentsCount: 2,
          rating: null,
        },
        {
          status: 'REPORTED',
          supportVotesCount: 0,
          affectedStudentsCount: 0,
        },
      ],
      { votesGiven: 4 }
    );

    // 3*10 (reports) + 1*20 (resolved) + 12*2 (helped) + 4*3 (votes given) + 1*15 (verified) = 101
    expect(stats.reportsSubmitted).toBe(3);
    expect(stats.reportsResolved).toBe(1);
    expect(stats.upvotesReceived).toBe(8);
    expect(stats.reputationPoints).toBe(101);
  });

  it('uses authoritative impactScoreOverride when provided from dashboard summary', () => {
    const stats = computeStudentProfileStats(
      [{ status: 'REPORTED', supportVotesCount: 1 }],
      { votesGiven: 0, impactScoreOverride: 245 }
    );

    expect(stats.reputationPoints).toBe(245);
  });
});

describe('Student profile GeneralTab', () => {
  it('displays unified Campus Impact Score, rules, rank, and supportVotesCount when upvotes array is stripped', () => {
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

    const stats = computeStudentProfileStats(myIssues, { votesGiven: 2 });
    // 1*10 + 1*20 + 12*2 + 2*3 + 1*15 = 75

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
        rank={2}
        earnedBadgesCount={3}
        totalBadgesCount={5}
        reportsSubmitted={stats.reportsSubmitted}
        reportsResolved={stats.reportsResolved}
        upvotesReceived={stats.upvotesReceived}
        myIssues={myIssues}
        router={{ push: vi.fn() } as unknown as ReturnType<typeof import('next/navigation').useRouter>}
      />
    );

    expect(screen.getByText('Campus Impact Score')).toBeInTheDocument();
    expect(screen.getByText('75')).toBeInTheDocument();
    expect(screen.getByText('Rank #2')).toBeInTheDocument();
    expect(screen.getByText('3/5 badges')).toBeInTheDocument();
    expect(screen.getByText('Support vote given')).toBeInTheDocument();
    expect(screen.getAllByText('9').length).toBeGreaterThanOrEqual(2);
  });
});
