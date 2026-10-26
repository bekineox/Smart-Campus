'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Upload,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { HomeworkAssignment } from '../types';
import { cn } from '@/lib/utils';

interface HomeworkTabProps {
  assignments: HomeworkAssignment[];
  onUploadWork: (id: string) => void;
}

export function HomeworkTab({ assignments, onUploadWork }: HomeworkTabProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'submitted' | 'graded'>('all');
  const [submittedIds, setSubmittedIds] = useState<string[]>([]);

  const filtered = assignments.filter((item) => {
    const isLocalSubmitted = submittedIds.includes(item.id);
    const effectiveStatus = isLocalSubmitted ? 'Submitted' : item.status;
    if (filter === 'all') return true;
    if (filter === 'pending') return effectiveStatus === 'Pending';
    if (filter === 'submitted') return effectiveStatus === 'Submitted';
    if (filter === 'graded') return effectiveStatus === 'Graded';
    return true;
  });

  const handleQuickSubmit = (id: string) => {
    setSubmittedIds((prev) => [...prev, id]);
    onUploadWork(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Homework & Deliverables</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track module submissions, peer reviews, and professor evaluations.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100/80 p-1 self-start sm:self-auto">
          {(['all', 'pending', 'submitted', 'graded'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-all',
                filter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Homework Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((item) => {
          const isSubmitted = submittedIds.includes(item.id) || item.status === 'Submitted';
          const isGraded = item.status === 'Graded';

          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-[22px] border border-slate-100 bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.02)] transition-all hover:shadow-[0_6px_25px_rgba(0,0,0,0.04)]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    {item.courseTitle}
                  </span>

                  <span
                    className={cn(
                      'text-xs font-semibold px-2.5 py-0.5 rounded-full',
                      isGraded
                        ? 'bg-purple-100 text-purple-700'
                        : isSubmitted
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-amber-100 text-amber-800'
                    )}
                  >
                    {isGraded ? `Graded: ${item.score}` : isSubmitted ? 'Submitted' : 'Pending Submission'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mt-3 leading-snug">
                  {item.title}
                </h3>

                <div className="flex items-center gap-2 text-xs text-slate-400 mt-2">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Due: {item.dueDate}</span>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {isGraded
                    ? 'Professor feedback available'
                    : isSubmitted
                      ? 'In review by teaching assistants'
                      : 'Accepts PDF, Figma, GitHub link'}
                </span>

                {!isGraded && !isSubmitted && (
                  <button
                    onClick={() => handleQuickSubmit(item.id)}
                    className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-600 hover:shadow-md"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Submit Work
                  </button>
                )}

                {isSubmitted && !isGraded && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-teal-600">
                    <CheckCircle2 className="h-4 w-4" /> Ready for grading
                  </span>
                )}

                {isGraded && (
                  <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg">
                    {item.score}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
