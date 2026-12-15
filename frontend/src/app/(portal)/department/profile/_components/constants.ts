import type { IssueStatus, Priority, StaffAvailability } from '@smart-campus/shared';

export type ProfileIssue = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: IssueStatus;
  priority: Priority;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  authorId: string;
  assignedDepartmentId?: string | null;
  assignedStaffId?: string | null;
  afterImageUrl?: string | null;
  rating?: number | null;
  resolutionFeedback?: string | null;
  affectedStudentsCount?: number;
  supportVotesCount?: number;
  createdAt: string | Date;
  updatedAt: string | Date;
  assignedDepartment?: { name: string } | null;
  upvotes?: { id: string }[];
  hasUpvoted?: boolean;
  _count?: { upvotes: number };
};

export interface StaffIssue {
  id: string;
  title: string;
  category: string;
  status: string;
  location: string;
  assignedStaffId?: string | null;
  createdAt: string;
  updatedAt: string;
}

// Status config mapping for issues list
export const statusConfig: Record<string, { label: string; class: string; dot: string }> = {
  REPORTED: { label: 'Reported', class: 'bg-[var(--color-status-open)] text-[var(--color-status-open-fg)] border-[var(--color-status-open-fg)]/20', dot: 'bg-[var(--color-status-open-fg)]' },
  ASSIGNED: { label: 'Assigned', class: 'bg-[var(--color-status-assigned)] text-[var(--color-status-assigned-fg)] border-[var(--color-status-assigned-fg)]/20', dot: 'bg-[var(--color-status-assigned-fg)]' },
  IN_PROGRESS: { label: 'In Progress', class: 'bg-[var(--color-status-progress)] text-[var(--color-status-progress-fg)] border-[var(--color-status-progress-fg)]/20', dot: 'bg-[var(--color-status-progress-fg)]' },
  VERIFICATION: { label: 'Verification', class: 'bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)] border-[var(--color-status-verification-fg)]/20', dot: 'bg-[var(--color-status-verification-fg)]' },
  RESOLVED: { label: 'Resolved', class: 'bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)] border-[var(--color-status-resolved-fg)]/20', dot: 'bg-[var(--color-status-resolved-fg)]' },
  REJECTED: { label: 'Rejected', class: 'bg-[var(--color-status-critical)] text-[var(--color-status-critical-fg)] border-[var(--color-status-critical-fg)]/20', dot: 'bg-[var(--color-status-critical-fg)]' },
};

export const categoryEmoji: Record<string, string> = {
  DORMITORY: '🏠',
  WATER: '💧',
  ELECTRICITY: '⚡',
  CLASSROOM: '📚',
  CAFETERIA: '🍽️',
  ENVIRONMENT: '🌿',
  SECURITY: '🔒',
};

export interface Profile {
  id: string;
  name: string;
  email: string;
  departmentId?: string | null;
  department?: {
    name: string;
  } | null;
  isManager?: boolean;
  availability?: StaffAvailability;
  specialty?: string | null;
}
