export type CourseCategory = 'Design' | 'Languages' | 'Development' | 'Recruitment' | 'Management' | 'Science';

export interface EnrolledCourse {
  id: string;
  title: string;
  category: CourseCategory;
  badgeLabel: string;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  gradientFrom: string;
  gradientTo: string;
  accentColor: string;
  textColor: string;
  watermarkType: 'pills' | 'clover' | 'waves' | 'star';
  instructor: {
    name: string;
    role: string;
    avatar: string;
  };
  description: string;
  nextLessonTitle: string;
  nextLessonTime: string;
}

export interface RecommendedCourse {
  id: string;
  title: string;
  category: CourseCategory;
  badgeLabel: string;
  gradientFrom: string;
  gradientTo: string;
  watermarkType: 'floral' | 'waves' | 'circles' | 'fluid';
  studentsCount: number;
  rating: number;
  price: string;
}

export interface StudentCertificate {
  id: string;
  title: string;
  certificateId: string;
  issuedDate: string;
  issuer: string;
  grade: string;
  downloadUrl?: string;
}

export interface ScheduleEvent {
  id: string;
  courseId: string;
  title: string;
  lessonTag: string; // e.g. "8/24"
  dayOfWeek: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  dayName: 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  dateNumber: number; // e.g. 11, 12, ...
  startHour: number; // e.g. 11 for 11:00
  durationHours: number; // default 1
  colorTheme: 'pink' | 'purple' | 'yellow' | 'teal';
  room: string;
  instructor: string;
  zoomUrl?: string;
}

export interface HomeworkAssignment {
  id: string;
  courseTitle: string;
  title: string;
  dueDate: string;
  status: 'Pending' | 'Submitted' | 'Graded';
  score?: string;
  badgeColor: string;
}

export interface StudentStats {
  averageScore: number;
  coursesCompleted: number;
  fastestModuleDays: number;
  highestQuizScore: number;
}

export interface StudentProfileData {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: string;
  signUpDate: string;
  stats: StudentStats;
}
