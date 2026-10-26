'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search,
  Bell,
  ChevronDown,
  GraduationCap,
  Sparkles,
  LogOut,
  User,
  Award,
  AlertCircle,
  X,
  CheckCircle2,
  Calendar,
  BookOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { StudentProfileData } from '../types';

interface StudentNavbarProps {
  activeTab: 'homework' | 'courses' | 'schedule' | 'support';
  onTabChange: (tab: 'homework' | 'courses' | 'schedule' | 'support') => void;
  profile: StudentProfileData;
  onOpenEditProfile: () => void;
  onOpenCertificates: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function StudentNavbar({
  activeTab,
  onTabChange,
  profile,
  onOpenEditProfile,
  onOpenCertificates,
  searchQuery,
  onSearchChange,
}: StudentNavbarProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const notifications = [
    {
      id: '1',
      title: 'Assignment Graded',
      message: 'Your App Design interactive prototype received 98/100.',
      time: '10m ago',
      unread: true,
      type: 'academic',
    },
    {
      id: '2',
      title: 'Upcoming Class',
      message: 'Product Design (Lesson 9/24) starts in 45 minutes.',
      time: '45m ago',
      unread: true,
      type: 'schedule',
    },
    {
      id: '3',
      title: 'Campus Facility Update',
      message: 'Water filtration maintenance completed in Block B.',
      time: '2h ago',
      unread: false,
      type: 'campus',
    },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-100 bg-white/95 backdrop-blur-md shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all">
      <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between px-4 sm:px-8">
        {/* Left: Brand + Navigation Tabs */}
        <div className="flex items-center gap-8 lg:gap-12">
          {/* Logo */}
          <Link
            href="/student/dashboard"
            className="group flex items-center gap-2.5 transition-transform hover:scale-[1.02]"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-slate-900 to-slate-800 text-white shadow-sm ring-1 ring-slate-900/10 transition-colors group-hover:from-emerald-950 group-hover:to-slate-900">
              <GraduationCap className="h-5 w-5 text-emerald-400 transition-transform group-hover:rotate-6" />
              <div className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans text-[19px] font-bold tracking-tight text-slate-900">
                Learn<span className="font-extrabold text-emerald-600">Sphere</span>
              </span>
              <span className="text-[10px] font-medium tracking-wider text-slate-400 uppercase -mt-1">
                Smart Campus
              </span>
            </div>
          </Link>

          {/* Navigation links matching mockup */}
          <nav className="hidden items-center space-x-1 sm:flex md:space-x-2" aria-label="Student Navigation">
            <button
              onClick={() => onTabChange('homework')}
              className={cn(
                'relative px-3.5 py-2 text-[14px] font-medium transition-colors hover:text-slate-900',
                activeTab === 'homework'
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-500'
              )}
            >
              Homework
              {activeTab === 'homework' && (
                <span className="absolute bottom-[-18px] left-0 right-0 h-[2.5px] rounded-full bg-emerald-500" />
              )}
            </button>

            <button
              onClick={() => onTabChange('courses')}
              className={cn(
                'relative px-3.5 py-2 text-[14px] font-medium transition-colors hover:text-slate-900',
                activeTab === 'courses'
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-500'
              )}
            >
              My courses
              {activeTab === 'courses' && (
                <span className="absolute bottom-[-18px] left-0 right-0 h-[2.5px] rounded-full bg-emerald-500" />
              )}
            </button>

            <button
              onClick={() => onTabChange('schedule')}
              className={cn(
                'relative px-3.5 py-2 text-[14px] font-medium transition-colors hover:text-slate-900',
                activeTab === 'schedule'
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-500'
              )}
            >
              Schedule
              {activeTab === 'schedule' && (
                <span className="absolute bottom-[-18px] left-0 right-0 h-[2.5px] rounded-full bg-emerald-500" />
              )}
            </button>

            <button
              onClick={() => onTabChange('support')}
              className={cn(
                'relative px-3.5 py-2 text-[14px] font-medium transition-colors hover:text-slate-900',
                activeTab === 'support'
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-500'
              )}
            >
              Support
              {activeTab === 'support' && (
                <span className="absolute bottom-[-18px] left-0 right-0 h-[2.5px] rounded-full bg-emerald-500" />
              )}
            </button>
          </nav>
        </div>

        {/* Right: Search, Notifications, Profile Chip */}
        <div className="flex items-center gap-3 sm:gap-5">
          {/* Search Trigger / Input */}
          <div className="relative">
            {searchOpen ? (
              <div className="relative flex items-center">
                <Search className="absolute left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search courses, lessons, schedule..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  autoFocus
                  className="h-9 w-48 rounded-full border border-slate-200 bg-slate-50 pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:w-64 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all sm:w-64 sm:text-sm"
                />
                <button
                  onClick={() => setSearchOpen(false)}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setSearchOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                aria-label="Open search"
              >
                <Search className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Notifications Bell */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>

            {/* Notification Popover */}
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-100 bg-white p-3 shadow-xl ring-1 ring-black/5 animate-in fade-in-50 zoom-in-95 z-50">
                <div className="flex items-center justify-between border-b border-slate-100 px-2 pb-2">
                  <h4 className="text-sm font-semibold text-slate-900">Notifications</h4>
                  <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                    2 new
                  </span>
                </div>
                <div className="mt-2 divide-y divide-slate-50 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={cn(
                        'flex flex-col gap-1 rounded-xl p-2.5 transition-colors hover:bg-slate-50',
                        n.unread && 'bg-emerald-50/40'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">{n.title}</span>
                        <span className="text-[10px] text-slate-400">{n.time}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{n.message}</p>
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-100 pt-2 text-center">
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      onTabChange('support');
                    }}
                    className="text-xs font-medium text-emerald-600 hover:underline"
                  >
                    View Campus Support Desk →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Chip */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2.5 rounded-full p-1 pl-1.5 pr-2 transition-colors hover:bg-slate-100 focus:outline-none"
              aria-label="User Profile Menu"
            >
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-emerald-500/30">
                <Image
                  src={profile.avatarUrl}
                  alt={profile.name}
                  width={36}
                  height={36}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-[13px] font-bold leading-tight text-slate-900">{profile.name}</p>
                <p className="text-[11px] font-medium leading-tight text-slate-400">{profile.role}</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {/* Profile Menu Dropdown */}
            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl ring-1 ring-black/5 animate-in fade-in-50 zoom-in-95 z-50">
                <div className="flex items-center gap-3 border-b border-slate-100 p-3">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-emerald-500/20">
                    <Image
                      src={profile.avatarUrl}
                      alt={profile.name}
                      width={44}
                      height={44}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{profile.name}</p>
                    <p className="text-xs text-slate-400 truncate">{profile.email}</p>
                    <span className="mt-0.5 inline-block text-[10px] font-semibold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.5 rounded">
                      Smart Campus Scholar
                    </span>
                  </div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      onOpenEditProfile();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <User className="h-4 w-4 text-slate-400" />
                    Edit Profile Details
                  </button>
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      onOpenCertificates();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <Award className="h-4 w-4 text-slate-400" />
                    View Certificates & Badges
                  </button>
                  <Link
                    href="/student/report-issue"
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <AlertCircle className="h-4 w-4 text-slate-400" />
                    Report Campus Issue
                  </Link>
                </div>

                <div className="border-t border-slate-100 pt-1">
                  <Link
                    href="/login"
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <LogOut className="h-4 w-4 text-rose-500" />
                    Sign Out
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Tab Bar */}
      <div className="flex border-t border-slate-100 px-4 py-2 sm:hidden justify-around bg-slate-50/80 text-xs">
        <button
          onClick={() => onTabChange('homework')}
          className={cn(
            'flex flex-col items-center py-1 font-medium',
            activeTab === 'homework' ? 'text-emerald-600 font-bold' : 'text-slate-500'
          )}
        >
          <BookOpen className="h-4 w-4 mb-0.5" />
          Homework
        </button>
        <button
          onClick={() => onTabChange('courses')}
          className={cn(
            'flex flex-col items-center py-1 font-medium',
            activeTab === 'courses' ? 'text-emerald-600 font-bold' : 'text-slate-500'
          )}
        >
          <Sparkles className="h-4 w-4 mb-0.5" />
          My Courses
        </button>
        <button
          onClick={() => onTabChange('schedule')}
          className={cn(
            'flex flex-col items-center py-1 font-medium',
            activeTab === 'schedule' ? 'text-emerald-600 font-bold' : 'text-slate-500'
          )}
        >
          <Calendar className="h-4 w-4 mb-0.5" />
          Schedule
        </button>
        <button
          onClick={() => onTabChange('support')}
          className={cn(
            'flex flex-col items-center py-1 font-medium',
            activeTab === 'support' ? 'text-emerald-600 font-bold' : 'text-slate-500'
          )}
        >
          <AlertCircle className="h-4 w-4 mb-0.5" />
          Support
        </button>
      </div>
    </header>
  );
}
