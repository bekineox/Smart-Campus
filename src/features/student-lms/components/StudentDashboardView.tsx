'use client';

import React, { useState } from 'react';
import {
  initialStudentProfile,
  initialCertificates,
  initialEnrolledCourses,
  initialRecommendedCourses,
  initialScheduleEvents,
  initialHomeworkAssignments,
} from '../mock-data';
import {
  StudentProfileData,
  StudentCertificate,
  EnrolledCourse,
  RecommendedCourse,
  ScheduleEvent,
} from '../types';
import { StudentNavbar } from './StudentNavbar';
import { StudentProfileCard } from './StudentProfileCard';
import { CertificatesCard } from './CertificatesCard';
import { MyCoursesGrid } from './MyCoursesGrid';
import { RecommendedCoursesGrid } from './RecommendedCoursesGrid';
import { ScheduleTimetable } from './ScheduleTimetable';
import { HomeworkTab } from './HomeworkTab';
import { SupportTab } from './SupportTab';
import { CourseDetailModal } from './CourseDetailModal';
import { CertificatePreviewModal } from './CertificatePreviewModal';
import { EventDetailModal } from './EventDetailModal';
import { EditProfileModal } from './EditProfileModal';

export function StudentDashboardView() {
  const [activeTab, setActiveTab] = useState<'courses' | 'schedule' | 'homework' | 'support'>('courses');
  const [profile, setProfile] = useState<StudentProfileData>(initialStudentProfile);
  const [certificates, setCertificates] = useState<StudentCertificate[]>(initialCertificates);
  const [courses, setCourses] = useState<EnrolledCourse[]>(initialEnrolledCourses);
  const [recommendedCourses, setRecommendedCourses] = useState<RecommendedCourse[]>(initialRecommendedCourses);
  const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[]>(initialScheduleEvents);
  const [homeworkList, setHomeworkList] = useState(initialHomeworkAssignments);

  // Modals state
  const [selectedCourse, setSelectedCourse] = useState<EnrolledCourse | RecommendedCourse | null>(null);
  const [selectedCertificate, setSelectedCertificate] = useState<StudentCertificate | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<ScheduleEvent | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCourses = courses.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredRecommended = recommendedCourses.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredEvents = scheduleEvents.filter((e) =>
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.room.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.instructor.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleUpdateProfile = (updated: Partial<StudentProfileData>) => {
    setProfile((prev) => ({ ...prev, ...updated }));
  };

  const handleUploadWork = (id: string) => {
    setHomeworkList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'Submitted' } : item))
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 font-sans selection:bg-emerald-500 selection:text-white">
      {/* Top Navigation Bar matching Mockup */}
      <StudentNavbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        profile={profile}
        onOpenEditProfile={() => setIsEditProfileOpen(true)}
        onOpenCertificates={() => setSelectedCertificate(certificates[0])}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Main Content Body */}
      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 space-y-8 animate-in fade-in-50 duration-300">
        {/* Tab 1: My Courses (Default Screen in Mockup) */}
        {activeTab === 'courses' && (
          <div className="space-y-8">
            {/* Top Row: Profile & Stats (65%) + Certificates (35%) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <StudentProfileCard
                  profile={profile}
                  onEdit={() => setIsEditProfileOpen(true)}
                />
              </div>
              <div className="lg:col-span-4">
                <CertificatesCard
                  certificates={certificates}
                  onSelectCertificate={setSelectedCertificate}
                />
              </div>
            </div>

            {/* Middle Section: My Courses */}
            <MyCoursesGrid
              courses={filteredCourses}
              onSelectCourse={setSelectedCourse}
            />

            {/* Bottom Section: Other students also bought */}
            <RecommendedCoursesGrid
              courses={filteredRecommended}
              onSelectCourse={setSelectedCourse}
            />
          </div>
        )}

        {/* Tab 2: Schedule (Second Screen in Mockup) */}
        {activeTab === 'schedule' && (
          <ScheduleTimetable
            events={filteredEvents}
            onSelectEvent={setSelectedEvent}
          />
        )}

        {/* Tab 3: Homework */}
        {activeTab === 'homework' && (
          <HomeworkTab
            assignments={homeworkList}
            onUploadWork={handleUploadWork}
          />
        )}

        {/* Tab 4: Support (Smart Campus Hub) */}
        {activeTab === 'support' && (
          <SupportTab />
        )}
      </main>

      {/* Modals */}
      <CourseDetailModal
        course={selectedCourse}
        onClose={() => setSelectedCourse(null)}
      />

      <CertificatePreviewModal
        certificate={selectedCertificate}
        studentName={profile.name}
        onClose={() => setSelectedCertificate(null)}
      />

      <EventDetailModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />

      <EditProfileModal
        profile={profile}
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        onSave={handleUpdateProfile}
      />
    </div>
  );
}
