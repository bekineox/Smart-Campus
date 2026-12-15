import type { ComponentType } from 'react';

export type DashboardMetric = {
  label: string;
  value: string | number;
  icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string; // Tailwind class string, e.g. 'text-primary'
  href?: string;
  subtitle?: string;
  bg?: string; // Tailwind class string for background tint
};

export type ChartDataPoint = {
  label: string;
  opened: number;
  resolved: number;
  total: number;
};

export type DepartmentPerformanceItem = {
  id: string | null;
  name: string;
  total: number;
  active: number;
  resolved: number;
  resolutionRate: number;
};

export type AuditActivityItem = {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  createdAt: string;
  actor: {
    name: string | null;
    role: string;
  } | null;
};

export function formatResolutionDuration(ms: number): string {
  if (!ms || ms <= 0) return '—';
  const totalMinutes = Math.round(ms / (1000 * 60));
  if (totalMinutes < 60) return `${Math.max(1, totalMinutes)}m`;
  const totalHours = ms / (1000 * 60 * 60);
  if (totalHours < 24) return `${totalHours < 10 ? totalHours.toFixed(1) : Math.round(totalHours)}h`;
  const days = totalHours / 24;
  return `${days < 10 ? days.toFixed(1) : Math.round(days)}d`;
}
