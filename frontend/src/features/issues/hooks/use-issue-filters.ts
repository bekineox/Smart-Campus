import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { filterIssues, sortIssues, FilterParams, SortParams } from '@/features/issues/utils/issue-filtering';

export interface UseIssueFiltersOptions {
  defaultSort?: SortParams['sortBy'];
  /**
   * When true, `filteredIssues` preserves the server-filtered and server-sorted page
   * instead of re-filtering or re-sorting a single paginated slice on the client.
   */
  serverSide?: boolean;
}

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
  supportVotesCount?: number;
  _count?: { upvotes?: number };
  createdAt?: string | Date;
}>(
  issues: T[] | undefined,
  defaultSortOrOptions: SortParams['sortBy'] | UseIssueFiltersOptions = 'impactLevel'
) {
  const options: UseIssueFiltersOptions =
    typeof defaultSortOrOptions === 'string'
      ? { defaultSort: defaultSortOrOptions }
      : defaultSortOrOptions;
  const defaultSort = options.defaultSort ?? 'impactLevel';
  const serverSide = Boolean(options.serverSide);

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

    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }, [searchParams, pathname, router]);

  const clearFilters = useCallback(() => {
    router.push(pathname);
  }, [pathname, router]);

  const filteredIssues = useMemo(() => {
    if (!Array.isArray(issues)) return [];
    if (serverSide) return issues;
    return filterIssues(issues, filterParams);
  }, [issues, filterParams, serverSide]);

  const sortedAndFilteredIssues = useMemo(() => {
    if (serverSide) return filteredIssues;
    return sortIssues(filteredIssues, sortParams);
  }, [filteredIssues, sortParams, serverSide]);

  return {
    filterParams,
    sortParams,
    updateFilters,
    clearFilters,
    filteredIssues: sortedAndFilteredIssues,
    hasActiveFilters: Array.from(searchParams.keys()).some(
      (k) => !['sortBy', 'view', 'runSheet', 'voted'].includes(k)
    ),
  };
}
