import { describe, expect, it } from 'vitest';
import {
  detectRecurringFaults,
  isPreventiveMaintenanceIssue,
  type DetectorIssueInput,
} from '@/features/preventive/utils/recurring-detector';

const NOW = new Date('2026-11-27T12:00:00.000Z');

const makeIssue = (overrides: Partial<DetectorIssueInput>): DetectorIssueInput => ({
  id: 'iss-1',
  title: 'Main Library AC stopped cooling',
  description: 'Warm air blowing from ceiling unit',
  category: 'ELECTRICITY',
  status: 'RESOLVED',
  priority: 'MEDIUM',
  location: 'Main Library 3rd Floor',
  assignedDepartmentId: 'dept-elec',
  assignedDepartment: { id: 'dept-elec', name: 'Electrical' },
  createdAt: new Date(NOW.getTime() - 3 * 24 * 60 * 60 * 1000),
  ...overrides,
});

describe('recurring-detector', () => {
  it('groups repeated faults at the same location and scores severity accurately', () => {
    const issues: DetectorIssueInput[] = [
      makeIssue({ id: 'i1', title: 'Main Library AC not cooling', createdAt: new Date(NOW.getTime() - 1 * 86_400_000) }),
      makeIssue({ id: 'i2', title: 'AC leaking water in study wing', location: 'Main Library 3rd Floor', status: 'IN_PROGRESS', createdAt: new Date(NOW.getTime() - 5 * 86_400_000) }),
      makeIssue({ id: 'i3', title: 'Third floor AC unit fault', location: 'Main Library Floor 3rd', priority: 'HIGH', createdAt: new Date(NOW.getTime() - 10 * 86_400_000) }),
      makeIssue({ id: 'i4', title: 'AC compressor keeps tripping', location: 'Main Library 3rd Floor', createdAt: new Date(NOW.getTime() - 15 * 86_400_000) }),
    ];

    const alerts = detectRecurringFaults(issues, { now: NOW, windowDays: 30 });
    expect(alerts).toHaveLength(1);
    expect(alerts[0].occurrences).toBe(4);
    expect(alerts[0].severity).toBe('CRITICAL_PATTERN');
    expect(alerts[0].suggestedIntervalDays).toBe(14);
    expect(alerts[0].resolvedCount).toBe(3);
    expect(alerts[0].openCount).toBe(1);
    expect(alerts[0].assetLabel).toBe('AC Unit');
    expect(alerts[0].fingerprintKey).toContain('ELECTRICITY::');
  });

  it('clusters nearby GPS coordinates even when free-text locations differ slightly', () => {
    const issues: DetectorIssueInput[] = [
      makeIssue({
        id: 'g1',
        title: 'Gate 3 streetlight flickering off',
        description: 'Lamp turns off every night',
        location: 'North Gate Walkway',
        latitude: 9.035,
        longitude: 38.761,
      }),
      makeIssue({
        id: 'g2',
        title: 'Streetlight tripped at entrance',
        description: 'Dark around security post',
        location: 'Gate 3 Road',
        latitude: 9.0351,
        longitude: 38.7611,
      }),
    ];

    const alerts = detectRecurringFaults(issues, { now: NOW, windowDays: 30 });
    expect(alerts).toHaveLength(1);
    expect(alerts[0].occurrences).toBe(2);
    expect(alerts[0].severity).toBe('CHRONIC'); // 2 reports both RESOLVED -> recurring after fix!
    expect(alerts[0].assetLabel).toBe('Streetlight');
  });

  it('separates unrelated asset symptoms in the same building and ignores [PM]/REJECTED/stale issues', () => {
    const issues: DetectorIssueInput[] = [
      makeIssue({ id: 'a1', title: 'Classroom projector no signal', location: 'Science Building Room 101', category: 'CLASSROOM' }),
      makeIssue({ id: 'a2', title: 'Broken door lock on classroom', location: 'Science Building Room 101', category: 'CLASSROOM' }),
      makeIssue({ id: 'pm1', title: '[PM] Projector inspection — Science Building Room 101', location: 'Science Building Room 101', category: 'CLASSROOM' }),
      makeIssue({ id: 'rej', title: 'Projector flickering again', location: 'Science Building Room 101', category: 'CLASSROOM', status: 'REJECTED' }),
      makeIssue({ id: 'old', title: 'Projector bulb dim', location: 'Science Building Room 101', category: 'CLASSROOM', createdAt: new Date(NOW.getTime() - 45 * 86_400_000) }),
    ];

    const alerts = detectRecurringFaults(issues, { now: NOW, windowDays: 30 });
    expect(alerts).toHaveLength(0);
    expect(isPreventiveMaintenanceIssue('[PM] Generator check')).toBe(true);
    expect(isPreventiveMaintenanceIssue('Generator check')).toBe(false);
  });
});
