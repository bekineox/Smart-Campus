import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';

describe('utils', () => {
  describe('cn', () => {
    it('merges tailwind classes correctly', () => {
      expect(cn('p-4', 'p-8')).toBe('p-8');
      expect(cn('bg-red-500', 'hover:bg-red-600')).toBe('bg-red-500 hover:bg-red-600');
    });

    it('handles conditional classes', () => {
      expect(cn('p-4', true && 'm-4', false && 'text-red-500')).toBe('p-4 m-4');
    });
  });

  describe('formatDate', () => {
    it('formats string date with default options', () => {
      // Because date formats depend on timezone, we look for expected components
      expect(formatDate('2024-01-01T00:00:00Z')).toContain('2024');
    });

    it('formats Date object', () => {
      expect(formatDate(new Date('2024-01-01T00:00:00Z'))).toContain('2024');
    });

    it('formats numeric timestamp', () => {
      const timestamp = new Date('2024-01-01T00:00:00Z').getTime();
      expect(formatDate(timestamp)).toContain('2024');
    });

    it('returns empty string for invalid date', () => {
      expect(formatDate('invalid-date')).toBe('');
    });

    it('uses custom formatting options', () => {
      const result = formatDate('2024-01-01T00:00:00Z', { year: '2-digit' });
      expect(result).toContain('24');
      expect(result).not.toContain('2024'); // Should only have 2 digit year
    });
  });

  describe('formatRelativeTime', () => {
    beforeEach(() => {
      // Mock the current time to be 2024-01-01T12:00:00Z for deterministic tests
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-01T12:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('returns "Just now" for times under 1 minute', () => {
      const thirtySecondsAgo = new Date('2024-01-01T11:59:30Z');
      expect(formatRelativeTime(thirtySecondsAgo)).toBe('Just now');
    });

    it('returns minutes ago for times under 60 minutes', () => {
      const fortyFiveMinutesAgo = new Date('2024-01-01T11:15:00Z');
      expect(formatRelativeTime(fortyFiveMinutesAgo)).toBe('45m ago');
    });

    it('returns hours ago for times under 24 hours', () => {
      const fiveHoursAgo = new Date('2024-01-01T07:00:00Z');
      expect(formatRelativeTime(fiveHoursAgo)).toBe('5h ago');
    });

    it('returns "Yesterday" for exactly 1 day ago', () => {
      const oneDayAgo = new Date('2023-12-31T12:00:00Z');
      expect(formatRelativeTime(oneDayAgo)).toBe('Yesterday');
    });

    it('returns "Yesterday" for 1 day and some hours ago, but diffDays is exactly 1', () => {
      // 36 hours ago -> diffMins = 36 * 60 = 2160 -> diffHours = 36 -> diffDays = 1
      const thirtySixHoursAgo = new Date('2023-12-31T00:00:00Z');
      expect(formatRelativeTime(thirtySixHoursAgo)).toBe('Yesterday');
    });

    it('returns days ago for times more than 1 day ago (diffDays >= 2)', () => {
      // 48 hours ago -> diffDays = 2
      const twoDaysAgo = new Date('2023-12-30T12:00:00Z');
      expect(formatRelativeTime(twoDaysAgo)).toBe('2d ago');

      const fiveDaysAgo = new Date('2023-12-27T12:00:00Z');
      expect(formatRelativeTime(fiveDaysAgo)).toBe('5d ago');
    });

    it('returns empty string for invalid dates', () => {
      expect(formatRelativeTime('invalid-date')).toBe('');
      expect(formatRelativeTime(NaN)).toBe('');
    });

    it('returns "Just now" for dates in the future', () => {
      const fiveMinutesInFuture = new Date('2024-01-01T12:05:00Z');
      expect(formatRelativeTime(fiveMinutesInFuture)).toBe('Just now');
    });
  });
});
