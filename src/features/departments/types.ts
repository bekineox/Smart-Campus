export type TechnicianScore = {
  id: string;
  name: string;
  resolvedCount: number;
  averageRating: number | null;
  ratingsCount: number;
};

export type AnalyticsData = {
  openIssues: number;
  resolvedIssues: number;
  averageResolutionTimeMs: number;
  overdueIssues: number;
  studentSatisfaction: number;
  averageRating: number;
  ratingsCount: number;
  scoreboard: TechnicianScore[] | null;
};
