import { describe, it, expect } from 'vitest';
import { computeTrendingScore, getTrendingIssues, IssueLike, IssueStatus } from '@/lib/design-system';

describe('design-system', () => {
  describe('computeTrendingScore', () => {
    it('calculates score with default fallbacks when fields are missing', () => {
      const issue = {
        updatedAt: '2024-01-01T00:00:00Z',
      } as IssueLike;

      const score = computeTrendingScore(issue);
      const expectedRecency = new Date('2024-01-01T00:00:00Z').getTime() / 1_000_000_000;

      // impact (LOW: 1) * 1_000_000 + affected (0) * 1_000 + votes (0) * 10 + recency
      expect(score).toBe(1_000_000 + expectedRecency);
    });

    it('calculates score with provided fields', () => {
      const issue = {
        impactLevel: 'HIGH', // rank: 3
        affectedStudentsCount: 5,
        supportVotesCount: 10,
        updatedAt: '2024-01-01T00:00:00Z',
      } as IssueLike;

      const score = computeTrendingScore(issue);
      const expectedRecency = new Date('2024-01-01T00:00:00Z').getTime() / 1_000_000_000;

      expect(score).toBe(3 * 1_000_000 + 5 * 1_000 + 10 * 10 + expectedRecency);
    });

    it('prioritizes supportVotesCount over _count.upvotes', () => {
      const issue = {
        impactLevel: 'LOW',
        supportVotesCount: 15,
        _count: { upvotes: 5 },
        updatedAt: '2024-01-01T00:00:00Z',
      } as unknown as IssueLike;

      const score = computeTrendingScore(issue);
      const expectedRecency = new Date('2024-01-01T00:00:00Z').getTime() / 1_000_000_000;

      // 15 votes instead of 5
      expect(score).toBe(1_000_000 + 15 * 10 + expectedRecency);
    });

    it('uses _count.upvotes if supportVotesCount is not provided', () => {
      const issue = {
        impactLevel: 'LOW',
        _count: { upvotes: 20 },
        updatedAt: '2024-01-01T00:00:00Z',
      } as unknown as IssueLike;

      const score = computeTrendingScore(issue);
      const expectedRecency = new Date('2024-01-01T00:00:00Z').getTime() / 1_000_000_000;

      expect(score).toBe(1_000_000 + 20 * 10 + expectedRecency);
    });
  });

  describe('getTrendingIssues', () => {
    const baseDate = '2024-01-01T00:00:00Z';
    const issues: IssueLike[] = [
      { id: '1', status: 'REPORTED', impactLevel: 'LOW', supportVotesCount: 5, updatedAt: baseDate } as IssueLike,
      { id: '2', status: 'RESOLVED', impactLevel: 'CRITICAL', supportVotesCount: 100, updatedAt: baseDate } as IssueLike, // Should be filtered out
      { id: '3', status: 'IN_PROGRESS', impactLevel: 'HIGH', supportVotesCount: 50, updatedAt: baseDate } as IssueLike, // Highest score
      { id: '4', status: 'REJECTED', impactLevel: 'CRITICAL', supportVotesCount: 200, updatedAt: baseDate } as IssueLike, // Should be filtered out
      { id: '5', status: 'ASSIGNED', impactLevel: 'MEDIUM', supportVotesCount: 20, updatedAt: baseDate } as IssueLike,
    ];

    it('filters out RESOLVED and REJECTED issues and sorts by score descending', () => {
      const trending = getTrendingIssues(issues);

      expect(trending.length).toBe(3);
      expect(trending[0].id).toBe('3'); // HIGH impact (3,000,000)
      expect(trending[1].id).toBe('5'); // MEDIUM impact (2,000,000)
      expect(trending[2].id).toBe('1'); // LOW impact (1,000,000)
    });

    it('limits the number of returned issues', () => {
      const trending = getTrendingIssues(issues, 2);
      expect(trending.length).toBe(2);
      expect(trending[0].id).toBe('3');
      expect(trending[1].id).toBe('5');
    });
  });
});
