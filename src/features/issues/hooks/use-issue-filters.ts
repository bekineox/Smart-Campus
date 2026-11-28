import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { filterIssues, sortIssues, FilterParams, SortParams } from '@/features/issues/utils/issue-filtering';

export function useIssueFilters<T extends { 
  title: string; 
  location: string; 
  description?: string; 
  status: string; 
  category: string; 
  priority?: string; 
  assignedStaffId?: string | null;
  impactLevel?: string;
  affectedStudentsCount?: number;
}>(issues: T[] | undefined, defaultSort: SortParams['sortBy'] = 'impactLevel') {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filterParams: FilterParams = {
    search: searchParams.get('search') || undefined,
    status: searchParams.get('status') || undefined,
    category: searchParams.get('category') || undefined,
    priority: searchParams.get('priority') || undefined,
    assignment: (searchParams.get('assignment') as FilterParams['assignment']) || undefined,
    building: searchParams.get('building') || undefined,
  };

  const sortParams: SortParams = {
    sortBy: (searchParams.get('sortBy') as SortParams['sortBy']) || defaultSort,
  };

  const updateFilters = useCallback((updates: Partial<FilterParams & SortParams>) => {
    const params = new URLSearchParams(searchParams.toString());
    
    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === 'ALL' || value === 'all' || value === '') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    router.push(`${pathname}?${params.toString()}`);
  }, [searchParams, pathname, router]);

  const clearFilters = useCallback(() => {
    router.push(pathname);
  }, [pathname, router]);

  const filteredIssues = useMemo(() => {
    if (!Array.isArray(issues)) return [];
    return filterIssues(issues, filterParams);
  }, [issues, filterParams]);

  const sortedAndFilteredIssues = useMemo(() => {
    return sortIssues(filteredIssues, sortParams);
  }, [filteredIssues, sortParams]);

  return {
    filterParams,
    sortParams,
    updateFilters,
    clearFilters,
    filteredIssues: sortedAndFilteredIssues,
    hasActiveFilters: Array.from(searchParams.keys()).some(
      (k) => k !== 'sortBy' && k !== 'view' && k !== 'runSheet'
    ),
  };
}
