import type { FirstTimeFixMetrics } from './utils/first-time-fix';

export type TechnicianScore = {
  id: string;
  name: string;
  resolvedCount: number;
  averageRating: number | null;
  ratingsCount: number;
  firstTimeFixRate?: number | null;
  disputedCount?: number;
};

export type AnalyticsData = {
  scope?: 'department' | 'personal';
  openIssues: number;
  resolvedIssues: number;
  averageResolutionTimeMs: number;
  overdueIssues: number;
  dueSoonIssues?: number;
  studentSatisfaction: number;
  averageRating: number;
  ratingsCount: number;
  firstTimeFix?: FirstTimeFixMetrics;
  scoreboard: TechnicianScore[] | null;
};
