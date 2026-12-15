import { useQuery } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import type { AnalyticsData } from '../types';

export function useDepartmentAnalytics() {
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile');
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
  });

  const isManager = userProfile?.isManager ?? false;

  const { data, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ['department-analytics'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/department');
      if (!response.ok) {
        throw new Error('Failed to fetch analytics data');
      }
      const json = await response.json();
      return json.analytics;
    },
  });

  const scope: 'department' | 'personal' = data?.scope ?? (isManager ? 'department' : 'personal');

  return {
    data,
    isLoading,
    error,
    isManager,
    scope,
  };
}
