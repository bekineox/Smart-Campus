export interface PublicAdvisoryItem {
  id: string;
  title: string;
  message: string;
  severity: 'INFO' | 'MAINTENANCE' | 'EMERGENCY';
  audience: string;
  pinBanner: boolean;
  departmentName?: string | null;
  createdAt: string;
  expiresAt?: string | null;
}

export interface UnionEventItem {
  id: string;
  title: string;
  category: 'Town Hall' | 'Cultural' | 'Workshop' | 'Sports' | 'Career';
  dateLabel: string;
  timeLabel: string;
  venue: string;
  rsvpCount: number;
  capacity: number;
  organizer: string;
  summary: string;
  isFeatured?: boolean;
}

export interface ClubDirectoryItem {
  id: string;
  name: string;
  category: 'Academic' | 'Technology' | 'Arts & Culture' | 'Sports' | 'Community';
  membersCount: number;
  schedule: string;
  location: string;
  status: 'Open to Join' | 'Tryouts Open' | 'Recruiting Leads';
  description: string;
  image?: string;
  imageAlt?: string;
}

export interface StudentProposalItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  supporters: number;
  goal: number;
  status: 'Under Review' | 'In Committee' | 'Approved';
  submittedBy: string;
}

export interface UnionPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface UnionRepresentative {
  id: string;
  name: string;
  role: string;
  faculty: string;
  officeHours: string;
  room: string;
  focus: string;
  initials: string;
}

export interface UnionResourceItem {
  id: string;
  title: string;
  category: 'Governance' | 'Welfare' | 'Clubs' | 'Safety';
  description: string;
  meta: string;
  href: string;
}

export interface MapIssueMarker {
  id: string;
  building: string;
  title: string;
  detail: string;
  status: 'In Progress' | 'Investigating' | 'Resolved' | 'Urgent';
  tone: 'secondary' | 'primary' | 'error';
  top: string;
  left: string;
  tooltipSide: 'left' | 'right';
  department: string;
  updatedAgo: string;
  affected: string;
}

export interface LifecycleStage {
  step: number;
  label: string;
  sublabel: string;
  statusBadge: string;
  statusText: string;
  description: string;
}

export interface BoardIssueCard {
  id: string;
  status: 'In progress' | 'Investigating' | 'Resolved' | 'Assigned';
  statusStyle: 'secondary' | 'primary' | 'neutral';
  updated: string;
  title: string;
  description: string;
  location: string;
  category:
    | 'Dormitories'
    | 'Classrooms & Labs'
    | 'Dining'
    | 'Power & Water'
    | 'Safety'
    | 'Outdoor Areas';
  secondaryCategory?:
    | 'Dormitories'
    | 'Classrooms & Labs'
    | 'Dining'
    | 'Power & Water'
    | 'Safety'
    | 'Outdoor Areas';
  footerMeta: string;
  isVerified?: boolean;
  icon: 'apartment' | 'school' | 'library' | 'restaurant';
}

export const FALLBACK_PUBLIC_ADVISORIES: PublicAdvisoryItem[] = [
  {
    id: 'union-notice-1',
    title: 'Finals Week 24/7 Library & Shuttle Extension',
    message:
      'Union advocacy secured extended North & West quiet study halls plus 20-minute night shuttle loops through Dec 22.',
    severity: 'INFO',
    audience: 'STUDENTS',
    pinBanner: true,
    departmentName: 'Student Union Executive',
    createdAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
  },
  {
    id: 'union-notice-2',
    title: 'Dormitory A Riser Pressure Scheduled Tune-Up',
    message:
      'Water & Sanitation crews are balancing floors 3–5 booster valves today from 14:00 to 16:00 with minimal disruption.',
    severity: 'MAINTENANCE',
    audience: 'ALL',
    pinBanner: true,
    departmentName: 'Water & Sanitation',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'union-notice-3',
    title: 'Spring Club Grant & Space Allocation Window Open',
    message:
      'Registered student clubs can submit spring activity budgets and Student Center room requests before Friday 17:00.',
    severity: 'INFO',
    audience: 'STUDENTS',
    pinBanner: false,
    departmentName: 'Clubs & Societies Board',
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
];

export const UPCOMING_EVENTS: UnionEventItem[] = [
  {
    id: 'evt-townhall',
    title: 'Winter Campus Town Hall & Q&A',
    category: 'Town Hall',
    dateLabel: 'Thu, Dec 17',
    timeLabel: '16:30 – 18:00',
    venue: 'Student Center Main Hall',
    rsvpCount: 184,
    capacity: 240,
    organizer: 'Student Union Council',
    summary:
      'Open floor with Union executives and Campus Facilities leads on dining feedback, dorm heating, and 2027 priorities.',
    isFeatured: true,
  },
  {
    id: 'evt-hackathon',
    title: 'Campus Hack Night: Build for Student Life',
    category: 'Workshop',
    dateLabel: 'Fri, Dec 18',
    timeLabel: '18:00 – 22:30',
    venue: 'Innovation Hub, 2nd Floor',
    rsvpCount: 92,
    capacity: 110,
    organizer: 'Tech & Robotics Society',
    summary:
      'Team up with designers and builders to prototype campus tools. Free dinner, mentorship, and union micro-grants.',
  },
  {
    id: 'evt-winterfest',
    title: 'Acoustic Courtyard & Hot Cocoa Night',
    category: 'Cultural',
    dateLabel: 'Sat, Dec 19',
    timeLabel: '19:00 – 21:30',
    venue: 'Central Quad Amphitheater',
    rsvpCount: 268,
    capacity: 320,
    organizer: 'Arts & Music Collective',
    summary:
      'Student bands, open mic sets, and warm drinks hosted with the Campus Sustainability Club.',
  },
  {
    id: 'evt-intramural',
    title: 'Inter-Faculty 5v5 Futsal Cup',
    category: 'Sports',
    dateLabel: 'Sun, Dec 20',
    timeLabel: '13:00 – 17:30',
    venue: 'Sports Pavilion Court A',
    rsvpCount: 140,
    capacity: 160,
    organizer: 'Athletics & Recreation Union',
    summary:
      'Eight faculty squads competing for the Winter Shield. Spectators welcome with student ID.',
  },
];

export const CLUB_CATEGORIES = [
  'All Clubs',
  'Technology',
  'Arts & Culture',
  'Academic',
  'Sports',
  'Community',
] as const;

export const CLUB_DIRECTORY: ClubDirectoryItem[] = [
  {
    id: 'club-tech',
    name: 'ACM & Builders Collective',
    category: 'Technology',
    membersCount: 310,
    schedule: 'Wednesdays · 17:30',
    location: 'Engineering Wing 204',
    status: 'Open to Join',
    image: '/images/union/acad-cs.jpg',
    imageAlt: 'Computer science students collaborating on campus software projects',
    description:
      'Weekly coding jams, open-source campus projects, and peer technical interview prep.',
  },
  {
    id: 'club-green',
    name: 'Campus Sustainability & Green Action',
    category: 'Community',
    membersCount: 185,
    schedule: 'Tuesdays · 16:00',
    location: 'Student Center Room 108',
    status: 'Recruiting Leads',
    image: '/images/union/activities-greening.jpg',
    imageAlt: 'Students planting trees and maintaining green spaces on campus',
    description:
      'Zero-waste dining campaigns, campus bike share advocacy, and solar lighting audits.',
  },
  {
    id: 'club-debate',
    name: 'Debate & Policy Forum',
    category: 'Academic',
    membersCount: 142,
    schedule: 'Thursdays · 18:00',
    location: 'Humanities Lecture Hall B',
    status: 'Open to Join',
    image: '/images/union/clubs-debate.jpg',
    imageAlt: 'Students speaking during an inter-faculty debate forum',
    description:
      'Parliamentary debate workshops, inter-university tournaments, and student policy briefs.',
  },
  {
    id: 'club-arts',
    name: 'Campus Lens & Creative Studio',
    category: 'Arts & Culture',
    membersCount: 224,
    schedule: 'Fridays · 15:30',
    location: 'Media Lab 102',
    status: 'Open to Join',
    image: '/images/union/activities-studio-art.jpg',
    imageAlt: 'Students creating photography and studio art works',
    description:
      'Photography walks, documentary storytelling, and visual coverage of student union events.',
  },
  {
    id: 'club-mountaineers',
    name: 'Outdoor & Trailblazers Club',
    category: 'Sports',
    membersCount: 276,
    schedule: 'Saturdays · 08:00',
    location: 'Sports Pavilion Gate',
    status: 'Tryouts Open',
    image: '/images/union/clubs-athletics-cover.jpg',
    imageAlt: 'University athletes training on the campus field',
    description:
      'Weekend hikes, intramural fitness meetups, and accessible outdoor gear lending for students.',
  },
  {
    id: 'club-mentor',
    name: 'First-Year Peer Mentors',
    category: 'Community',
    membersCount: 160,
    schedule: 'Mondays · 17:00',
    location: 'Student Union Lounge',
    status: 'Recruiting Leads',
    image: '/images/union/activities-past-orientation.jpg',
    imageAlt: 'Peer mentors welcoming incoming university students on campus',
    description:
      'Academic onboarding, housing tips, and buddy matching for new and transfer students.',
  },
];

export const STUDENT_PROPOSALS: StudentProposalItem[] = [
  {
    id: 'prop-1',
    title: 'Add 60 Covered E-Scooter & Bike Charging Racks at Science Quad',
    category: 'Campus Mobility',
    summary:
      'Installing weatherproof racks near the North entrance would relieve walkway congestion and protect student commuters.',
    supporters: 248,
    goal: 300,
    status: 'In Committee',
    submittedBy: 'Computer Science Class Rep',
  },
  {
    id: 'prop-2',
    title: 'Subsidized Late-Night Study Meals in North Cafeteria During Finals',
    category: 'Dining & Welfare',
    summary:
      'Keep one hot food counter open until 23:30 with a capped student union meal voucher during exam weeks.',
    supporters: 412,
    goal: 400,
    status: 'Approved',
    submittedBy: 'Welfare Working Group',
  },
  {
    id: 'prop-3',
    title: 'Publish Live Quiet-Seat Availability for Central Library Floors 2–4',
    category: 'Academic Spaces',
    summary:
      'Show real-time occupancy status on the Student Portal so students avoid walking across campus to full floors.',
    supporters: 179,
    goal: 250,
    status: 'Under Review',
    submittedBy: 'Architecture & Design Society',
  },
];

export const UNION_POLL_QUESTION =
  'Which Student Union priority should lead next month’s Senate agenda?';

export const UNION_POLL_OPTIONS: UnionPollOption[] = [
  { id: 'poll-library', label: 'More 24/7 quiet study rooms & outlets', votes: 342 },
  { id: 'poll-dining', label: 'Expanded affordable hot meals & late hours', votes: 289 },
  { id: 'poll-shuttle', label: 'Faster evening dorm-to-library shuttle loops', votes: 214 },
  { id: 'poll-clubs', label: 'Higher micro-grants for student-led events', votes: 155 },
];

export const UNION_EXECUTIVES: UnionRepresentative[] = [
  {
    id: 'rep-pres',
    name: 'Maya Lin',
    role: 'Student Union President',
    faculty: 'Economics & Public Policy',
    officeHours: 'Mon & Wed · 14:00–16:30',
    room: 'Student Center 201',
    focus: 'University Senate advocacy, campus budget transparency, cross-campus initiatives.',
    initials: 'ML',
  },
  {
    id: 'rep-vp-life',
    name: 'Daniel Okafor',
    role: 'VP Student Life & Clubs',
    faculty: 'Computer Engineering',
    officeHours: 'Tue & Thu · 13:00–15:30',
    room: 'Student Center 204',
    focus: 'Club charters, student event funding, festival logistics, and room allocations.',
    initials: 'DO',
  },
  {
    id: 'rep-welfare',
    name: 'Sofia Al-Mansoor',
    role: 'Campus Care & Welfare Officer',
    faculty: 'Civil & Environmental Eng.',
    officeHours: 'Mon & Fri · 11:00–13:30',
    room: 'Student Center 207',
    focus: 'Dormitory living standards, Campus Care SLA tracking, dining & accessibility support.',
    initials: 'SA',
  },
  {
    id: 'rep-acad',
    name: 'Lucas Vance',
    role: 'VP Academic Affairs',
    faculty: 'Molecular Biology',
    officeHours: 'Wed & Thu · 15:00–17:00',
    room: 'Student Center 209',
    focus: 'Exam scheduling fairness, academic appeals guidance, library & lab resource access.',
    initials: 'LV',
  },
];

export const UNION_RESOURCES: UnionResourceItem[] = [
  {
    id: 'res-constitution',
    title: 'Union Constitution & Bylaws',
    category: 'Governance',
    description:
      'Read how student council elections, referendums, and committee budgets are governed.',
    meta: 'Updated Fall 2026',
    href: '/login',
  },
  {
    id: 'res-clubs-guide',
    title: 'Start a Club & Grant Guide',
    category: 'Clubs',
    description:
      'Step-by-step charter checklist, faculty advisor form, and semester micro-grant rules.',
    meta: '5 min read',
    href: '/register',
  },
  {
    id: 'res-welfare',
    title: 'Student Welfare & Ombuds Desk',
    category: 'Welfare',
    description:
      'Confidential peer support for housing disputes, emergency stipends, and academic appeals.',
    meta: 'Mon–Fri · 09:00–17:00',
    href: '/login',
  },
  {
    id: 'res-campus-care',
    title: 'Campus Care Rapid Issue Desk',
    category: 'Safety',
    description:
      'Report broken lab gear, dorm utilities, or unsafe lighting directly to Facilities & Union reps.',
    meta: '24/7 Digital Intake',
    href: '/student/report-issue',
  },
];

export const MAP_MARKERS: MapIssueMarker[] = [
  {
    id: 'dorm-a',
    building: 'Dormitory Block A',
    title: 'Low water pressure',
    detail: 'Water & Sanitation crew regulating main riser pressure on floors 3–5.',
    status: 'In Progress',
    tone: 'secondary',
    top: '42%',
    left: '21.5%',
    tooltipSide: 'left',
    department: 'Water & Sanitation',
    updatedAgo: '12m ago',
    affected: '120+ Residents',
  },
  {
    id: 'sports-pavilion',
    building: 'Sports Pavilion',
    title: 'Gym locker room lighting',
    detail: 'Emergency circuit inspection dispatched to west locker wing.',
    status: 'Urgent',
    tone: 'error',
    top: '18%',
    left: '21%',
    tooltipSide: 'left',
    department: 'Electrical Operations',
    updatedAgo: '6m ago',
    affected: '65 Students',
  },
  {
    id: 'north-cafeteria',
    building: 'North Cafeteria',
    title: 'Dining hall refrigeration',
    detail: 'Walk-in cold storage compressor sensor replaced and verified.',
    status: 'Resolved',
    tone: 'primary',
    top: '23%',
    left: '42%',
    tooltipSide: 'left',
    department: 'HVAC & Refrigeration',
    updatedAgo: '2h ago',
    affected: '340 Diners',
  },
  {
    id: 'central-library',
    building: 'Central Library',
    title: 'Study pod electrical outlet',
    detail: '2nd floor quiet wing power strip and breaker restored.',
    status: 'Resolved',
    tone: 'primary',
    top: '46%',
    left: '54%',
    tooltipSide: 'left',
    department: 'Electrical Operations',
    updatedAgo: '1h ago',
    affected: '28 Students',
  },
  {
    id: 'science-complex',
    building: 'Science Complex',
    title: 'Lecture Hall projector issue',
    detail: 'AV technician testing HDMI matrix switcher in Room 204.',
    status: 'Investigating',
    tone: 'secondary',
    top: '37%',
    left: '81%',
    tooltipSide: 'right',
    department: 'Classroom AV & IT',
    updatedAgo: '24m ago',
    affected: '85 Students',
  },
];

export const LIFECYCLE_STAGES: LifecycleStage[] = [
  {
    step: 1,
    label: 'Reported',
    sublabel: '10:14 AM · Student',
    statusBadge: 'REPORTED',
    statusText: 'Reported',
    description:
      'A resident in Dormitory A reported low water pressure on floors 3–5 with a location pin.',
  },
  {
    step: 2,
    label: 'Assigned',
    sublabel: '10:28 AM · Water & Sanitation',
    statusBadge: 'ASSIGNED',
    statusText: 'Assigned',
    description:
      'Smart Campus routed the ticket to Water & Sanitation and assigned an on-duty specialist.',
  },
  {
    step: 3,
    label: 'In progress',
    sublabel: 'Maintenance team on site',
    statusBadge: 'IN PROGRESS',
    statusText: 'In progress',
    description:
      'Students on floors 3–5 reported low water pressure. The Water & Sanitation team has been assigned and is working on the issue.',
  },
  {
    step: 4,
    label: 'Resolved',
    sublabel: 'Awaiting student verification',
    statusBadge: 'RESOLVED',
    statusText: 'Verified & Resolved',
    description:
      'Main booster valve pressure was restored and residents confirmed normal water flow.',
  },
];

export const BOARD_CATEGORIES = [
  'All areas',
  'Dormitories',
  'Classrooms & Labs',
  'Dining',
  'Power & Water',
  'Safety',
  'Outdoor Areas',
] as const;

export const BOARD_ISSUES: BoardIssueCard[] = [
  {
    id: 'board-1',
    status: 'In progress',
    statusStyle: 'secondary',
    updated: 'Updated 22 min ago',
    title: 'Low water pressure in 4th floor showers',
    description: 'Residents in Block A reported low shower water flow on upper floors.',
    location: 'Dormitory A',
    category: 'Dormitories',
    secondaryCategory: 'Power & Water',
    footerMeta: '42 students following',
    icon: 'apartment',
  },
  {
    id: 'board-2',
    status: 'Investigating',
    statusStyle: 'secondary',
    updated: 'Updated 1 hour ago',
    title: 'Lecture Hall projector flickering',
    description: 'HDMI connection drops intermittent signal during lecture presentations.',
    location: 'Science Complex Room 204',
    category: 'Classrooms & Labs',
    secondaryCategory: 'Power & Water',
    footerMeta: '18 students following',
    icon: 'school',
  },
  {
    id: 'board-3',
    status: 'Resolved',
    statusStyle: 'primary',
    updated: 'Updated 2 hours ago',
    title: 'Library 2nd floor study pod outlet restored',
    description: 'Electrical outlet replaced and tested in eastern quiet study area.',
    location: 'Central Library',
    category: 'Power & Water',
    secondaryCategory: 'Classrooms & Labs',
    footerMeta: 'Verified by students',
    isVerified: true,
    icon: 'library',
  },
  {
    id: 'board-4',
    status: 'Assigned',
    statusStyle: 'neutral',
    updated: 'Updated 3 hours ago',
    title: 'Dining Hall east entrance door sensor delay',
    description: 'Automatic sliding doors slow to open during high morning traffic.',
    location: 'North Dining',
    category: 'Dining',
    secondaryCategory: 'Safety',
    footerMeta: '15 students following',
    icon: 'restaurant',
  },
  {
    id: 'board-5',
    status: 'In progress',
    statusStyle: 'secondary',
    updated: 'Updated 40 min ago',
    title: 'West walkway solar bollard lamps dim',
    description: 'Three pathway lights between Gate 3 and Sports Pavilion need battery swap.',
    location: 'West Campus Walkway',
    category: 'Outdoor Areas',
    secondaryCategory: 'Safety',
    footerMeta: '27 students following',
    icon: 'apartment',
  },
];

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

export const VIEWPORT_ONCE = { once: true, amount: 0.14 } as const;

export const fadeUp = {
  hidden: { opacity: 0, transform: 'translateY(18px)' },
  visible: {
    opacity: 1,
    transform: 'translateY(0px)',
    transition: { duration: 0.62, ease: EASE_OUT },
  },
};

export const editorialMedia = {
  hidden: { opacity: 0, transform: 'translateY(18px) scale(0.975)' },
  visible: {
    opacity: 1,
    transform: 'translateY(0px) scale(1)',
    transition: { duration: 0.72, ease: EASE_OUT },
  },
};

export const cardReveal = {
  hidden: { opacity: 0, transform: 'translateY(16px) scale(0.97)' },
  visible: {
    opacity: 1,
    transform: 'translateY(0px) scale(1)',
    transition: { duration: 0.54, ease: EASE_OUT },
  },
};

export const staggerContainer = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.065,
    },
  },
};
