import { fetchWithAuth } from '@/lib/api';

export interface IssuesPageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FetchIssuesParams {
  page?: number;
  limit?: number;
  status?: string;
  category?: string;
  priority?: string;
  departmentId?: string;
  unassigned?: boolean;
  scope?: 'mine' | 'supported';
  building?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

function buildIssuesUrl(params: FetchIssuesParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.status) qs.set('status', params.status);
  if (params.category) qs.set('category', params.category);
  if (params.priority) qs.set('priority', params.priority);
  if (params.departmentId) qs.set('departmentId', params.departmentId);
  if (params.unassigned) qs.set('unassigned', 'true');
  if (params.scope) qs.set('scope', params.scope);
  if (params.building) qs.set('building', params.building);
  if (params.search) qs.set('search', params.search);
  if (params.sortBy) qs.set('sortBy', params.sortBy);
  if (params.sortOrder) qs.set('sortOrder', params.sortOrder);

  const queryString = qs.toString();
  return queryString ? `/api/issues?${queryString}` : '/api/issues';
}

/**
 * Fetches a single page from `GET /api/issues`, gracefully handling both
 * `{ data, meta }` paginated responses and legacy array responses in tests.
 */
export async function fetchIssuesPage<T = Record<string, unknown>>(
  params: FetchIssuesParams = {},
  options?: { onUnauthorized?: () => void }
): Promise<{ data: T[]; meta: IssuesPageMeta }> {
  const response = await fetchWithAuth(buildIssuesUrl(params), {
    credentials: 'include',
  });

  if (!response.ok) {
    if (response.status === 401) {
      options?.onUnauthorized?.();
    }
    throw new Error('Failed to fetch issues');
  }

  const payload = await response.json();
  if (Array.isArray(payload)) {
    return {
      data: payload as T[],
      meta: {
        total: payload.length,
        page: params.page ?? 1,
        limit: params.limit ?? payload.length,
        totalPages: 1,
      },
    };
  }

  const rows: T[] = Array.isArray(payload?.data) ? (payload.data as T[]) : [];
  const meta: IssuesPageMeta = payload?.meta ?? {
    total: rows.length,
    page: params.page ?? 1,
    limit: params.limit ?? 100,
    totalPages: 1,
  };

  return { data: rows, meta };
}

/**
 * Fetches all pages matching `params` (capped at `maxPages` * 100 rows) so portal
 * directories and aggregate counters never silently truncate at 50 items.
 */
export async function fetchAllIssues<T = Record<string, unknown>>(
  params: Omit<FetchIssuesParams, 'page'> = {},
  options?: { onUnauthorized?: () => void; maxPages?: number }
): Promise<T[]> {
  const limit = Math.min(Math.max(params.limit ?? 100, 1), 100);
  const maxPages = options?.maxPages ?? 10;

  const first = await fetchIssuesPage<T>({ ...params, page: 1, limit }, options);
  const allRows: T[] = [...first.data];

  const remainingPages = Math.min(first.meta.totalPages || 1, maxPages);
  if (remainingPages <= 1) {
    return allRows;
  }

  const pagePromises: Promise<{ data: T[]; meta: IssuesPageMeta }>[] = [];
  for (let page = 2; page <= remainingPages; page += 1) {
    pagePromises.push(fetchIssuesPage<T>({ ...params, page, limit }, options));
  }

  const restPages = await Promise.all(pagePromises);
  for (const pageResult of restPages) {
    allRows.push(...pageResult.data);
  }

  return allRows;
}

/**
 * Returns a paginated slice and clamped current page index for list/table UIs.
 */
export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  pageSize: number
): { items: T[]; page: number; totalPages: number; total: number } {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    totalPages,
    total,
  };
}
