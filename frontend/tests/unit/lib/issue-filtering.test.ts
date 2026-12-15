import { describe, it, expect } from 'vitest';
import { sortIssues, SortParams } from '@/features/issues/utils/issue-filtering';

describe('issue-filtering utility functions', () => {
  describe('sortIssues', () => {
    it('returns the same array if no sortBy parameter is provided', () => {
      const issues = [
        { id: 1, impactLevel: 'HIGH', affectedStudentsCount: 10 },
        { id: 2, impactLevel: 'LOW', affectedStudentsCount: 50 },
      ];
      const params: SortParams = {};

      const result = sortIssues(issues, params);

      expect(result).toEqual(issues);
      // Ensure it doesn't mutate original array but rather we are just asserting output is same contents
      // Actually, looking at the code `if (!params.sortBy) return issues;`, it returns the exact same reference.
      expect(result).toBe(issues);
    });

    it('sorts by impactLevel (CRITICAL > HIGH > MEDIUM > LOW)', () => {
      const issues = [
        { id: 1, impactLevel: 'LOW' },
        { id: 2, impactLevel: 'CRITICAL' },
        { id: 3, impactLevel: 'MEDIUM' },
        { id: 4, impactLevel: 'HIGH' },
      ];

      const result = sortIssues(issues, { sortBy: 'impactLevel' });

      expect(result.map(i => i.id)).toEqual([2, 4, 3, 1]);
    });

    it('sorts by impactLevel case-insensitively', () => {
      const issues = [
        { id: 1, impactLevel: 'low' },
        { id: 2, impactLevel: 'Critical' },
        { id: 3, impactLevel: 'MEDIUM' },
        { id: 4, impactLevel: 'high' },
      ];

      const result = sortIssues(issues, { sortBy: 'impactLevel' });

      expect(result.map(i => i.id)).toEqual([2, 4, 3, 1]);
    });

    it('handles missing or invalid impactLevel values', () => {
      const issues = [
        { id: 1, impactLevel: 'HIGH' },
        { id: 2 }, // missing
        { id: 3, impactLevel: 'UNKNOWN_LEVEL' }, // invalid
        { id: 4, impactLevel: 'CRITICAL' },
      ];

      const result = sortIssues(issues, { sortBy: 'impactLevel' });

      // CRITICAL (4), HIGH (3), then missing/invalid (0)
      expect(result[0].id).toBe(4);
      expect(result[1].id).toBe(1);
      // The order of 2 and 3 might be stable or depend on the engine,
      // but both have rank 0 so they should be after 4 and 1.
      expect([2, 3]).toContain(result[2].id);
      expect([2, 3]).toContain(result[3].id);
    });

    it('sorts by affectedStudentsCount in descending order', () => {
      const issues = [
        { id: 1, affectedStudentsCount: 50 },
        { id: 2, affectedStudentsCount: 150 },
        { id: 3, affectedStudentsCount: 10 },
        { id: 4, affectedStudentsCount: 100 },
      ];

      const result = sortIssues(issues, { sortBy: 'affectedStudentsCount' });

      expect(result.map(i => i.id)).toEqual([2, 4, 1, 3]);
    });

    it('handles missing affectedStudentsCount values', () => {
      const issues = [
        { id: 1, affectedStudentsCount: 50 },
        { id: 2 }, // missing
        { id: 3, affectedStudentsCount: 10 },
      ];

      const result = sortIssues(issues, { sortBy: 'affectedStudentsCount' });

      // 50, 10, then missing (0)
      expect(result.map(i => i.id)).toEqual([1, 3, 2]);
    });

    it('returns a new array and does not mutate the original array when sorting', () => {
      const issues = [
        { id: 1, impactLevel: 'LOW' },
        { id: 2, impactLevel: 'HIGH' },
      ];

      const result = sortIssues(issues, { sortBy: 'impactLevel' });

      expect(result).not.toBe(issues);
      expect(issues.map(i => i.id)).toEqual([1, 2]); // original array is unchanged
    });

    it('handles empty arrays gracefully', () => {
      const result = sortIssues([], { sortBy: 'impactLevel' });
      expect(result).toEqual([]);
    });

    it('sorts by supportVotesCount descending using _count fallback', () => {
      const issues = [
        { id: 1, supportVotesCount: 3 },
        { id: 2, _count: { upvotes: 12 } },
        { id: 3, supportVotesCount: 7 },
      ];

      const result = sortIssues(issues, { sortBy: 'supportVotesCount' });
      expect(result.map((i) => i.id)).toEqual([2, 3, 1]);
    });

    it('sorts by createdAt newest first', () => {
      const issues = [
        { id: 1, createdAt: '2026-01-01T10:00:00Z' },
        { id: 2, createdAt: '2026-03-01T10:00:00Z' },
        { id: 3, createdAt: '2026-02-01T10:00:00Z' },
      ];

      const result = sortIssues(issues, { sortBy: 'createdAt' });
      expect(result.map((i) => i.id)).toEqual([2, 3, 1]);
    });
  });
});
