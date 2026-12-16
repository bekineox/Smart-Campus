export interface StudentOrgProfile {
  id: string;
  slug?: string;
  name: string;
  category: string;
  dept: 'technology' | 'natural' | 'social' | 'cross';
  deptLabel: string;
  status: 'open' | 'selective';
  statusLabel: string;
  registrationOpen?: boolean;
  subLabel: string;
  meetingSchedule?: string;
  memberLabel: string;
  description: string;
  logo: string;
  cover: string;
  about: string;
  contact: string;
  presidentName?: string;
  presidentPhotoUrl?: string;
  requirements: string;
  featured?: boolean;
  featuredCols?: string;
}

export const CLUB_DIRECTORY_CATEGORIES = [
  { value: 'all', label: 'All Organizations' },
  { value: 'Academic Clubs', label: 'Academic Clubs' },
  { value: 'Technology Clubs', label: 'Technology Clubs' },
  { value: 'Cultural Organizations', label: 'Cultural Organizations' },
  { value: 'Sports Clubs', label: 'Sports Clubs' },
  { value: 'Arts and Creative Clubs', label: 'Arts & Creative' },
  { value: 'Social and Volunteer Organizations', label: 'Social & Volunteer' },
  { value: 'Professional Societies', label: 'Professional Societies' },
] as const;

export const STUDENT_ORGANIZATIONS: StudentOrgProfile[] = [
  {
    id: 'eng-innovation',
    name: 'AMU Engineering & Innovation Society',
    category: 'Technology Clubs',
    dept: 'technology',
    deptLabel: 'Institute of Technology',
    status: 'open',
    statusLabel: 'Open Membership',
    subLabel: 'Technology Clubs · Institute of Technology',
    meetingSchedule: 'Wednesdays · 17:00',
    memberLabel: '340+ active members',
    description:
      'Collaborative makerspace, peer coding workshops, and interdisciplinary hardware prototyping across campus.',
    logo: 'EI',
    cover: '/images/union/acad-cs.jpg',
    about:
      'Student-led technical collective focused on software engineering, embedded hardware, and collaborative campus prototyping.',
    contact: 'Bereket Solomon · Main Campus Lab B2',
    presidentName: 'Bereket Solomon',
    requirements: 'Open to all AMU students. Weekly studio sessions on Wednesdays.',
    featured: true,
    featuredCols: 'lg:col-span-7',
  },
  {
    id: 'debate-forum',
    name: 'AMU Debate & Civic Forum',
    category: 'Academic Clubs',
    dept: 'social',
    deptLabel: 'Social Sciences',
    status: 'open',
    statusLabel: 'Open Membership',
    subLabel: 'Academic Clubs · Social Sciences',
    meetingSchedule: 'Fridays · 16:30',
    memberLabel: '215+ active members',
    description:
      'Parliamentary debate, public policy roundtables, and inter-university speaking tournaments.',
    logo: 'DF',
    cover: '/images/union/clubs-debate.jpg',
    about:
      'Fosters critical inquiry, parliamentary debate, and public policy dialogue across faculties.',
    contact: 'Tigist Alemu · Chamo Campus Hall 4',
    presidentName: 'Tigist Alemu',
    requirements: 'Open membership. Weekly debate rounds on Fridays.',
    featured: true,
    featuredCols: 'lg:col-span-5',
  },
  {
    id: 'nech-sar-volunteer',
    name: 'Nech Sar Environmental & Volunteer Network',
    category: 'Social and Volunteer Organizations',
    dept: 'cross',
    deptLabel: 'Cross-Campus',
    status: 'open',
    statusLabel: 'Open Membership',
    subLabel: 'Social & Volunteer · Recently Added',
    meetingSchedule: 'Saturdays · 09:00',
    memberLabel: '185+ active members',
    description:
      'Campus reforestation, Lake Chamo conservation outreach, and peer orientation support.',
    logo: 'NS',
    cover: '/images/union/clubs-volunteer-cover.jpg',
    about:
      'Coordinates campus greening, Lake Chamo conservation initiatives, and peer mentorship.',
    contact: 'Elias Haile · Student Union Annex',
    presidentName: 'Elias Haile',
    requirements: 'Open to all students committed to weekend community outreach.',
  },
  {
    id: 'cultural-ensemble',
    name: 'Rift Valley Cultural & Heritage Ensemble',
    category: 'Cultural Organizations',
    dept: 'cross',
    deptLabel: 'Cross-Campus',
    status: 'open',
    statusLabel: 'Open Membership',
    subLabel: 'Cultural Organizations · Cross-Campus',
    meetingSchedule: 'Tue & Thu · 16:30',
    memberLabel: '160+ active members',
    description:
      'Traditional music, heritage showcases, and cross-cultural student dialogue events.',
    logo: 'RV',
    cover: '/images/union/clubs-cultural-cover.jpg',
    about:
      'Celebrates Ethiopian cultural heritage through traditional music, dance, and storytelling.',
    contact: 'Rahel Tadesse · Main Amphitheater',
    presidentName: 'Rahel Tadesse',
    requirements: 'Open rehearsals every Tuesday and Thursday afternoon.',
  },
  {
    id: 'athletics-collective',
    name: 'AMU Athletics & Football Collective',
    category: 'Sports Clubs',
    dept: 'cross',
    deptLabel: 'Cross-Campus',
    status: 'selective',
    statusLabel: 'Application Required',
    subLabel: 'Sports Clubs · Application Required',
    meetingSchedule: 'Mon, Wed & Sat · 16:00',
    memberLabel: '270+ active members',
    description:
      'Inter-college football leagues, track training, and weekend recreational tournaments.',
    logo: 'AC',
    cover: '/images/union/clubs-athletics-cover.jpg',
    about:
      'Organizes inter-college football leagues, track training, and campus fitness events.',
    contact: 'Samuel Bekele · Main Stadium Office',
    presidentName: 'Samuel Bekele',
    requirements: 'Tryouts held at the start of each semester.',
  },
  {
    id: 'visual-arts',
    name: 'AMU Architecture & Visual Arts Studio',
    category: 'Arts and Creative Clubs',
    dept: 'technology',
    deptLabel: 'Institute of Technology',
    status: 'open',
    statusLabel: 'Open Membership',
    subLabel: 'Arts & Creative · Recently Added',
    meetingSchedule: 'Thursdays · 17:00',
    memberLabel: '130+ active members',
    description:
      'Photography walks, sketching workshops, campus exhibitions, and literary zines.',
    logo: 'VA',
    cover: '/images/union/clubs-arts-cover.jpg',
    about:
      'Brings together student photographers, painters, illustrators, and writers for campus exhibitions.',
    contact: 'Bethelhem Tsegaye · Design Studio 1',
    presidentName: 'Bethelhem Tsegaye',
    requirements: 'Open membership; portfolio optional.',
  },
];
