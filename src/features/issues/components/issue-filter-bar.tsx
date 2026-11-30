'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Use a local ref-based timeout to debounce the router.push call
  // without triggering effect loops or global state pollution.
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
    <Card>
      <CardContent className="space-y-4 p-5">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search issues by title or location..."
          className="w-full pl-9"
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
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-3">
          
          {showAssignmentFilter && (
            <div
              className="flex rounded-lg bg-secondary/50 p-1 border border-border/50"
              role="group"
              aria-label="Filter by assignment"
            >
              <button
                type="button"
                aria-pressed={!filterParams.assignment || filterParams.assignment === 'all'}
                onClick={() => updateFilters({ assignment: 'all' })}
                className={`px-3 py-1.5 text-[12px] font-semibold rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${(!filterParams.assignment || filterParams.assignment === 'all') ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >All</button>
              <button
                type="button"
                aria-pressed={filterParams.assignment === 'unassigned'}
                onClick={() => updateFilters({ assignment: 'unassigned' })}
                className={`px-3 py-1.5 text-[12px] font-semibold rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${filterParams.assignment === 'unassigned' ? 'bg-background shadow-sm text-amber-600' : 'text-muted-foreground hover:text-foreground'}`}
              >Unassigned</button>
              <button
                type="button"
                aria-pressed={filterParams.assignment === 'assigned'}
                onClick={() => updateFilters({ assignment: 'assigned' })}
                className={`px-3 py-1.5 text-[12px] font-semibold rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${filterParams.assignment === 'assigned' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
              >Assigned</button>
            </div>
          )}

          <Select 
            items={STATUS_OPTIONS}
            value={filterParams.status || undefined}
            onValueChange={(value) => updateFilters({ status: value || undefined })}
          >
            <SelectTrigger className="w-[180px] cursor-pointer">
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
            <SelectTrigger className="w-[180px] cursor-pointer">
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
            <SelectTrigger className="w-[180px] cursor-pointer">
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
              <SelectTrigger className="w-[180px] cursor-pointer">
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
              <SelectTrigger aria-label="Sort issues" className="w-[180px] cursor-pointer">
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
              onClick={clearFilters}
              className="text-xs text-muted-foreground hover:text-foreground cursor-pointer h-10"
            >
              Clear Filters
            </Button>
          )}
        </div>
      </div>
    </CardContent>
    </Card>
  );
}
