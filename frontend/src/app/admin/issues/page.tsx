'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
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
import { ChevronDown } from 'lucide-react';

type FilterStatus = IssueStatus | 'ALL';

async function fetchIssues(status: FilterStatus, searchQuery: string): Promise<IssueLike[]> {
  const token = localStorage.getItem('token');
  const queryParams = new URLSearchParams();
  if (status !== 'ALL') {
    queryParams.append('status', status);
  }
  if (searchQuery) {
    queryParams.append('search', searchQuery);
  }

  const res = await fetch(`http://localhost:3001/api/issues?${queryParams.toString()}`, {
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

export default function AdminAllIssuesPage() {
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: issues,
    isLoading,
    isError,
    error,
  } = useQuery<IssueLike[], Error>({
    queryKey: ['adminIssues', filterStatus, searchQuery],
    queryFn: () => fetchIssues(filterStatus, searchQuery),
  });

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
  };

  const statusOptions: { value: FilterStatus; label: string }[] = [
    { value: 'ALL', label: 'All Statuses' },
    { value: 'REPORTED', label: 'Reported' },
    { value: 'ASSIGNED', label: 'Assigned' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'VERIFICATION', label: 'Verification' },
    { value: 'RESOLVED', label: 'Resolved' },
  ];

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">All Issues</h1>
        <p className="text-muted-foreground mt-1">Manage and assign all campus issues.</p>
      </div>

      <div className="flex items-center gap-4">
        <Input
          placeholder="Search issues..."
          className="max-w-sm"
          value={searchQuery}
          onChange={handleSearchChange}
        />
        <Select value={filterStatus} onValueChange={(value) => { if (value) setFilterStatus(value as FilterStatus); }}>
          <SelectTrigger className="w-[180px]">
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
      </div>

      {isLoading && (
        <div className="text-center text-muted-foreground">Loading issues...</div>
      )}

      {isError && (
        <div className="text-center text-destructive">Error: {error?.message}</div>
      )}

      {!isLoading && !isError && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {issues && issues.length > 0 ? (
            issues.map((issue) => (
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
