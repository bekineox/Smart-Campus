'use client';

import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { EnrolledCourse } from '../types';
import {
  PillsWatermark,
  CloverWatermark,
  WavesWatermark,
  StarWatermark,
} from './CardWatermarks';
import { cn } from '@/lib/utils';

interface MyCoursesGridProps {
  courses: EnrolledCourse[];
  onSelectCourse: (course: EnrolledCourse) => void;
}

export function MyCoursesGrid({ courses, onSelectCourse }: MyCoursesGridProps) {
  const [currentPage, setCurrentPage] = useState(0);

  const renderWatermark = (type: EnrolledCourse['watermarkType']) => {
    switch (type) {
      case 'pills':
        return <PillsWatermark className="h-40 w-40 text-purple-300/40" />;
      case 'clover':
        return <CloverWatermark className="h-40 w-40 text-teal-300/45" />;
      case 'waves':
        return <WavesWatermark className="h-40 w-40 text-lime-400/50" />;
      case 'star':
        return <StarWatermark className="h-40 w-40 text-rose-300/40" />;
      default:
        return null;
    }
  };

  const getProgressColor = (color: string) => {
    if (color === '#7C3AED') return 'bg-purple-600';
    if (color === '#059669') return 'bg-emerald-600';
    if (color === '#65A30D') return 'bg-lime-600';
    if (color === '#E11D48') return 'bg-rose-500';
    return 'bg-emerald-500';
  };

  return (
    <section aria-labelledby="my-courses-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 id="my-courses-heading" className="text-xl font-bold text-slate-900">
          My Courses
        </h3>
      </div>

      {/* Grid of 4 cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {courses.map((course) => (
          <div
            key={course.id}
            onClick={() => onSelectCourse(course)}
            style={{
              background: `linear-gradient(135deg, ${course.gradientFrom} 0%, ${course.gradientTo} 100%)`,
            }}
            className="group relative flex h-[210px] cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
          >
            {/* SVG Watermark overlay in top right */}
            <div className="pointer-events-none absolute -right-4 -top-4 transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3">
              {renderWatermark(course.watermarkType)}
            </div>

            {/* Top: Category Tag + Title + Lessons */}
            <div className="relative z-10 flex flex-col items-start">
              <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 backdrop-blur-sm shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                {course.badgeLabel}
              </span>
              <h4 className="mt-3 text-[19px] font-bold tracking-tight text-slate-900 group-hover:text-black">
                {course.title}
              </h4>
              <span className="text-[12px] font-medium text-slate-500 mt-0.5">
                {course.completedLessons}/{course.totalLessons} lessons
              </span>
            </div>

            {/* Bottom Progress Bar + Arrow Button matching mockup */}
            <div className="relative z-10 flex items-center justify-between rounded-xl bg-white/90 p-2 pl-3.5 backdrop-blur-md shadow-sm transition-all group-hover:bg-white">
              <div className="flex flex-1 flex-col mr-3">
                <span className="text-[11px] font-semibold text-slate-800">
                  {course.progressPercent}% completed
                </span>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', getProgressColor(course.accentColor))}
                    style={{ width: `${course.progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Arrow circle button */}
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-700 shadow-sm transition-transform duration-200 group-hover:translate-x-0.5 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900">
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination dots below cards matching mockup */}
      <div className="flex items-center justify-center gap-1.5 pt-2">
        <button
          onClick={() => setCurrentPage(0)}
          className={cn(
            'h-1.5 transition-all rounded-full',
            currentPage === 0 ? 'w-5 bg-slate-800' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
          )}
          aria-label="Page 1"
        />
        <button
          onClick={() => setCurrentPage(1)}
          className={cn(
            'h-1.5 transition-all rounded-full',
            currentPage === 1 ? 'w-5 bg-slate-800' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
          )}
          aria-label="Page 2"
        />
      </div>
    </section>
  );
}
