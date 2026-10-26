'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  PlusCircle,
  ThumbsUp,
  CheckCircle2,
  Clock,
  PhoneCall,
  ShieldAlert,
  Wifi,
  Droplets,
  Zap,
  Building,
  ArrowRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function SupportTab() {
  const [upvotedIds, setUpvotedIds] = useState<string[]>([]);

  const handleUpvote = (id: string) => {
    if (upvotedIds.includes(id)) {
      setUpvotedIds(upvotedIds.filter((item) => item !== id));
    } else {
      setUpvotedIds([...upvotedIds, id]);
    }
  };

  const facilityStatus = [
    { name: 'Campus WiFi & Eduroam', icon: Wifi, status: 'Operational', color: 'text-emerald-600 bg-emerald-50' },
    { name: 'Water Distribution (East Wing)', icon: Droplets, status: 'Scheduled Check', color: 'text-amber-600 bg-amber-50' },
    { name: 'Power Grid & Solar Substations', icon: Zap, status: 'Operational', color: 'text-emerald-600 bg-emerald-50' },
    { name: 'Dormitory Facilities & Heating', icon: Building, status: 'Operational', color: 'text-emerald-600 bg-emerald-50' },
  ];

  const recentCampusIssues = [
    {
      id: 'iss-1',
      title: 'Main Library 3rd Floor AC Unit Low Airflow',
      category: 'Classroom',
      location: 'Block C, Room 304',
      reportedAt: '1h ago',
      votes: 18,
      status: 'IN_PROGRESS',
    },
    {
      id: 'iss-2',
      title: 'Dormitory B Water Pressure Low in Showers',
      category: 'Water',
      location: 'Dormitory B, 4th Floor',
      reportedAt: '3h ago',
      votes: 42,
      status: 'ASSIGNED',
    },
    {
      id: 'iss-3',
      title: 'Projector HDMI port flickering in Hall A',
      category: 'Electricity',
      location: 'Main Science Hall A',
      reportedAt: '5h ago',
      votes: 9,
      status: 'REPORTED',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner with Action */}
      <div className="flex flex-col gap-4 rounded-[22px] border border-emerald-100 bg-gradient-to-r from-emerald-50 via-teal-50 to-white p-6 sm:flex-row sm:items-center sm:justify-between shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Smart Campus Facility & Academic Desk
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Need Help or Found an Issue on Campus?
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-xl">
            Report facility issues, monitor maintenance tickets in real time, or reach academic coordinators directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/student/report-issue"
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-emerald-600 hover:shadow-md"
          >
            <PlusCircle className="h-4 w-4" />
            Report Issue
          </Link>
          <Link
            href="/student/my-reports"
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50"
          >
            My Reports
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Active Campus Issues (2 cols) */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Trending Campus Issues</h3>
            <Link
              href="/student/issues"
              className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
            >
              Browse all issues <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {recentCampusIssues.map((issue) => {
              const hasUpvoted = upvotedIds.includes(issue.id);
              const voteCount = issue.votes + (hasUpvoted ? 1 : 0);

              return (
                <div
                  key={issue.id}
                  className="flex items-center justify-between rounded-[18px] border border-slate-100 bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="min-w-0 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {issue.category}
                      </span>
                      <span className="text-xs text-slate-400">• {issue.location}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 mt-1 truncate">
                      {issue.title}
                    </h4>
                    <span className="text-[11px] text-slate-400 mt-0.5 block">
                      Reported {issue.reportedAt}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => handleUpvote(issue.id)}
                      className={cn(
                        'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all',
                        hasUpvoted
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      )}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>{voteCount}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Live Facility Posture & Emergency */}
        <div className="space-y-5">
          <div className="rounded-[22px] border border-slate-100 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Campus Infrastructure Status</h3>
            <div className="space-y-3">
              {facilityStatus.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-slate-400" />
                      <span className="text-xs font-medium text-slate-700">{item.name}</span>
                    </div>
                    <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-full', item.color)}>
                      {item.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[22px] border border-rose-100 bg-rose-50/60 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
              <ShieldAlert className="h-4 w-4" />
              <span>Campus Security & Emergency</span>
            </div>
            <p className="text-xs text-rose-800/80 mt-1.5 leading-relaxed">
              For immediate campus security or emergency facility hazard reports, contact our 24/7 hotline:
            </p>
            <div className="mt-3 flex items-center gap-2 text-sm font-bold text-rose-900 bg-white/80 rounded-xl p-2.5">
              <PhoneCall className="h-4 w-4 text-rose-600" />
              <span>+1 (800) 555-CAMPUS (2267)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
