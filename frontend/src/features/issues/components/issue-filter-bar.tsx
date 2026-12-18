'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FilterParams, SortParams } from '@/features/issues/utils/issue-filtering';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active Queue' },
  { value: 'REPORTED', label: 'Reported' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'VERIFICATION', label: 'Verification' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'REJECTED', label: 'Rejected' },
];

const PRIORITY_OPTIONS = [
  { value: 'ALL', label: 'All Priorities' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Newest First' },
  { value: 'supportVotesCount', label: 'Most Supported' },
  { value: 'impactLevel', label: 'Sort by Impact' },
  { value: 'affectedStudentsCount', label: 'Sort by Affected' },
];

interface IssueFilterBarProps {
  filterParams: FilterParams;
  sortParams?: SortParams;
  hasActiveFilters: boolean;
  updateFilters: (updates: Partial<FilterParams & SortParams>) => void;
  clearFilters: () => void;
  showAssignmentFilter?: boolean;
  showSortFilter?: boolean;
  buildings?: string[];
  /** Marks the filter bar as updating while the filtered query is in flight. */
  isBusy?: boolean;
}

export function IssueFilterBar({
  filterParams,
  sortParams,
  hasActiveFilters,
  updateFilters,
  clearFilters,
  showAssignmentFilter = false,
  showSortFilter = false,
  buildings,
  isBusy = false,
}: IssueFilterBarProps) {
  const { allCategories } = useIssueCategories();
  const categoryOptions = [
    { value: 'ALL', label: 'All Categories' },
    ...allCategories.map((c) => ({ value: c.value, label: c.label })),
  ];
  const buildingOptions = buildings
    ? [
        { value: 'ALL', label: 'All Buildings' },
        ...buildings.map((b) => ({ value: b, label: b })),
      ]
    : [];
  const [searchVal, setSearchVal] = useState(filterParams.search || '');

  useEffect(() => {
    setSearchVal(filterParams.search || '');
  }, [filterParams.search]);

  const timeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const updateFiltersRef = React.useRef(updateFilters);

  useEffect(() => {
    updateFiltersRef.current = updateFilters;
  }, [updateFilters]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchVal(value);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      updateFiltersRef.current({ search: value });
    }, 300);
  };

  return (
    <div className="mica-surface space-y-3 rounded-lg p-3.5" aria-busy={isBusy || undefined}>
      <div className="relative">
        <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search issues by title, ticket ID, or location..."
          className="h-9 w-full pl-8.5"
          value={searchVal}
          onChange={handleSearchChange}
        />
        {searchVal && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setSearchVal('');
              updateFilters({ search: '' });
            }}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {showAssignmentFilter && (
          <div
            className="inline-flex min-h-9 flex-wrap items-center rounded-md border border-border bg-muted/60 p-0.5"
            role="group"
            aria-label="Filter by assignment"
          >
            <button
              type="button"
              aria-pressed={!filterParams.assignment || filterParams.assignment === 'all'}
              onClick={() => updateFilters({ assignment: 'all' })}
              className={`h-7.5 rounded-[5px] px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${(!filterParams.assignment || filterParams.assignment === 'all') ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
            >All</button>
            <button
              type="button"
              aria-pressed={filterParams.assignment === 'unassigned'}
              onClick={() => updateFilters({ assignment: 'unassigned' })}
              className={`h-7.5 rounded-[5px] px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${filterParams.assignment === 'unassigned' ? 'bg-card text-amber-600 dark:text-amber-400 shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
            >Unassigned</button>
            <button
              type="button"
              aria-pressed={filterParams.assignment === 'assigned'}
              onClick={() => updateFilters({ assignment: 'assigned' })}
              className={`h-7.5 rounded-[5px] px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${filterParams.assignment === 'assigned' ? 'bg-card text-[var(--accent-signal-foreground)] shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
            >Assigned</button>
          </div>
        )}

        <Select
          items={STATUS_OPTIONS}
          value={filterParams.status || undefined}
          onValueChange={(value) => updateFilters({ status: value || undefined })}
        >
          <SelectTrigger className="w-[164px] cursor-pointer">
            <SelectValue placeholder="Filter by Status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={categoryOptions}
          value={filterParams.category || undefined}
          onValueChange={(value) => updateFilters({ category: value || undefined })}
        >
          <SelectTrigger className="w-[168px] cursor-pointer">
            <SelectValue placeholder="Filter by Category" />
          </SelectTrigger>
          <SelectContent>
            {categoryOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={PRIORITY_OPTIONS}
          value={filterParams.priority || undefined}
          onValueChange={(value) => updateFilters({ priority: value || undefined })}
        >
          <SelectTrigger className="w-[156px] cursor-pointer">
            <SelectValue placeholder="Filter by Priority" />
          </SelectTrigger>
          <SelectContent>
            {PRIORITY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {buildings && buildings.length > 0 && (
          <Select
            items={buildingOptions}
            value={filterParams.building || undefined}
            onValueChange={(value) => updateFilters({ building: value || undefined })}
          >
            <SelectTrigger className="w-[164px] cursor-pointer">
              <SelectValue placeholder="Filter by Building" />
            </SelectTrigger>
            <SelectContent>
              {buildingOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {showSortFilter && sortParams && (
          <Select
            items={SORT_OPTIONS}
            value={sortParams.sortBy || 'impactLevel'}
            onValueChange={(value) => updateFilters({ sortBy: (value as SortParams['sortBy']) || undefined })}
          >
            <SelectTrigger aria-label="Sort issues" className="w-[164px] cursor-pointer">
              <SelectValue placeholder="Sort By" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="h-9 cursor-pointer text-xs text-muted-foreground hover:text-foreground"
          >
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );
}
