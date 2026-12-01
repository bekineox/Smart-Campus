import type { StaffAvailability } from '@/shared';

export type LoadLevel = 'available' | 'moderate' | 'heavy';

export interface StaffWorkloadMember {
  id: string;
  name: string;
  email: string;
  isManager?: boolean;
  availability: StaffAvailability;
  specialty?: string | null;
  activeCount: number;
  overdueCount: number;
  loadLevel: LoadLevel;
}

export function getLoadLevel(activeCount: number): LoadLevel {
  if (activeCount <= 2) return 'available';
  if (activeCount <= 4) return 'moderate';
  return 'heavy';
}

export function getAvailabilityLabel(availability: StaffAvailability | string | undefined): string {
  switch (availability) {
    case 'ON_SITE':
      return 'On Site';
    case 'OFF_DUTY':
      return 'Off Shift';
    default:
      return 'Available';
  }
}

export function formatTechnicianOptionLabel(member: StaffWorkloadMember): string {
  const loadText =
    member.overdueCount > 0
      ? `${member.activeCount} active, ${member.overdueCount} overdue`
      : `${member.activeCount} active`;
  const availText =
    member.availability === 'AVAILABLE' && member.loadLevel === 'heavy'
      ? 'Heavy load'
      : getAvailabilityLabel(member.availability);
  const specialty = member.specialty?.trim() ? ` · ${member.specialty.trim()}` : '';
  return `${member.name} · ${loadText} · ${availText}${specialty}`;
}

/**
 * Recommend the best technician based on availability (never OFF_DUTY),
 * prioritizing AVAILABLE over ON_SITE and fewest active/overdue issues.
 */
export function pickLeastBusyTechnician<T extends StaffWorkloadMember>(
  staff: T[],
): T | null {
  const eligible = staff.filter((member) => member.availability !== 'OFF_DUTY');
  if (eligible.length === 0) return null;

  const sorted = [...eligible].sort((a, b) => {
    const availRankA = a.availability === 'AVAILABLE' ? 0 : 1;
    const availRankB = b.availability === 'AVAILABLE' ? 0 : 1;
    if (availRankA !== availRankB) return availRankA - availRankB;
    if (a.overdueCount !== b.overdueCount) return a.overdueCount - b.overdueCount;
    if (a.activeCount !== b.activeCount) return a.activeCount - b.activeCount;
    return a.name.localeCompare(b.name);
  });

  return sorted[0] ?? null;
}

/**
 * Distribute issueIds round-robin across AVAILABLE technicians first
 * (falling back to ON_SITE if zero are AVAILABLE), tracking simulated load
 * so assignments balance fairly across the team.
 */
export function buildBalancedAssignments(
  issueIds: string[],
  staff: StaffWorkloadMember[],
): Array<{ issueId: string; staffId: string; staffName: string }> {
  const available = staff.filter((m) => m.availability === 'AVAILABLE');
  const pool =
    available.length > 0
      ? available
      : staff.filter((m) => m.availability !== 'OFF_DUTY');

  if (pool.length === 0 || issueIds.length === 0) return [];

  const working = pool.map((m) => ({ ...m }));
  const plan: Array<{ issueId: string; staffId: string; staffName: string }> = [];

  for (const issueId of issueIds) {
    working.sort((a, b) => {
      if (a.overdueCount !== b.overdueCount) return a.overdueCount - b.overdueCount;
      if (a.activeCount !== b.activeCount) return a.activeCount - b.activeCount;
      return a.name.localeCompare(b.name);
    });
    const chosen = working[0];
    plan.push({ issueId, staffId: chosen.id, staffName: chosen.name });
    chosen.activeCount += 1;
  }

  return plan;
}
