import { describe, it, expect } from 'vitest';
import {
  initialStudentProfile,
  initialCertificates,
  initialEnrolledCourses,
  initialRecommendedCourses,
  initialScheduleEvents,
  initialHomeworkAssignments,
} from '@/features/student-lms/mock-data';

describe('Student LMS Mock Data & Logic', () => {
  it('loads student profile with correct Jordan Blake attributes', () => {
    expect(initialStudentProfile.name).toBe('Jordan Blake');
    expect(initialStudentProfile.email).toBe('jordan.blake96@gmail.com');
    expect(initialStudentProfile.stats.averageScore).toBe(92);
    expect(initialStudentProfile.stats.coursesCompleted).toBe(5);
    expect(initialStudentProfile.stats.fastestModuleDays).toBe(3);
    expect(initialStudentProfile.stats.highestQuizScore).toBe(98);
  });

  it('contains the two certificates from the mockup', () => {
    expect(initialCertificates).toHaveLength(2);
    expect(initialCertificates[0].title).toBe('Introduction to IT Fundamentals');
    expect(initialCertificates[0].certificateId).toBe('ITF-2023-00123');
    expect(initialCertificates[1].title).toBe('Basics of Design Principles - Beginner');
    expect(initialCertificates[1].certificateId).toBe('BDP-2023-00123');
  });

  it('contains the 4 primary enrolled courses with correct lesson stats', () => {
    expect(initialEnrolledCourses).toHaveLength(4);

    const productDesign = initialEnrolledCourses.find((c) => c.title === 'Product Design');
    expect(productDesign).toBeDefined();
    expect(productDesign?.completedLessons).toBe(3);
    expect(productDesign?.totalLessons).toBe(24);
    expect(productDesign?.progressPercent).toBe(23);

    const english = initialEnrolledCourses.find((c) => c.title === 'English for IT');
    expect(english?.completedLessons).toBe(40);
    expect(english?.totalLessons).toBe(42);
    expect(english?.progressPercent).toBe(96);

    const appDesign = initialEnrolledCourses.find((c) => c.title === 'App Design');
    expect(appDesign?.progressPercent).toBe(100);

    const designMgmt = initialEnrolledCourses.find((c) => c.title === 'Design Management');
    expect(designMgmt?.progressPercent).toBe(10);
  });

  it('contains the 4 recommended courses from "Other students also bought"', () => {
    expect(initialRecommendedCourses).toHaveLength(4);
    const titles = initialRecommendedCourses.map((c) => c.title);
    expect(titles).toContain('Hr Manager');
    expect(titles).toContain('Full-Stack advanced');
    expect(titles).toContain('Frontend basics');
    expect(titles).toContain('UX Writing');
  });

  it('contains schedule events for Sunday through Friday matching the timetable grid', () => {
    expect(initialScheduleEvents.length).toBeGreaterThan(5);

    // Verify Sunday 11:00 Design Management
    const sun11 = initialScheduleEvents.find(
      (e) => e.dayOfWeek === 0 && e.startHour === 11 && e.title === 'Design Management'
    );
    expect(sun11).toBeDefined();
    expect(sun11?.lessonTag).toBe('8/24');

    // Verify Tuesday 12:00 Product Design
    const tue12 = initialScheduleEvents.find(
      (e) => e.dayOfWeek === 2 && e.startHour === 12 && e.title === 'Product Design'
    );
    expect(tue12).toBeDefined();

    // Verify Friday 13:00 App Design
    const fri13 = initialScheduleEvents.find(
      (e) => e.dayOfWeek === 5 && e.startHour === 13 && e.title === 'App Design'
    );
    expect(fri13).toBeDefined();
  });

  it('contains homework assignments', () => {
    expect(initialHomeworkAssignments.length).toBeGreaterThanOrEqual(4);
  });
});
