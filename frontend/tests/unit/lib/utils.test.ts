import { describe, it, expect, vi, afterEach } from 'vitest';
import { cn, formatDate, parseUserAgent, formatRelativeTime } from '../../../src/lib/utils';

describe('utils.ts', () => {
  describe('cn', () => {
    it('merges class names correctly', () => {
      expect(cn('px-2 py-1', 'bg-red-500')).toBe('px-2 py-1 bg-red-500');
    });

    it('handles tailwind conflicts', () => {
      expect(cn('px-2 p-4')).toBe('p-4');
    });

    it('ignores falsy values', () => {
      expect(cn('px-2', false, null, undefined, 'py-1')).toBe('px-2 py-1');
    });
  });

  describe('formatDate', () => {
    it('formats a date object correctly with default options', () => {
      const date = new Date('2026-01-01T12:00:00Z');
      expect(formatDate(date)).toBe('Jan 1, 2026');
    });

    it('formats a date string correctly', () => {
      expect(formatDate('2026-01-01T12:00:00Z')).toBe('Jan 1, 2026');
    });

    it('formats a timestamp correctly', () => {
      const date = new Date('2026-01-01T12:00:00Z');
      expect(formatDate(date.getTime())).toBe('Jan 1, 2026');
    });

    it('returns empty string for invalid dates', () => {
      expect(formatDate('invalid-date')).toBe('');
    });

    it('uses custom options if provided', () => {
      const date = new Date('2026-01-01T12:00:00Z');
      expect(formatDate(date, { weekday: 'long' })).toMatch(/Thursday/);
    });
  });

  describe('parseUserAgent', () => {
    it('returns Unknown Device for null', () => {
      expect(parseUserAgent(null)).toBe('Unknown Device');
    });

    it('returns Unknown Device for undefined', () => {
      expect(parseUserAgent(undefined)).toBe('Unknown Device');
    });

    it('returns Unknown Device for empty string', () => {
      expect(parseUserAgent('')).toBe('Unknown Device');
    });

    it('detects Windows', () => {
      expect(parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36')).toBe('Windows');
    });

    it('detects macOS', () => {
      expect(parseUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.1 Safari/605.1.15')).toBe('macOS');
    });

    it('detects Linux', () => {
      expect(parseUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36')).toBe('Linux');
    });

    it('detects Android', () => {
      expect(parseUserAgent('Mozilla/5.0 (Linux; Android 10; SM-A205U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Mobile Safari/537.36')).toBe('Android');
    });

    it('detects iPhone', () => {
      expect(parseUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 14_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1')).toBe('iPhone');
    });

    it('returns Unknown Device for unrecognized user agents', () => {
      expect(parseUserAgent('My Custom Browser')).toBe('Unknown Device');
    });
  });

  describe('formatRelativeTime', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.clearAllTimers();
    });

    it('returns empty string for invalid dates', () => {
      expect(formatRelativeTime('invalid-date')).toBe('');
    });

    it('returns "Just now" for times less than 1 minute ago', () => {
      const now = new Date('2026-01-01T12:00:00Z');
      vi.useFakeTimers();
      vi.setSystemTime(now);

      const past = new Date('2026-01-01T11:59:30Z'); // 30 seconds ago
      expect(formatRelativeTime(past)).toBe('Just now');
    });

    it('returns minutes ago for times less than 1 hour ago', () => {
      const now = new Date('2026-01-01T12:00:00Z');
      vi.useFakeTimers();
      vi.setSystemTime(now);

      const past = new Date('2026-01-01T11:45:00Z'); // 15 minutes ago
      expect(formatRelativeTime(past)).toBe('15m ago');
    });

    it('returns hours ago for times less than 24 hours ago', () => {
      const now = new Date('2026-01-01T12:00:00Z');
      vi.useFakeTimers();
      vi.setSystemTime(now);

      const past = new Date('2026-01-01T08:00:00Z'); // 4 hours ago
      expect(formatRelativeTime(past)).toBe('4h ago');
    });

    it('returns "Yesterday" for times exactly 1 day ago (between 24h and 48h)', () => {
      const now = new Date('2026-01-02T12:00:00Z');
      vi.useFakeTimers();
      vi.setSystemTime(now);

      const past = new Date('2026-01-01T10:00:00Z'); // 26 hours ago
      expect(formatRelativeTime(past)).toBe('Yesterday');
    });

    it('returns days ago for times more than 48 hours ago', () => {
      const now = new Date('2026-01-05T12:00:00Z');
      vi.useFakeTimers();
      vi.setSystemTime(now);

      const past = new Date('2026-01-01T12:00:00Z'); // 4 days ago
      expect(formatRelativeTime(past)).toBe('4d ago');
    });
  });
});
