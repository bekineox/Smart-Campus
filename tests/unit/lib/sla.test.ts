import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getSlaInfo } from '@/lib/sla';

describe('getSlaInfo', () => {
  const MOCK_DATE = new Date('2024-01-01T12:00:00.000Z');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(MOCK_DATE);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Priority SLA Target Assignment', () => {
    it('assigns 4 hours for CRITICAL priority', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt: MOCK_DATE,
      });
      expect(result.targetLabel).toBe('4h');
      // 12:00 + 4 hours = 16:00
      expect(result.dueAt.getTime()).toBe(MOCK_DATE.getTime() + 4 * 60 * 60 * 1000);
    });

    it('assigns 24 hours (1 day) for HIGH priority', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'HIGH',
        createdAt: MOCK_DATE,
      });
      expect(result.targetLabel).toBe('1 day');
      expect(result.dueAt.getTime()).toBe(MOCK_DATE.getTime() + 24 * 60 * 60 * 1000);
    });

    it('assigns 72 hours (3 days) for MEDIUM priority', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'MEDIUM',
        createdAt: MOCK_DATE,
      });
      expect(result.targetLabel).toBe('3 days');
      expect(result.dueAt.getTime()).toBe(MOCK_DATE.getTime() + 72 * 60 * 60 * 1000);
    });

    it('assigns 168 hours (7 days) for LOW priority', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'LOW',
        createdAt: MOCK_DATE,
      });
      expect(result.targetLabel).toBe('7 days');
      expect(result.dueAt.getTime()).toBe(MOCK_DATE.getTime() + 168 * 60 * 60 * 1000);
    });

    it('defaults to MEDIUM priority (72 hours) if none provided', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        createdAt: MOCK_DATE,
      });
      expect(result.targetLabel).toBe('3 days');
    });

    it('defaults to MEDIUM priority (72 hours) for unknown priority', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'UNKNOWN_PRIORITY',
        createdAt: MOCK_DATE,
      });
      expect(result.targetLabel).toBe('3 days');
    });
  });

  describe('Status Overrides', () => {
    it('handles RESOLVED status correctly', () => {
      const result = getSlaInfo({
        status: 'RESOLVED',
        priority: 'HIGH',
        createdAt: MOCK_DATE,
      });
      expect(result.state).toBe('resolved');
      expect(result.statusText).toBe('Resolved');
      expect(result.detailText).toBe('Target was 1 day from report time.');
      expect(result.progressPercent).toBe(100);
    });

    it('handles REJECTED status correctly', () => {
      const result = getSlaInfo({
        status: 'REJECTED',
        createdAt: MOCK_DATE,
      });
      expect(result.state).toBe('rejected');
      expect(result.statusText).toBe('Closed as rejected');
      expect(result.detailText).toBe('This report is no longer in the resolution SLA queue.');
      expect(result.progressPercent).toBe(100);
    });

    it('handles VERIFICATION status correctly', () => {
      const result = getSlaInfo({
        status: 'VERIFICATION',
        priority: 'CRITICAL',
        createdAt: MOCK_DATE,
      });
      expect(result.state).toBe('verification');
      expect(result.statusText).toBe('Awaiting student verification');
      expect(result.detailText).toContain('Department marked it fixed. Please verify before');
      // For a new issue at MOCK_DATE, elapsed is 0, total is 4h. progressPercent min is 8
      expect(result.progressPercent).toBe(8);
    });
  });

  describe('Time-based State Calculation', () => {
    it('marks issue as on-track when newly created', () => {
      const result = getSlaInfo({
        status: 'IN_PROGRESS',
        priority: 'MEDIUM',
        createdAt: MOCK_DATE,
      });
      expect(result.state).toBe('on-track');
      expect(result.statusText).toBe('On track');
      expect(result.detailText).toContain('3 days remaining');
    });

    it('calculates due-soon when less than 25% time remains', () => {
      // 10 hours total SLA
      const createdAt = new Date(MOCK_DATE.getTime() - 8 * 60 * 60 * 1000); // Created 8 hours ago
      // But we can only control priority, not target hours directly. Let's use CRITICAL (4 hours)
      const criticalCreated = new Date(MOCK_DATE.getTime() - 3.5 * 60 * 60 * 1000); // 3.5 hours ago, 0.5 hours remaining

      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt: criticalCreated,
      });

      expect(result.state).toBe('due-soon');
      expect(result.statusText).toBe('Due soon');
      expect(result.progressPercent).toBe(88); // 3.5 / 4 = 87.5 => 88
    });

    it('marks issue as overdue when time has passed', () => {
      const created = new Date(MOCK_DATE.getTime() - 5 * 60 * 60 * 1000); // 5 hours ago
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL', // 4 hours SLA
        createdAt: created,
      });

      expect(result.state).toBe('overdue');
      expect(result.statusText).toBe('SLA overdue');
      expect(result.detailText).toContain('1h ago');
      expect(result.progressPercent).toBe(100);
    });

    it('calculates progressPercent correctly within bounds', () => {
      // 50% elapsed
      const created = new Date(MOCK_DATE.getTime() - 2 * 60 * 60 * 1000); // 2 hours ago
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL', // 4 hours SLA
        createdAt: created,
      });

      expect(result.progressPercent).toBe(50);
    });

    it('handles negative elapsed time (createdAt in future) gracefully', () => {
      const created = new Date(MOCK_DATE.getTime() + 1 * 60 * 60 * 1000); // 1 hour in future
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt: created,
      });

      expect(result.progressPercent).toBe(8); // Min bound is 8
    });

    it('accepts string dates', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt: MOCK_DATE.toISOString(),
      });
      expect(result.state).toBe('on-track');
    });
  });
});
