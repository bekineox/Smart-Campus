export interface AnalyticsStats {
  total: number;
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  resolutionRate: number;
  activeQueue: number;
}
