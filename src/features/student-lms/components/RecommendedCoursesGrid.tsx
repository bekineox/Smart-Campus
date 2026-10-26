'use client';

import React from 'react';
import { RecommendedCourse } from '../types';
import {
  FloralWatermark,
  WavesWatermark,
  CirclesWatermark,
  FluidWatermark,
} from './CardWatermarks';

interface RecommendedCoursesGridProps {
  courses: RecommendedCourse[];
  onSelectCourse: (course: RecommendedCourse) => void;
}

export function RecommendedCoursesGrid({
  courses,
  onSelectCourse,
}: RecommendedCoursesGridProps) {
  const renderWatermark = (type: RecommendedCourse['watermarkType']) => {
    switch (type) {
      case 'floral':
        return <FloralWatermark className="h-32 w-32 text-amber-300/40" />;
      case 'waves':
        return <WavesWatermark className="h-32 w-32 text-orange-300/40" />;
      case 'circles':
        return <CirclesWatermark className="h-32 w-32 text-sky-300/45" />;
      case 'fluid':
        return <FluidWatermark className="h-32 w-32 text-rose-300/40" />;
      default:
        return null;
    }
  };

  return (
    <section aria-labelledby="other-courses-heading" className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <h3 id="other-courses-heading" className="text-xl font-bold text-slate-900">
          Other students also bought
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {courses.map((course) => (
          <div
            key={course.id}
            onClick={() => onSelectCourse(course)}
            style={{
              background: `linear-gradient(135deg, ${course.gradientFrom} 0%, ${course.gradientTo} 100%)`,
            }}
            className="group relative flex h-[120px] cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
          >
            {/* SVG Watermark overlay in bottom right */}
            <div className="pointer-events-none absolute -bottom-3 -right-3 transition-transform duration-500 group-hover:scale-105">
              {renderWatermark(course.watermarkType)}
            </div>

            {/* Category Badge */}
            <div className="relative z-10">
              <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 backdrop-blur-sm shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                {course.badgeLabel}
              </span>
            </div>

            {/* Course Title */}
            <div className="relative z-10 flex items-center justify-between">
              <h4 className="text-[17px] font-bold tracking-tight text-slate-900 group-hover:text-black">
                {course.title}
              </h4>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
