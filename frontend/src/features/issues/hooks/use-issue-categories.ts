'use client';

import { useContext, useEffect, useMemo } from 'react';
import {
  QueryClient,
  QueryClientContext,
  useQuery,
} from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import {
  buildFallbackCategoryOptions,
  formatCategoryLabel,
  subscribeCategoriesUpdated,
  type IssueCategoryOption,
} from '@/features/issues/utils/categories';

export interface CategoriesResponse {
  categories: IssueCategoryOption[];
  reportable: IssueCategoryOption[];
}

export const ISSUE_CATEGORIES_QUERY_KEY = ['issue-categories'] as const;

let standaloneQueryClient: QueryClient | null = null;
function getStandaloneQueryClient(): QueryClient {
  if (!standaloneQueryClient) {
    standaloneQueryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  }
  return standaloneQueryClient;
}

export function useIssueCategories() {
  const contextClient = useContext(QueryClientContext);
  const hasProviderClient = Boolean(contextClient);
  const queryClient = contextClient ?? getStandaloneQueryClient();

  useEffect(() => {
    return subscribeCategoriesUpdated(() => {
      queryClient.invalidateQueries({ queryKey: ISSUE_CATEGORIES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-routing-rules'] });
    });
  }, [queryClient]);

  const query = useQuery<CategoriesResponse>(
    {
      queryKey: ISSUE_CATEGORIES_QUERY_KEY,
      queryFn: async () => {
        const res = await fetchWithAuth('/api/categories', {
          credentials: 'include',
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error('Failed to load categories');
        }
        return res.json();
      },
      enabled: hasProviderClient,
      staleTime: 10_000,
      refetchOnWindowFocus: true,
    },
    queryClient
  );

  const fallback = useMemo(() => buildFallbackCategoryOptions(), []);

  const allCategories = query.data?.categories?.length ? query.data.categories : fallback;
  const reportableCategories = query.data?.reportable?.length
    ? query.data.reportable
    : fallback;

  return {
    allCategories,
    reportableCategories,
    isLoading: query.isLoading,
    getCategoryLabel: (category?: string | null) =>
      formatCategoryLabel(category, allCategories),
  };
}
