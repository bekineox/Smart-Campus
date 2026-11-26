import { useQuery } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import type { AnalyticsData } from '../types';

export function useDepartmentAnalytics(token: string | null | undefined) {
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
    enabled: !!token,
  });

  const isManager = userProfile?.isManager ?? false;

  const { data, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ['department-analytics', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/department', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch analytics data');
      }
      const json = await response.json();
      return json.analytics;
    },
    enabled: !!token,
  });

  return {
    data,
    isLoading,
    error,
    isManager,
  };
}
