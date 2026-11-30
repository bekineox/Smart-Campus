import { describe, expect, it } from 'vitest';
import {
  buildStudentImpactStatsFromIssues,
  computeStudentImpactScore,
  evaluateStudentBadges,
  formatLeaderboardDisplayName,
  getHighestEarnedBadgeTitle,
  rankStudentContributors,
} from '@/features/dashboard/utils/campus-impact';

describe('campus-impact utilities', () => {
  it('formats student display names with privacy-friendly last initial', () => {
    expect(formatLeaderboardDisplayName('Abebe Kebede')).toBe('Abebe K.');
    expect(formatLeaderboardDisplayName('Sara')).toBe('Sara');
    expect(formatLeaderboardDisplayName('  ')).toBe('Campus Student');
  });

  it('unlocks Campus Hero badge at 20+ affected students on a single report', () => {
    const belowThreshold = evaluateStudentBadges({
      reportsCount: 1,
      resolvedCount: 0,
      totalAffectedHelped: 19,
      maxAffectedOnSingleReport: 19,
      votesGiven: 0,
      verifiedWithFeedbackCount: 0,
    });

    expect(belowThreshold.find((b) => b.id === 'first-spotter')?.earned).toBe(true);
    expect(belowThreshold.find((b) => b.id === 'campus-hero')?.earned).toBe(false);
    expect(belowThreshold.find((b) => b.id === 'campus-hero')?.progressLabel).toBe(
      '19/20 students on 1 report'
    );

    const heroUnlocked = evaluateStudentBadges({
      reportsCount: 3,
      resolvedCount: 3,
      totalAffectedHelped: 42,
      maxAffectedOnSingleReport: 24,
      votesGiven: 6,
      verifiedWithFeedbackCount: 1,
    });

    expect(heroUnlocked.every((b) => b.earned)).toBe(true);
    expect(
      getHighestEarnedBadgeTitle({
        reportsCount: 3,
        resolvedCount: 3,
        totalAffectedHelped: 42,
        maxAffectedOnSingleReport: 24,
        votesGiven: 6,
        verifiedWithFeedbackCount: 1,
      })
    ).toBe('Campus Hero');
  });

  it('computes weighted impact score from reports, resolutions, helped students, and votes', () => {
    const score = computeStudentImpactScore({
      reportsCount: 2,
      resolvedCount: 1,
      totalAffectedHelped: 25,
      maxAffectedOnSingleReport: 20,
      votesGiven: 4,
      verifiedWithFeedbackCount: 1,
    });

    // 2*10 + 1*20 + 25*2 + 4*3 + 1*15 = 20 + 20 + 50 + 12 + 15 = 117
    expect(score).toBe(117);
  });

  it('builds canonical impact stats from issue records while excluding rejected reports', () => {
    const stats = buildStudentImpactStatsFromIssues(
      [
        { status: 'RESOLVED', affectedStudentsCount: 20, rating: 5 },
        { status: 'IN_PROGRESS', affectedStudentsCount: 5, rating: null },
        { status: 'REJECTED', affectedStudentsCount: 99, rating: 5 },
      ],
      4
    );

    expect(stats).toEqual({
      reportsCount: 2,
      resolvedCount: 1,
      totalAffectedHelped: 25,
      maxAffectedOnSingleReport: 20,
      votesGiven: 4,
      verifiedWithFeedbackCount: 1,
    });
    expect(computeStudentImpactScore(stats)).toBe(117);
  });

  it('ranks more than 50 active contributors accurately without truncating tail contributors', () => {
    const issueGroups = Array.from({ length: 75 }, (_, i) => ({
      authorId: `stu-${String(i + 1).padStart(3, '0')}`,
      status: i === 64 ? 'RESOLVED' : 'REPORTED',
      _count: {
        _all: i === 64 ? 4 : 1,
        rating: i === 64 ? 2 : 0,
      },
      _sum: {
        affectedStudentsCount: i === 64 ? 40 : 75 - i,
      },
      _max: {
        affectedStudentsCount: i === 64 ? 25 : 75 - i,
      },
    }));

    const upvoteGroups = [
      { userId: 'stu-065', _count: { _all: 6 } },
      { userId: 'stu-058', _count: { _all: 1 } },
    ];

    const ranked = rankStudentContributors(issueGroups, upvoteGroups);

    expect(ranked).toHaveLength(75);
    expect(ranked[0]).toMatchObject({
      id: 'stu-065',
      rank: 1,
      reportsCount: 4,
      resolvedCount: 4,
      studentsHelped: 40,
      topBadgeTitle: 'Campus Hero',
    });
    expect(ranked.find((r) => r.id === 'stu-075')?.rank).toBe(75);
  });
});
