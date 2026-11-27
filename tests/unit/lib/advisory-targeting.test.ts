import { describe, expect, it } from 'vitest';
import {
  buildAdvisoryRecipientWhere,
  deriveAdvisoryTitle,
  formatNotificationPrefix,
  isAdvisoryVisibleToViewer,
} from '@/features/notifications/utils/advisory-targeting';

describe('advisory-targeting helpers', () => {
  it('builds active-user recipient filters for every audience type', () => {
    expect(buildAdvisoryRecipientWhere('ALL')).toEqual({ isActive: true });
    expect(buildAdvisoryRecipientWhere('STUDENTS')).toEqual({ isActive: true, role: 'STUDENT' });
    expect(buildAdvisoryRecipientWhere('STAFF')).toEqual({ isActive: true, role: 'STAFF' });
    expect(buildAdvisoryRecipientWhere('MANAGERS')).toEqual({
      isActive: true,
      role: 'STAFF',
      isManager: true,
    });
    expect(buildAdvisoryRecipientWhere('DEPARTMENT', 'dept-elec')).toEqual({
      isActive: true,
      role: 'STAFF',
      departmentId: 'dept-elec',
    });
  });

  it('enforces pinned, active, expiry, and audience rules for banner visibility', () => {
    const now = new Date('2026-11-27T12:00:00.000Z');
    const student = { role: 'STUDENT' };
    const technician = { role: 'STAFF', isManager: false, departmentId: 'dept-elec' };
    const manager = { role: 'STAFF', isManager: true, departmentId: 'dept-plumb' };
    const admin = { role: 'ADMIN' };

    expect(
      isAdvisoryVisibleToViewer(
        { audience: 'ALL', pinBanner: false, isActive: true, expiresAt: null },
        student,
        now
      )
    ).toBe(false);

    expect(
      isAdvisoryVisibleToViewer(
        {
          audience: 'ALL',
          pinBanner: true,
          isActive: true,
          expiresAt: '2026-11-27T11:00:00.000Z',
        },
        student,
        now
      )
    ).toBe(false);

    expect(
      isAdvisoryVisibleToViewer(
        {
          audience: 'DEPARTMENT',
          departmentId: 'dept-elec',
          pinBanner: true,
          isActive: true,
          expiresAt: '2026-11-27T18:00:00.000Z',
        },
        technician,
        now
      )
    ).toBe(true);

    expect(
      isAdvisoryVisibleToViewer(
        {
          audience: 'DEPARTMENT',
          departmentId: 'dept-elec',
          pinBanner: true,
          isActive: true,
        },
        manager,
        now
      )
    ).toBe(false);

    expect(
      isAdvisoryVisibleToViewer(
        { audience: 'MANAGERS', pinBanner: true, isActive: true },
        technician,
        now
      )
    ).toBe(false);

    expect(
      isAdvisoryVisibleToViewer(
        { audience: 'MANAGERS', pinBanner: true, isActive: true },
        manager,
        now
      )
    ).toBe(true);

    expect(
      isAdvisoryVisibleToViewer(
        { audience: 'STUDENTS', pinBanner: true, isActive: true },
        admin,
        now
      )
    ).toBe(true);
  });

  it('derives sensible default titles and notification prefixes', () => {
    expect(deriveAdvisoryTitle('', 'EMERGENCY')).toBe('Campus Outage Alert');
    expect(deriveAdvisoryTitle('Main Library AC Off', 'MAINTENANCE')).toBe('Main Library AC Off');
    expect(formatNotificationPrefix('EMERGENCY', 'Power Outage')).toBe('[OUTAGE] Power Outage: ');
    expect(formatNotificationPrefix('MAINTENANCE', 'HVAC Check')).toBe(
      '[MAINTENANCE] HVAC Check: '
    );
    expect(formatNotificationPrefix('INFO', 'Reminder')).toBe('');
  });
});
