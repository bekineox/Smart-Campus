'use client';

import React from 'react';
import Image from 'next/image';
import {
  BarChart2,
  Package,
  BookOpen,
  Trophy,
  Pencil,
} from 'lucide-react';
import { StudentProfileData } from '../types';

interface StudentProfileCardProps {
  profile: StudentProfileData;
  onEdit: () => void;
}

export function StudentProfileCard({ profile, onEdit }: StudentProfileCardProps) {
  return (
    <div className="relative flex flex-col justify-between rounded-[22px] border border-slate-100 bg-white p-6 sm:p-7 shadow-[0_4px_25px_rgba(0,0,0,0.03)] transition-all hover:shadow-[0_6px_30px_rgba(0,0,0,0.05)]">
      {/* Top Profile Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="relative h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 overflow-hidden rounded-full ring-4 ring-slate-100/90 shadow-sm">
            <Image
              src={profile.avatarUrl}
              alt={profile.name}
              width={72}
              height={72}
              className="h-full w-full object-cover"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-normal text-slate-500">{profile.email}</span>
            <h2 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 mt-0.5">
              {profile.name}
            </h2>
            <span className="text-[11px] font-normal text-slate-400 mt-1">
              Sign Up Date: {profile.signUpDate}
            </span>
          </div>
        </div>

        {/* Edit Button matching mockup */}
        <button
          onClick={onEdit}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-400 shadow-sm transition-all hover:border-slate-300 hover:text-slate-700 hover:scale-105 focus:outline-none"
          title="Edit profile"
          aria-label="Edit student profile"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Divider */}
      <div className="my-6 border-t border-slate-100/80" />

      {/* Four Metrics Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
        {/* Metric 1: Average Score */}
        <div className="flex flex-col">
          <div className="mb-2 text-slate-400">
            <BarChart2 className="h-4 w-4" />
          </div>
          <span className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
            {profile.stats.averageScore}%
          </span>
          <span className="text-xs font-normal text-slate-400 mt-1">Average Score</span>
        </div>

        {/* Metric 2: Courses Completed */}
        <div className="flex flex-col">
          <div className="mb-2 text-slate-400">
            <Package className="h-4 w-4" />
          </div>
          <span className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
            {profile.stats.coursesCompleted}
          </span>
          <span className="text-xs font-normal text-slate-400 mt-1">Courses Completed</span>
        </div>

        {/* Metric 3: Fastest Module Completion */}
        <div className="flex flex-col">
          <div className="mb-2 text-slate-400">
            <BookOpen className="h-4 w-4" />
          </div>
          <span className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
            {profile.stats.fastestModuleDays} days
          </span>
          <span className="text-xs font-normal text-slate-400 mt-1">Fastest Module Completion</span>
        </div>

        {/* Metric 4: Highest Quiz Score */}
        <div className="flex flex-col">
          <div className="mb-2 text-slate-400">
            <Trophy className="h-4 w-4" />
          </div>
          <span className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
            {profile.stats.highestQuizScore}%
          </span>
          <span className="text-xs font-normal text-slate-400 mt-1">Highest Quiz Score</span>
        </div>
      </div>
    </div>
  );
}
