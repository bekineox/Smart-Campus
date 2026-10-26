'use client';

import React from 'react';
import Image from 'next/image';
import {
  X,
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  PlayCircle,
  FileText,
  User,
  ExternalLink,
} from 'lucide-react';
import { EnrolledCourse, RecommendedCourse } from '../types';

interface CourseDetailModalProps {
  course: EnrolledCourse | RecommendedCourse | null;
  onClose: () => void;
}

export function CourseDetailModal({ course, onClose }: CourseDetailModalProps) {
  if (!course) return null;

  const isEnrolled = 'completedLessons' in course;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in-50">
      <div className="relative w-full max-w-2xl rounded-[24px] bg-white p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-800 transition-colors"
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Course Header Banner */}
        <div
          style={{
            background: `linear-gradient(135deg, ${course.gradientFrom} 0%, ${course.gradientTo} 100%)`,
          }}
          className="rounded-[20px] p-6 mb-6 relative overflow-hidden"
        >
          <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-slate-800 backdrop-blur-sm">
            {course.badgeLabel}
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-2">
            {course.title}
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-md">
            {isEnrolled
              ? (course as EnrolledCourse).description
              : 'Accredited university syllabus designed for industry-ready mastery and practical portfolio development.'}
          </p>

          {isEnrolled && (
            <div className="mt-4 flex items-center gap-4 bg-white/80 backdrop-blur-sm p-3 rounded-xl max-w-sm">
              <div className="flex-1">
                <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1">
                  <span>Progress</span>
                  <span>{(course as EnrolledCourse).progressPercent}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${(course as EnrolledCourse).progressPercent}%` }}
                  />
                </div>
              </div>
              <span className="text-xs font-bold text-slate-600">
                {(course as EnrolledCourse).completedLessons}/{(course as EnrolledCourse).totalLessons} Lessons
              </span>
            </div>
          )}
        </div>

        {/* Content Details */}
        <div className="space-y-6">
          {isEnrolled && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3">Course Instructor</h3>
              <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl">
                <div className="relative h-12 w-12 rounded-full overflow-hidden shrink-0 ring-2 ring-emerald-500/20">
                  <Image
                    src={(course as EnrolledCourse).instructor.avatar}
                    alt={(course as EnrolledCourse).instructor.name}
                    width={48}
                    height={48}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    {(course as EnrolledCourse).instructor.name}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {(course as EnrolledCourse).instructor.role}
                  </p>
                </div>
              </div>
            </div>
          )}

          {isEnrolled && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3">Upcoming Session</h3>
              <div className="flex items-center justify-between border border-slate-100 rounded-xl p-4 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <PlayCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {(course as EnrolledCourse).nextLessonTitle}
                    </h4>
                    <span className="text-xs text-slate-500">
                      {(course as EnrolledCourse).nextLessonTime}
                    </span>
                  </div>
                </div>

                <button className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Join Room
                </button>
              </div>
            </div>
          )}

          {!isEnrolled && (
            <div className="border border-slate-100 rounded-xl p-4 bg-slate-50">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-slate-500 font-medium">Standard Tuition</span>
                <span className="text-xl font-bold text-slate-900">
                  {(course as RecommendedCourse).price}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                Full semester access including live workshops, direct instructor feedback, and verified certificate upon completion.
              </p>
              <button
                onClick={onClose}
                className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-emerald-600 transition-colors shadow-sm"
              >
                Enroll in Course
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
