import type { ImpactLevel, IssueBlockerInfo, StaffAvailability } from '@/shared';
import type { SlaTargetHoursMap } from '@/features/issues/utils/sla';

export type CommentItem = {
  id: string;
  content: string;
  imageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  authorId: string;
  isInternal?: boolean;
  isOptimistic?: boolean;
  author: {
    id: string;
    name: string;
    email?: string;
    role: string;
    department?: string | null;
  };
};

export type SystemEvent = {
  id: string;
  createdAt: string;
  icon: 'create' | 'status' | 'assign-dept' | 'assign-staff' | 'worklog' | 'resolve' | 'verify';
  message: string;
  subtext?: string;
};

export type IssueStatus =
  | 'REPORTED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'VERIFICATION'
  | 'RESOLVED'
  | 'REJECTED';

export type IssueDetailPermissions = {
  canEdit: boolean;
  canDelete?: boolean;
  canAssignDepartment: boolean;
  canAssignStaff: boolean;
  canChangeStatus: boolean;
  canReject?: boolean;
  canEscalate?: boolean;
  canComment: boolean;
  canDeleteAnyComment?: boolean;
  canViewInternalNotes: boolean;
  canUploadAfterPhoto: boolean;
  canClaim?: boolean;
  canManageBlocker?: boolean;
  canPrintWorkOrder?: boolean;
};


export type IssueDetailData = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: IssueStatus;
  priority?: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  affectedStudentsCount: number;
  impactLevel: ImpactLevel;
  createdAt: string;
  updatedAt: string;
  author: { name?: string; email?: string } | null;
  assignedDepartment?: { id?: string; name?: string } | null;
  assignedDepartmentId?: string | null;
  assignedStaffId?: string | null;
  assignedStaff?: {
    id: string;
    name: string;
    email?: string;
    availability?: StaffAvailability;
    specialty?: string | null;
  } | null;
  helpers?: Array<{
    userId: string;
    user: {
      id: string;
      name: string;
      email?: string;
      availability?: StaffAvailability;
      specialty?: string | null;
    };
  }>;
  images?: { secure_url: string; public_id: string }[];
  afterImageUrl?: string | null;
  internalNotes?: string | null;
  resolutionFeedback?: string | null;
  rating?: number | null;
  hasUpvoted?: boolean;
  blocker?: IssueBlockerInfo | null;
  escalationCount?: number;
  escalatedAt?: string | null;
  workLogs?: WorkLog[];
  slaTargets?: SlaTargetHoursMap;
};

export type WorkLog = {
  id: string;
  message: string;
  createdAt: string;
  staff: { id: string; name: string };
};

export type EvidenceMedia = {
  url: string;
  type: 'image' | 'video';
};
