import type { QueryClient } from '@tanstack/react-query';

/**
 * Invalidates student-facing React Query caches across Browse Issues,
 * Student Dashboard, Building Watch, and optional Issue Detail queries.
 */
export async function invalidateStudentIssueCaches(
  queryClient: QueryClient,
  issueId?: string
): Promise<void> {
  const invalidations: Array<Promise<void>> = [
    queryClient.invalidateQueries({ queryKey: ['issues'] }),
    queryClient.invalidateQueries({ queryKey: ['student-dashboard'] }),
    queryClient.invalidateQueries({ queryKey: ['student-building-watch'] }),
  ];

  if (issueId) {
    invalidations.push(
      queryClient.invalidateQueries({ queryKey: ['issue', issueId] }),
      queryClient.invalidateQueries({ queryKey: ['issue-impact', issueId] }),
      queryClient.invalidateQueries({ queryKey: ['issue-breakdown', issueId] })
    );
  }

  await Promise.all(invalidations);
}
