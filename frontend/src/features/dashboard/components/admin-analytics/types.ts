import type {
  AnalyticsRange,
  DepartmentScorecardRow,
} from '@/features/dashboard/utils/department-scorecard';

export interface AnalyticsStats {
  total: number;
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  resolutionRate: number;
  activeQueue: number;
  range?: AnalyticsRange;
  departmentScorecard?: DepartmentScorecardRow[];
}
