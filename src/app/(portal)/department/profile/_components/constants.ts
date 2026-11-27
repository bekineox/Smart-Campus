import type { Issue } from '@prisma/client';
import type { StaffAvailability } from '@/shared';

export type ProfileIssue = Issue & {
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
  REPORTED: { label: 'Reported', class: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500' },
  ASSIGNED: { label: 'Assigned', class: 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20', dot: 'bg-yellow-500' },
  IN_PROGRESS: { label: 'In Progress', class: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20', dot: 'bg-amber-500' },
  VERIFICATION: { label: 'Verification', class: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20', dot: 'bg-purple-500' },
  RESOLVED: { label: 'Resolved', class: 'text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20', dot: 'bg-green-500' },
  REJECTED: { label: 'Rejected', class: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20', dot: 'bg-red-500' },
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
