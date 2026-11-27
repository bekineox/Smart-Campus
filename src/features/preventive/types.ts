import type { IssueCategory, Priority } from '@prisma/client';
import type { StaffAvailability, PreventiveStatus } from '@/shared';
import type { ChronicFaultAlert } from '@/features/preventive/utils/recurring-detector';

export interface PreventiveScheduleRecord {
  id: string;
  fingerprintKey: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  departmentId: string | null;
  assignedStaffId: string | null;
  createdById: string | null;
  intervalDays: number;
  sourceIssueCount: number;
  status: 'ACTIVE' | 'PAUSED' | 'DISMISSED';
  nextDueAt: string;
  lastGeneratedAt: string | null;
  createdAt: string;
  updatedAt: string;
  department?: { id: string; name: string } | null;
  assignedStaff?: {
    id: string;
    name: string;
    email: string;
    availability: StaffAvailability;
    specialty?: string | null;
  } | null;
  createdBy?: { id: string; name: string } | null;
}

export interface PreventiveOverviewResponse {
  alerts: ChronicFaultAlert[];
  schedules: PreventiveScheduleRecord[];
  dismissedCount: number;
  summary: {
    alertCount: number;
    criticalPatternCount: number;
    activeScheduleCount: number;
    dueSoonCount: number;
  };
}

export type CreateSchedulePayload = {
  fingerprintKey?: string;
  title: string;
  description: string;
  category: 'DORMITORY' | 'WATER' | 'ELECTRICITY' | 'CLASSROOM' | 'CAFETERIA' | 'ENVIRONMENT' | 'SECURITY';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  departmentId?: string | null;
  assignedStaffId?: string | null;
  intervalDays: number;
  sourceIssueCount?: number;
  status?: 'ACTIVE' | 'PAUSED' | 'DISMISSED';
  createWorkOrderNow?: boolean;
};

export type { ChronicFaultAlert, IssueCategory, Priority, PreventiveStatus };
