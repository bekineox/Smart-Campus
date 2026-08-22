import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSlaInfo } from '@/lib/sla';

describe('getSlaInfo', () => {
  const MOCK_TIME = new Date('2024-01-01T12:00:00Z');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(MOCK_TIME);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('priorities and targets', () => {
    it('defaults to MEDIUM priority (72h) if none provided', () => {
      const issue = {
        status: 'OPEN',
        createdAt: MOCK_TIME,
      };
      const result = getSlaInfo(issue);
      expect(result.targetLabel).toBe('3 days');
    });

    it('uses CRITICAL priority (4h)', () => {
      const issue = {
        priority: 'CRITICAL',
        status: 'OPEN',
        createdAt: MOCK_TIME,
      };
      const result = getSlaInfo(issue);
      expect(result.targetLabel).toBe('4h');
    });

    it('uses HIGH priority (24h)', () => {
      const issue = {
        priority: 'HIGH',
        status: 'OPEN',
        createdAt: MOCK_TIME,
      };
      const result = getSlaInfo(issue);
      expect(result.targetLabel).toBe('1 day');
    });

    it('uses LOW priority (168h)', () => {
      const issue = {
        priority: 'LOW',
        status: 'OPEN',
        createdAt: MOCK_TIME,
      };
      const result = getSlaInfo(issue);
      expect(result.targetLabel).toBe('7 days');
    });
  });

  describe('explicit statuses', () => {
    it('returns resolved state for RESOLVED status', () => {
      const issue = {
        priority: 'HIGH',
        status: 'RESOLVED',
        createdAt: MOCK_TIME,
      };
      const result = getSlaInfo(issue);
      expect(result.state).toBe('resolved');
      expect(result.progressPercent).toBe(100);
      expect(result.statusText).toBe('Resolved');
    });

    it('returns rejected state for REJECTED status', () => {
      const issue = {
        status: 'REJECTED',
        createdAt: MOCK_TIME,
      };
      const result = getSlaInfo(issue);
      expect(result.state).toBe('rejected');
      expect(result.progressPercent).toBe(100);
      expect(result.statusText).toBe('Closed as rejected');
    });

    it('returns verification state for VERIFICATION status', () => {
      const issue = {
        status: 'VERIFICATION',
        createdAt: new Date(MOCK_TIME.getTime() - 24 * 60 * 60 * 1000),
      };
      const result = getSlaInfo(issue);
      expect(result.state).toBe('verification');
      expect(result.statusText).toBe('Awaiting student verification');
      expect(result.progressPercent).toBe(Math.round(100 * 24 / 72));
    });
  });

  describe('time-based states', () => {
    it('returns overdue when time has expired', () => {
      const issue = {
        status: 'OPEN',
        createdAt: new Date(MOCK_TIME.getTime() - 4 * 24 * 60 * 60 * 1000),
      };
      const result = getSlaInfo(issue);
      expect(result.state).toBe('overdue');
      expect(result.progressPercent).toBe(100);
      expect(result.statusText).toBe('SLA overdue');
      expect(result.detailText).toContain('1 day ago');
    });

    it('returns due-soon when 25% or less time remains', () => {
      const issue = {
        priority: 'HIGH',
        status: 'OPEN',
        createdAt: new Date(MOCK_TIME.getTime() - 20 * 60 * 60 * 1000),
      };
      const result = getSlaInfo(issue);
      expect(result.state).toBe('due-soon');
      expect(result.statusText).toBe('Due soon');
      expect(result.detailText).toContain('4h remaining');
      expect(result.progressPercent).toBe(Math.round(100 * 20 / 24));
    });

    it('returns on-track when more than 25% time remains', () => {
      const issue = {
        priority: 'HIGH',
        status: 'OPEN',
        createdAt: new Date(MOCK_TIME.getTime() - 10 * 60 * 60 * 1000),
      };
      const result = getSlaInfo(issue);
      expect(result.state).toBe('on-track');
      expect(result.statusText).toBe('On track');
      expect(result.detailText).toContain('14h remaining');
      expect(result.progressPercent).toBe(Math.round(100 * 10 / 24));
    });
  });

  describe('progress clamping', () => {
    it('clamps minimum progress to 8%', () => {
      const issue = {
        status: 'OPEN',
        createdAt: MOCK_TIME,
      };
      const result = getSlaInfo(issue);
      expect(result.progressPercent).toBe(8);
    });

    it('clamps maximum progress to 100% for active statuses', () => {
      const issue = {
        status: 'OPEN',
        createdAt: new Date(MOCK_TIME.getTime() - 10 * 24 * 60 * 60 * 1000),
      };
      const result = getSlaInfo(issue);
      expect(result.progressPercent).toBe(100);
    });
  });
});
