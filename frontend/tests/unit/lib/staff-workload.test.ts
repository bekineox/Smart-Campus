import { describe, it, expect } from 'vitest';
import {
  buildBalancedAssignments,
  formatTechnicianOptionLabel,
  getAvailabilityLabel,
  getLoadLevel,
  pickLeastBusyTechnician,
  type StaffWorkloadMember,
} from '@/features/departments/utils/staff-workload';

const makeMember = (overrides: Partial<StaffWorkloadMember>): StaffWorkloadMember => ({
  id: 'u-1',
  name: 'Dawit T.',
  email: 'dawit@campus.edu',
  availability: 'AVAILABLE',
  specialty: null,
  activeCount: 1,
  overdueCount: 0,
  loadLevel: 'available',
  ...overrides,
});

describe('staff-workload utilities', () => {
  it('computes load levels cleanly', () => {
    expect(getLoadLevel(0)).toBe('available');
    expect(getLoadLevel(2)).toBe('available');
    expect(getLoadLevel(3)).toBe('moderate');
    expect(getLoadLevel(4)).toBe('moderate');
    expect(getLoadLevel(5)).toBe('heavy');
  });

  it('formats option labels with active counts, overdue counts, availability, and specialty', () => {
    expect(
      formatTechnicianOptionLabel(
        makeMember({ name: 'Sara M.', activeCount: 5, overdueCount: 1, loadLevel: 'heavy' })
      )
    ).toBe('Sara M. · 5 active, 1 overdue · Heavy load');

    expect(
      formatTechnicianOptionLabel(
        makeMember({
          name: 'Dawit T.',
          activeCount: 1,
          overdueCount: 0,
          availability: 'AVAILABLE',
          specialty: 'Generators',
        })
      )
    ).toBe('Dawit T. · 1 active · Available · Generators');

    expect(getAvailabilityLabel('ON_SITE')).toBe('On Site');
    expect(getAvailabilityLabel('OFF_DUTY')).toBe('Off Shift');
  });

  it('picks least busy available technician and excludes OFF_DUTY', () => {
    const members = [
      makeMember({ id: 'off', name: 'Abel', activeCount: 0, availability: 'OFF_DUTY' }),
      makeMember({ id: 'onsite', name: 'Beka', activeCount: 0, availability: 'ON_SITE' }),
      makeMember({ id: 'busy', name: 'Caleb', activeCount: 3, overdueCount: 1, availability: 'AVAILABLE' }),
      makeMember({ id: 'best', name: 'Dawit', activeCount: 1, overdueCount: 0, availability: 'AVAILABLE' }),
    ];

    expect(pickLeastBusyTechnician(members)?.id).toBe('best');
    expect(pickLeastBusyTechnician([members[0]])).toBeNull();
  });

  it('builds round-robin balanced assignments without using OFF_DUTY staff', () => {
    const members = [
      makeMember({ id: 'off', name: 'Abel', activeCount: 0, availability: 'OFF_DUTY' }),
      makeMember({ id: 'd1', name: 'Dawit', activeCount: 1, overdueCount: 0, availability: 'AVAILABLE' }),
      makeMember({ id: 's1', name: 'Sara', activeCount: 2, overdueCount: 0, availability: 'AVAILABLE' }),
    ];

    const plan = buildBalancedAssignments(['iss-1', 'iss-2', 'iss-3'], members);
    expect(plan).toEqual([
      { issueId: 'iss-1', staffId: 'd1', staffName: 'Dawit' },
      { issueId: 'iss-2', staffId: 'd1', staffName: 'Dawit' },
      { issueId: 'iss-3', staffId: 's1', staffName: 'Sara' },
    ]);
  });
});
