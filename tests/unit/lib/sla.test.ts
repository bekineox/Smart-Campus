import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSlaInfo } from '@/features/issues/utils/sla';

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
      expect(result.dueAt.getTime()).toBe(
        MOCK_DATE.getTime() + 4 * 60 * 60 * 1000
      );
    });

    it('assigns 24 hours (1 day) for HIGH priority', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'HIGH',
        createdAt: MOCK_DATE,
      });

      expect(result.targetLabel).toBe('1 day');
      expect(result.dueAt.getTime()).toBe(
        MOCK_DATE.getTime() + 24 * 60 * 60 * 1000
      );
    });

    it('assigns 72 hours (3 days) for MEDIUM priority', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'MEDIUM',
        createdAt: MOCK_DATE,
      });

      expect(result.targetLabel).toBe('3 days');
      expect(result.dueAt.getTime()).toBe(
        MOCK_DATE.getTime() + 72 * 60 * 60 * 1000
      );
    });

    it('assigns 168 hours (7 days) for LOW priority', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'LOW',
        createdAt: MOCK_DATE,
      });

      expect(result.targetLabel).toBe('7 days');
      expect(result.dueAt.getTime()).toBe(
        MOCK_DATE.getTime() + 168 * 60 * 60 * 1000
      );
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
      expect(result.progressPercent).toBe(100);
      expect(result.statusText).toBe('Resolved');
      expect(result.detailText).toBe('Target was 1 day from report time.');
    });

    it('handles REJECTED status correctly', () => {
      const result = getSlaInfo({
        status: 'REJECTED',
        createdAt: MOCK_DATE,
      });

      expect(result.state).toBe('rejected');
      expect(result.progressPercent).toBe(100);
      expect(result.statusText).toBe('Closed as rejected');
      expect(result.detailText).toBe(
        'This report is no longer in the resolution SLA queue.'
      );
    });

    it('handles VERIFICATION status for a newly created issue', () => {
      const result = getSlaInfo({
        status: 'VERIFICATION',
        priority: 'CRITICAL',
        createdAt: MOCK_DATE,
      });

      expect(result.state).toBe('verification');
      expect(result.statusText).toBe('Awaiting student verification');
      expect(result.detailText).toContain(
        'Department marked it fixed. Please verify before'
      );
      expect(result.progressPercent).toBe(8);
    });

    it('handles VERIFICATION status for an issue created 24 hours ago', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() - 24 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'VERIFICATION',
        createdAt,
      });

      expect(result.state).toBe('verification');
      expect(result.statusText).toBe('Awaiting student verification');
      expect(result.progressPercent).toBe(Math.round((100 * 24) / 72));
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

    it('returns on-track when more than 25% time remains', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() - 10 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'HIGH',
        createdAt,
      });

      expect(result.state).toBe('on-track');
      expect(result.statusText).toBe('On track');
      expect(result.detailText).toContain('14h remaining');
      expect(result.progressPercent).toBe(Math.round((100 * 10) / 24));
    });

    it('returns due-soon when 25% or less time remains', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() - 20 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'HIGH',
        createdAt,
      });

      expect(result.state).toBe('due-soon');
      expect(result.statusText).toBe('Due soon');
      expect(result.detailText).toContain('4h remaining');
      expect(result.progressPercent).toBe(Math.round((100 * 20) / 24));
    });

    it('calculates due-soon correctly for CRITICAL priority', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() - 3.5 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt,
      });

      expect(result.state).toBe('due-soon');
      expect(result.statusText).toBe('Due soon');
      expect(result.progressPercent).toBe(88);
    });

    it('returns overdue when time has expired', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() - 4 * 24 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'OPEN',
        createdAt,
      });

      expect(result.state).toBe('overdue');
      expect(result.progressPercent).toBe(100);
      expect(result.statusText).toBe('SLA overdue');
      expect(result.detailText).toContain('1 day ago');
    });

    it('marks issue as overdue when priority SLA has passed', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() - 5 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt,
      });

      expect(result.state).toBe('overdue');
      expect(result.statusText).toBe('SLA overdue');
      expect(result.detailText).toContain('1h ago');
      expect(result.progressPercent).toBe(100);
    });

    it('calculates progressPercent correctly within bounds', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() - 2 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt,
      });

      expect(result.progressPercent).toBe(50);
    });
  });

  describe('Progress Clamping', () => {
    it('clamps minimum progress to 8%', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        createdAt: MOCK_DATE,
      });

      expect(result.progressPercent).toBe(8);
    });

    it('clamps maximum progress to 100% for active statuses', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() - 10 * 24 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'OPEN',
        createdAt,
      });

      expect(result.progressPercent).toBe(100);
    });

    it('handles negative elapsed time gracefully', () => {
      const createdAt = new Date(
        MOCK_DATE.getTime() + 1 * 60 * 60 * 1000
      );

      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt,
      });

      expect(result.progressPercent).toBe(8);
    });
  });

  describe('Input Handling', () => {
    it('accepts string dates', () => {
      const result = getSlaInfo({
        status: 'OPEN',
        priority: 'CRITICAL',
        createdAt: MOCK_DATE.toISOString(),
      });

      expect(result.state).toBe('on-track');
    });
  });

  describe('Custom Campus SLA Policy Targets', () => {
    it('applies configured custom SLA target hours instead of hardcoded defaults', () => {
      const createdAt = new Date(MOCK_DATE.getTime() - 3 * 60 * 60 * 1000);
      // Default CRITICAL (4h) is still on-track/due-soon; custom CRITICAL (2h) is overdue
      const defaultResult = getSlaInfo({ status: 'ASSIGNED', priority: 'CRITICAL', createdAt });
      expect(defaultResult.state).toBe('due-soon');

      const customResult = getSlaInfo(
        { status: 'ASSIGNED', priority: 'CRITICAL', createdAt },
        { CRITICAL: 2, HIGH: 12 }
      );
      expect(customResult.targetLabel).toBe('2h');
      expect(customResult.state).toBe('overdue');
    });
  });
});
