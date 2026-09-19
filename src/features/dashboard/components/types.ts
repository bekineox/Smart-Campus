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
