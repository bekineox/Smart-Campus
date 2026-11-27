import type { Prisma } from '@prisma/client';
import type { AdvisoryAudience, AdvisorySeverity } from '@/shared';

export const ADVISORY_AUDIENCE_OPTIONS: Array<{
  value: AdvisoryAudience;
  label: string;
  description: string;
}> = [
  {
    value: 'ALL',
    label: 'All Campus Users',
    description: 'Broadcasts to every active student, technician, manager, and administrator.',
  },
  {
    value: 'STUDENTS',
    label: 'Students Only',
    description: 'Reaches all active student accounts and student reporting views.',
  },
  {
    value: 'STAFF',
    label: 'All Technicians & Managers',
    description: 'Targets all operational department staff and managers.',
  },
  {
    value: 'MANAGERS',
    label: 'Department Managers Only',
    description: 'Escalation and leadership notices restricted to department heads.',
  },
  {
    value: 'DEPARTMENT',
    label: 'Specific Department',
    description: 'Targets technicians and managers assigned to one operational department.',
  },
];

export const ADVISORY_SEVERITY_OPTIONS: Array<{
  value: AdvisorySeverity;
  label: string;
  defaultTitle: string;
}> = [
  { value: 'INFO', label: 'Info Notice', defaultTitle: 'Campus Notice' },
  { value: 'MAINTENANCE', label: 'Planned Maintenance', defaultTitle: 'Planned Maintenance' },
  { value: 'EMERGENCY', label: 'Emergency Outage', defaultTitle: 'Campus Outage Alert' },
];

export function buildAdvisoryRecipientWhere(
  audience: AdvisoryAudience,
  departmentId?: string | null
): Prisma.UserWhereInput {
  switch (audience) {
    case 'STUDENTS':
      return { isActive: true, role: 'STUDENT' };
    case 'STAFF':
      return { isActive: true, role: 'STAFF' };
    case 'MANAGERS':
      return { isActive: true, role: 'STAFF', isManager: true };
    case 'DEPARTMENT':
      return {
        isActive: true,
        role: 'STAFF',
        departmentId: departmentId ?? '__missing__',
      };
    case 'ALL':
    default:
      return { isActive: true };
  }
}

export function formatAudienceLabel(
  audience: AdvisoryAudience | string,
  departmentName?: string | null
): string {
  switch (audience) {
    case 'STUDENTS':
      return 'Students Only';
    case 'STAFF':
      return 'All Technicians & Managers';
    case 'MANAGERS':
      return 'Department Managers Only';
    case 'DEPARTMENT':
      return departmentName ? `${departmentName} Team` : 'Specific Department';
    case 'ALL':
    default:
      return 'All Campus Users';
  }
}

export function deriveAdvisoryTitle(
  explicitTitle: string | undefined | null,
  severity: AdvisorySeverity
): string {
  const trimmed = explicitTitle?.trim();
  if (trimmed) return trimmed;
  return (
    ADVISORY_SEVERITY_OPTIONS.find((opt) => opt.value === severity)?.defaultTitle ??
    'Campus Notice'
  );
}

export function formatNotificationPrefix(
  severity: AdvisorySeverity,
  title: string
): string {
  if (severity === 'EMERGENCY') return `[OUTAGE] ${title}: `;
  if (severity === 'MAINTENANCE') return `[MAINTENANCE] ${title}: `;
  return '';
}

export interface AdvisoryViewerContext {
  role?: string | null;
  isManager?: boolean | null;
  departmentId?: string | null;
}

export interface AdvisoryBannerCandidate {
  audience: AdvisoryAudience | string;
  departmentId?: string | null;
  pinBanner: boolean;
  isActive: boolean;
  expiresAt?: Date | string | null;
}

/**
 * Determines whether a pinned advisory banner is currently active and visible for the viewer.
 */
export function isAdvisoryVisibleToViewer(
  advisory: AdvisoryBannerCandidate,
  viewer: AdvisoryViewerContext | null,
  now: Date = new Date()
): boolean {
  if (!advisory.isActive || !advisory.pinBanner) return false;
  if (advisory.expiresAt) {
    const expiry = new Date(advisory.expiresAt);
    if (Number.isNaN(expiry.getTime()) || expiry.getTime() <= now.getTime()) {
      return false;
    }
  }

  // Admins always see active pinned banners so they can audit what's live
  if (viewer?.role === 'ADMIN') return true;

  switch (advisory.audience) {
    case 'ALL':
      return true;
    case 'STUDENTS':
      // Unauthenticated QR /report-issue visitors are treated as campus reporters
      return !viewer || viewer.role === 'STUDENT';
    case 'STAFF':
      return viewer?.role === 'STAFF';
    case 'MANAGERS':
      return viewer?.role === 'STAFF' && Boolean(viewer.isManager);
    case 'DEPARTMENT':
      return (
        viewer?.role === 'STAFF' &&
        Boolean(advisory.departmentId) &&
        viewer.departmentId === advisory.departmentId
      );
    default:
      return false;
  }
}
