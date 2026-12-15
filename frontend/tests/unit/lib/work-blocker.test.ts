import { describe, expect, it } from 'vitest';
import {
  BLOCKER_CLEARED_ACTION,
  BLOCKER_SET_ACTION,
  getWorkBlockerMeta,
  isBlockerEligibleStatus,
  parseBlockerFromAuditLog,
  WORK_BLOCKER_OPTIONS,
} from '@/features/issues/utils/work-blocker';
import { SetIssueBlockerSchema, ShiftHandoffSchema } from '@/shared';

describe('work-blocker utilities and schemas', () => {
  it('exposes the 4 structured work blocker options', () => {
    expect(WORK_BLOCKER_OPTIONS.map((o) => o.reason)).toEqual([
      'WAITING_PARTS',
      'EXTERNAL_VENDOR',
      'ACCESS_LOCKED',
      'SAFETY_ISOLATION',
    ]);
    expect(getWorkBlockerMeta('WAITING_PARTS').label).toBe('Waiting for Spare Parts');
    expect(getWorkBlockerMeta('SAFETY_ISOLATION').label).toBe('Safety Isolation Required');
  });

  it('parses blocker info from audit log metadata and clears on cleared action', () => {
    const setLog = {
      action: BLOCKER_SET_ACTION,
      targetId: 'issue-1',
      createdAt: '2026-11-27T10:00:00.000Z',
      metadata: {
        reason: 'WAITING_PARTS',
        etaNote: '  Breaker arriving Tuesday 10 AM  ',
        setByName: 'Alex Tech',
      },
      actorId: 'tech-1',
      actor: { id: 'tech-1', name: 'Alex Tech' },
    };

    const parsed = parseBlockerFromAuditLog(setLog);
    expect(parsed).toEqual({
      reason: 'WAITING_PARTS',
      label: 'Waiting for Spare Parts',
      etaNote: 'Breaker arriving Tuesday 10 AM',
      setAt: '2026-11-27T10:00:00.000Z',
      setById: 'tech-1',
      setByName: 'Alex Tech',
    });

    expect(
      parseBlockerFromAuditLog({
        ...setLog,
        action: BLOCKER_CLEARED_ACTION,
      })
    ).toBeNull();
  });

  it('validates blocker eligibility only on active pre-verification statuses', () => {
    expect(isBlockerEligibleStatus('REPORTED')).toBe(true);
    expect(isBlockerEligibleStatus('ASSIGNED')).toBe(true);
    expect(isBlockerEligibleStatus('IN_PROGRESS')).toBe(true);
    expect(isBlockerEligibleStatus('VERIFICATION')).toBe(false);
    expect(isBlockerEligibleStatus('RESOLVED')).toBe(false);
    expect(isBlockerEligibleStatus('REJECTED')).toBe(false);
  });

  it('validates SetIssueBlockerSchema and ShiftHandoffSchema', () => {
    expect(
      SetIssueBlockerSchema.parse({ reason: 'ACCESS_LOCKED', etaNote: 'Key at 8 AM' })
    ).toEqual({ reason: 'ACCESS_LOCKED', etaNote: 'Key at 8 AM' });

    expect(() =>
      ShiftHandoffSchema.parse({ action: 'TRANSFER', targetStaffId: null })
    ).toThrow();

    expect(
      ShiftHandoffSchema.parse({
        action: 'RELEASE',
        handoffNote: 'Replaced fuse; needs load test.',
      }).action
    ).toBe('RELEASE');
  });
});
