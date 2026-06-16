'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { IssueCard } from '@/components/issues/issue-card';
import { IssueStatus, IssueLike } from '@/lib/design-system';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type FilterStatus = IssueStatus | 'ALL' | 'ACTIVE';

async function fetchIssues(): Promise<IssueLike[]> {
  const token = localStorage.getItem('token');
  const res = await fetch('http://localhost:3001/api/issues', {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch issues');
  }
  return res.json();
}

function IssuesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filterStatus = (searchParams.get('status') as FilterStatus) || 'ALL';
  const filterCategory = searchParams.get('category') || 'ALL';
  const filterPriority = searchParams.get('priority') || 'ALL';
  const searchQuery = searchParams.get('search') || '';

  const [searchVal, setSearchVal] = useState(searchQuery);

  useEffect(() => {
    setSearchVal(searchQuery);
  }, [searchQuery]);

  const {
    data: issues,
    isLoading,
    isError,
    error,
  } = useQuery<IssueLike[], Error>({
    queryKey: ['adminIssues'],
    queryFn: fetchIssues,
  });

  const updateFilters = (updates: { status?: FilterStatus; category?: string; priority?: string; search?: string }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (updates.status !== undefined) {
      if (updates.status === 'ALL') params.delete('status');
      else params.set('status', updates.status);
    }
    if (updates.category !== undefined) {
      if (updates.category === 'ALL') params.delete('category');
      else params.set('category', updates.category);
    }
    if (updates.priority !== undefined) {
      if (updates.priority === 'ALL') params.delete('priority');
      else params.set('priority', updates.priority);
    }
    if (updates.search !== undefined) {
      if (!updates.search) params.delete('search');
      else params.set('search', updates.search);
    }
    router.push(`/admin/issues?${params.toString()}`);
  };

  const statusOptions: { value: FilterStatus; label: string }[] = [
    { value: 'ALL', label: 'All Statuses' },
    { value: 'ACTIVE', label: 'Active Queue' },
    { value: 'REPORTED', label: 'Reported' },
    { value: 'ASSIGNED', label: 'Assigned' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'VERIFICATION', label: 'Verification' },
    { value: 'RESOLVED', label: 'Resolved' },
  ];

  const categoryOptions = [
    { value: 'ALL', label: 'All Categories' },
    { value: 'DORMITORY', label: 'Dormitory' },
    { value: 'WATER', label: 'Water' },
    { value: 'ELECTRICITY', label: 'Electricity' },
    { value: 'CLASSROOM', label: 'Classroom' },
    { value: 'CAFETERIA', label: 'Cafeteria' },
    { value: 'ENVIRONMENT', label: 'Environment' },
    { value: 'SECURITY', label: 'Security' },
  ];

  const priorityOptions = [
    { value: 'ALL', label: 'All Priorities' },
    { value: 'LOW', label: 'Low' },
    { value: 'MEDIUM', label: 'Medium' },
    { value: 'HIGH', label: 'High' },
    { value: 'CRITICAL', label: 'Critical' },
  ];

  const filteredIssues = useMemo(() => {
    if (!issues) return [];
    return issues.filter((issue) => {
      const matchesStatus =
        filterStatus === 'ALL' ||
        (filterStatus === 'ACTIVE'
          ? ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'].includes(issue.status)
          : issue.status === filterStatus);

      const matchesCategory =
        filterCategory === 'ALL' || issue.category.toUpperCase() === filterCategory.toUpperCase();

      const matchesPriority =
        filterPriority === 'ALL' || issue.priority.toUpperCase() === filterPriority.toUpperCase();

      const matchesSearch =
        !searchVal ||
        issue.title.toLowerCase().includes(searchVal.toLowerCase()) ||
        issue.description.toLowerCase().includes(searchVal.toLowerCase()) ||
        issue.location.toLowerCase().includes(searchVal.toLowerCase());

      return matchesStatus && matchesCategory && matchesPriority && matchesSearch;
    });
  }, [issues, filterStatus, filterCategory, filterPriority, searchVal]);

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">All Issues</h1>
        <p className="text-muted-foreground mt-1">Manage and assign all campus issues.</p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Input
          placeholder="Search issues..."
          className="max-w-sm"
          value={searchVal}
          onChange={(e) => {
            setSearchVal(e.target.value);
            updateFilters({ search: e.target.value });
          }}
        />

        <Select value={filterStatus} onValueChange={(value) => { if (value) updateFilters({ status: value as FilterStatus }); }}>
          <SelectTrigger className="w-[180px] cursor-pointer">
            <SelectValue placeholder="Filter by Status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterCategory} onValueChange={(value) => { if (value) updateFilters({ category: value }); }}>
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

        <Select value={filterPriority} onValueChange={(value) => { if (value) updateFilters({ priority: value }); }}>
          <SelectTrigger className="w-[180px] cursor-pointer">
            <SelectValue placeholder="Filter by Priority" />
          </SelectTrigger>
          <SelectContent>
            {priorityOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {(filterStatus !== 'ALL' || filterCategory !== 'ALL' || filterPriority !== 'ALL' || searchVal) && (
          <Button
            variant="ghost"
            onClick={() => {
              setSearchVal('');
              router.push('/admin/issues');
            }}
            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Clear Filters
          </Button>
        )}
      </div>

      {isLoading && (
        <div className="text-center text-muted-foreground">Loading issues...</div>
      )}

      {isError && (
        <div className="text-center text-destructive">Error: {error?.message}</div>
      )}

      {!isLoading && !isError && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredIssues && filteredIssues.length > 0 ? (
            filteredIssues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} onClick={() => { /* TODO: Link to issue detail page */ }} />
            ))
          ) : (
            <Card className="col-span-full py-10 text-center text-muted-foreground">
              <CardContent>No issues found matching your criteria.</CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminAllIssuesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading filter context...</div>}>
      <IssuesPageContent />
    </Suspense>
  );
}
