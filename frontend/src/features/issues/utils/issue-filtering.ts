import { doesLocationMatchZone } from '@/features/issues/utils/building-watch';

export type FilterParams = {
  search?: string;
  status?: string;
  category?: string;
  priority?: string;
  assignment?: 'all' | 'assigned' | 'unassigned';
  building?: string;
};

export type SortParams = {
  sortBy?: 'createdAt' | 'impactLevel' | 'affectedStudentsCount' | 'supportVotesCount';
};

export function filterIssues<T extends { 
  title: string; 
  location: string; 
  description?: string; 
  status: string; 
  category: string; 
  priority?: string; 
  assignedStaffId?: string | null;
}>(issues: T[], filters: FilterParams): T[] {
  return issues.filter((issue) => {
    // 1. Search matching
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesSearch =
        issue.title.toLowerCase().includes(searchLower) ||
        issue.location.toLowerCase().includes(searchLower) ||
        (issue.description && issue.description.toLowerCase().includes(searchLower));
      
      if (!matchesSearch) return false;
    }

    // 2. Status matching
    if (filters.status && filters.status !== 'ALL') {
      if (filters.status === 'ACTIVE') {
        const activeStatuses = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'];
        if (!activeStatuses.includes(issue.status)) return false;
      } else {
        if (issue.status !== filters.status) return false;
      }
    }

    // 3. Category matching
    if (filters.category && filters.category !== 'ALL') {
      if (issue.category.toUpperCase() !== filters.category.toUpperCase()) return false;
    }

    // 4. Priority matching
    if (filters.priority && filters.priority !== 'ALL') {
      if (issue.priority && issue.priority.toUpperCase() !== filters.priority.toUpperCase()) return false;
    }

    // 5. Assignment matching
    if (filters.assignment && filters.assignment !== 'all') {
      if (filters.assignment === 'unassigned' && !!issue.assignedStaffId) return false;
      if (filters.assignment === 'assigned' && !issue.assignedStaffId) return false;
    }

    // 6. Building matching
    if (filters.building && filters.building !== 'ALL') {
      if (!doesLocationMatchZone(issue.location, filters.building)) return false;
    }

    return true;
  });
}

export function sortIssues<T extends { 
  impactLevel?: string; 
  affectedStudentsCount?: number;
  supportVotesCount?: number;
  _count?: { upvotes?: number };
  createdAt?: string | Date;
}>(issues: T[], params: SortParams): T[] {
  if (!params.sortBy) return issues;

  return [...issues].sort((a, b) => {
    if (params.sortBy === 'impactLevel') {
      const impactRank: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      const rankA = a.impactLevel ? (impactRank[a.impactLevel.toUpperCase()] ?? 0) : 0;
      const rankB = b.impactLevel ? (impactRank[b.impactLevel.toUpperCase()] ?? 0) : 0;
      return rankB - rankA;
    } else if (params.sortBy === 'affectedStudentsCount') {
      return (b.affectedStudentsCount ?? 0) - (a.affectedStudentsCount ?? 0);
    } else if (params.sortBy === 'supportVotesCount') {
      const votesA = a.supportVotesCount ?? a._count?.upvotes ?? 0;
      const votesB = b.supportVotesCount ?? b._count?.upvotes ?? 0;
      return votesB - votesA;
    } else if (params.sortBy === 'createdAt') {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
    }
    return 0;
  });
}
