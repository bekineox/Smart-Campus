import { describe, it, expect } from 'vitest';
import {
  formatIssueTicketId,
  computeTrendingScore,
  getTrendingIssues,
  IssueLike,
} from '@/lib/design-system';

describe('design-system utils', () => {
  describe('formatIssueTicketId', () => {
    it('formats a known category with standard ID', () => {
      expect(formatIssueTicketId('123', 'WATER')).toBe('#WTR-0123');
    });

    it('formats with default ISS when no category is provided', () => {
      expect(formatIssueTicketId('1234')).toBe('#ISS-1234');
    });

    it('formats with default ISS when an unknown category is provided', () => {
      expect(formatIssueTicketId('12', 'UNKNOWN_CATEGORY')).toBe('#ISS-0012');
    });

    it('extracts only digits from the provided ID', () => {
      expect(formatIssueTicketId('abc123def45', 'SECURITY')).toBe('#SEC-2345');
    });

    it('pads short IDs to 4 digits', () => {
      expect(formatIssueTicketId('5', 'DORMITORY')).toBe('#DRM-0005');
    });

    it('takes only the last 4 digits of a long ID', () => {
      expect(formatIssueTicketId('123456789', 'ELECTRICITY')).toBe('#ELE-6789');
    });

    it('handles IDs with no digits gracefully', () => {
      expect(formatIssueTicketId('abcd', 'CLASSROOM')).toBe('#CLS-0000');
    });
  });

  describe('computeTrendingScore', () => {
    const baseIssue: IssueLike = {
      id: '1',
      title: 'Test Issue',
      category: 'WATER',
      status: 'REPORTED',
      location: 'Building A',
      description: 'Test',
      createdAt: new Date('2024-01-01T00:00:00Z').toISOString(),
      updatedAt: new Date('2024-01-01T00:00:00Z').toISOString(),
      priority: 'MEDIUM',
    };

    it('calculates score with default fallbacks when fields are missing', () => {
      const issue = {
        updatedAt: '2024-01-01T00:00:00Z',
      } as IssueLike;

      const score = computeTrendingScore(issue);
      const expectedRecency =
        new Date('2024-01-01T00:00:00Z').getTime() / 1_000_000_000;

      expect(score).toBe(1_000_000 + expectedRecency);
    });

    it('calculates score with provided fields', () => {
      const issue = {
        impactLevel: 'HIGH',
        affectedStudentsCount: 5,
        supportVotesCount: 10,
        updatedAt: '2024-01-01T00:00:00Z',
      } as IssueLike;

      const score = computeTrendingScore(issue);
      const expectedRecency =
        new Date('2024-01-01T00:00:00Z').getTime() / 1_000_000_000;

      expect(score).toBe(
        3 * 1_000_000 + 5 * 1_000 + 10 * 10 + expectedRecency,
      );
    });

    it('prioritizes supportVotesCount over _count.upvotes', () => {
      const issue = {
        impactLevel: 'LOW',
        supportVotesCount: 15,
        _count: { upvotes: 5 },
        updatedAt: '2024-01-01T00:00:00Z',
      } as unknown as IssueLike;

      const score = computeTrendingScore(issue);
      const expectedRecency =
        new Date('2024-01-01T00:00:00Z').getTime() / 1_000_000_000;

      expect(score).toBe(1_000_000 + 15 * 10 + expectedRecency);
    });

    it('uses _count.upvotes if supportVotesCount is not provided', () => {
      const issue = {
        impactLevel: 'LOW',
        _count: { upvotes: 20 },
        updatedAt: '2024-01-01T00:00:00Z',
      } as unknown as IssueLike;

      const score = computeTrendingScore(issue);
      const expectedRecency =
        new Date('2024-01-01T00:00:00Z').getTime() / 1_000_000_000;

      expect(score).toBe(1_000_000 + 20 * 10 + expectedRecency);
    });

    it('computes score correctly based on impact level', () => {
      const scoreLow = computeTrendingScore({
        ...baseIssue,
        impactLevel: 'LOW',
      });
      const scoreMedium = computeTrendingScore({
        ...baseIssue,
        impactLevel: 'MEDIUM',
      });
      const scoreHigh = computeTrendingScore({
        ...baseIssue,
        impactLevel: 'HIGH',
      });
      const scoreCritical = computeTrendingScore({
        ...baseIssue,
        impactLevel: 'CRITICAL',
      });

      expect(scoreCritical).toBeGreaterThan(scoreHigh);
      expect(scoreHigh).toBeGreaterThan(scoreMedium);
      expect(scoreMedium).toBeGreaterThan(scoreLow);
    });

    it('defaults to LOW impact level if not provided', () => {
      const scoreLow = computeTrendingScore({
        ...baseIssue,
        impactLevel: 'LOW',
      });
      const scoreUndefined = computeTrendingScore(baseIssue);

      expect(scoreUndefined).toBe(scoreLow);
    });

    it('factors in affected students count', () => {
      const scoreZero = computeTrendingScore({
        ...baseIssue,
        affectedStudentsCount: 0,
      });
      const scoreTen = computeTrendingScore({
        ...baseIssue,
        affectedStudentsCount: 10,
      });

      expect(scoreTen).toBeGreaterThan(scoreZero);
      expect(scoreTen - scoreZero).toBe(10_000);
    });

    it('factors in support votes count', () => {
      const scoreZero = computeTrendingScore({
        ...baseIssue,
        supportVotesCount: 0,
      });
      const scoreTen = computeTrendingScore({
        ...baseIssue,
        supportVotesCount: 10,
      });

      expect(scoreTen).toBeGreaterThan(scoreZero);
      expect(scoreTen - scoreZero).toBe(100);
    });

    it('falls back to _count.upvotes if supportVotesCount is not provided', () => {
      const scoreFromSupport = computeTrendingScore({
        ...baseIssue,
        supportVotesCount: 10,
      });
      const scoreFromCount = computeTrendingScore({
        ...baseIssue,
        _count: { upvotes: 10 },
      });

      expect(scoreFromSupport).toBe(scoreFromCount);
    });

    it('factors in recency (updatedAt)', () => {
      const olderDate = new Date('2024-01-01T00:00:00Z');
      const newerDate = new Date('2024-01-02T00:00:00Z');

      const olderIssue = {
        ...baseIssue,
        updatedAt: olderDate.toISOString(),
      };
      const newerIssue = {
        ...baseIssue,
        updatedAt: newerDate.toISOString(),
      };

      const olderScore = computeTrendingScore(olderIssue);
      const newerScore = computeTrendingScore(newerIssue);

      expect(newerScore).toBeGreaterThan(olderScore);
      expect(newerScore - olderScore).toBeCloseTo(
        (newerDate.getTime() - olderDate.getTime()) / 1_000_000_000,
        5,
      );
    });
  });

  describe('getTrendingIssues', () => {
    const baseIssue: IssueLike = {
      id: '1',
      title: 'Test Issue',
      category: 'WATER',
      status: 'REPORTED',
      location: 'Building A',
      description: 'Test',
      createdAt: new Date('2024-01-01T00:00:00Z').toISOString(),
      updatedAt: new Date('2024-01-01T00:00:00Z').toISOString(),
      priority: 'MEDIUM',
    };

    const baseDate = '2024-01-01T00:00:00Z';

    const issues: IssueLike[] = [
      {
        id: '1',
        status: 'REPORTED',
        impactLevel: 'LOW',
        supportVotesCount: 5,
        updatedAt: baseDate,
      } as IssueLike,
      {
        id: '2',
        status: 'RESOLVED',
        impactLevel: 'CRITICAL',
        supportVotesCount: 100,
        updatedAt: baseDate,
      } as IssueLike,
      {
        id: '3',
        status: 'IN_PROGRESS',
        impactLevel: 'HIGH',
        supportVotesCount: 50,
        updatedAt: baseDate,
      } as IssueLike,
      {
        id: '4',
        status: 'REJECTED',
        impactLevel: 'CRITICAL',
        supportVotesCount: 200,
        updatedAt: baseDate,
      } as IssueLike,
      {
        id: '5',
        status: 'ASSIGNED',
        impactLevel: 'MEDIUM',
        supportVotesCount: 20,
        updatedAt: baseDate,
      } as IssueLike,
    ];

    it('filters out RESOLVED and REJECTED issues and sorts by score descending', () => {
      const trending = getTrendingIssues(issues);

      expect(trending).toHaveLength(3);
      expect(trending[0].id).toBe('3');
      expect(trending[1].id).toBe('5');
      expect(trending[2].id).toBe('1');
    });

    it('limits the number of returned issues', () => {
      const trending = getTrendingIssues(issues, 2);

      expect(trending).toHaveLength(2);
      expect(trending[0].id).toBe('3');
      expect(trending[1].id).toBe('5');
    });

    it('filters out RESOLVED and REJECTED issues', () => {
      const activeHigh = {
        ...baseIssue,
        id: '1',
        impactLevel: 'CRITICAL',
      } as IssueLike;
      const resolvedIssue = {
        ...baseIssue,
        id: '4',
        impactLevel: 'CRITICAL',
        status: 'RESOLVED',
      } as IssueLike;
      const rejectedIssue = {
        ...baseIssue,
        id: '5',
        impactLevel: 'CRITICAL',
        status: 'REJECTED',
      } as IssueLike;

      const trending = getTrendingIssues([
        activeHigh,
        resolvedIssue,
        rejectedIssue,
      ]);

      expect(trending).toHaveLength(1);
      expect(trending[0].id).toBe('1');
    });

    it('sorts active issues by trending score in descending order', () => {
      const activeHigh = {
        ...baseIssue,
        id: '1',
        impactLevel: 'CRITICAL',
      } as IssueLike;
      const activeMedium = {
        ...baseIssue,
        id: '2',
        impactLevel: 'HIGH',
      } as IssueLike;
      const activeLow = {
        ...baseIssue,
        id: '3',
        impactLevel: 'LOW',
      } as IssueLike;

      const trending = getTrendingIssues([
        activeLow,
        activeHigh,
        activeMedium,
      ]);

      expect(trending).toHaveLength(3);
      expect(trending[0].id).toBe('1');
      expect(trending[1].id).toBe('2');
      expect(trending[2].id).toBe('3');
    });

    it('limits the number of returned issues to 5 by default', () => {
      const testIssues = Array.from({ length: 10 }, (_, i) => ({
        ...baseIssue,
        id: String(i),
        affectedStudentsCount: i,
      }));

      const trending = getTrendingIssues(testIssues);

      expect(trending).toHaveLength(5);
      expect(trending[0].id).toBe('9');
      expect(trending[4].id).toBe('5');
    });

    it('respects a custom limit', () => {
      const testIssues = Array.from({ length: 10 }, (_, i) => ({
        ...baseIssue,
        id: String(i),
        affectedStudentsCount: i,
      }));

      const trending = getTrendingIssues(testIssues, 3);

      expect(trending).toHaveLength(3);
      expect(trending[0].id).toBe('9');
      expect(trending[2].id).toBe('7');
    });

    it('returns an empty array when provided an empty array', () => {
      expect(getTrendingIssues([])).toEqual([]);
    });

    it('returns all active issues if the limit is greater than the number of active issues', () => {
      const trending = getTrendingIssues(issues, 10);
      expect(trending).toHaveLength(3);
    });

    it('returns an empty array when the limit is 0', () => {
      const trending = getTrendingIssues(issues, 0);
      expect(trending).toEqual([]);
    });
  });
});