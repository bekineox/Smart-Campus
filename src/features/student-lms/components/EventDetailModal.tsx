'use client';

import React from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  User,
  Video,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { ScheduleEvent } from '../types';

interface EventDetailModalProps {
  event: ScheduleEvent | null;
  onClose: () => void;
}

export function EventDetailModal({ event, onClose }: EventDetailModalProps) {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in-50">
      <div className="relative w-full max-w-lg rounded-[24px] bg-white p-6 sm:p-7 shadow-2xl animate-in zoom-in-95">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-800 transition-colors"
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
            Lesson {event.lessonTag}
          </span>
          <span className="text-xs text-slate-400">Scheduled Class</span>
        </div>

        <h3 className="text-xl font-bold tracking-tight text-slate-900">
          {event.title}
        </h3>

        <div className="mt-5 space-y-3.5 divide-y divide-slate-100 text-xs">
          <div className="flex items-center gap-3 pt-2">
            <Clock className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="text-slate-700 font-medium">
              {event.dayName}, April {event.dateNumber} • {event.startHour}:00 - {event.startHour + event.durationHours}:00
            </span>
          </div>

          <div className="flex items-center gap-3 pt-3.5">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="text-slate-700 font-medium">{event.room}</span>
          </div>

          <div className="flex items-center gap-3 pt-3.5">
            <User className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="text-slate-700 font-medium">Instructor: {event.instructor}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {event.zoomUrl && (
            <a
              href={event.zoomUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-emerald-600 transition-colors shadow-sm"
            >
              <Video className="h-4 w-4" />
              Join Live Classroom Stream
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          <button
            onClick={onClose}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileText className="h-4 w-4 text-slate-400" />
            Download Lecture Notes & Syllabus (PDF)
          </button>
        </div>
      </div>
    </div>
  );
}
