export type ActivityCategory =
  | 'Cultural Events'
  | 'Sports & Tournaments'
  | 'Workshops & Seminars'
  | 'Competitions'
  | 'Conferences'
  | 'Social Events'
  | 'Volunteering'
  | 'University Programs';

export type ActivityStatus =
  | 'Registration Open'
  | 'Fully Booked'
  | 'Coming Soon'
  | 'Registration Closed'
  | 'Cancelled';

export type CalendarMonthKey = '2026-12' | '2027-01' | '2027-02' | (string & {});

export interface ActivitySessionItem {
  time: string;
  title: string;
  description: string;
}

export interface CampusActivityItem {
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  overviewParagraph: string;
  category: ActivityCategory;
  status: ActivityStatus;
  timeframe: 'upcoming' | 'past';
  dateRangeBucket: 'this-week' | 'this-month' | 'next-month';
  dateLabel: string;
  timeLabel: string;
  venue: string;
  campusLocation: string;
  organizer: string;
  contactEmail: string;
  participationModel: string;
  objectives: string;
  requirements: string;
  speakers: string;
  image: string;
  imageAlt: string;
  featured?: boolean;
  displayMode?: 'row' | 'compact';
  calendarDay?: {
    monthKey: CalendarMonthKey;
    day: number;
  };
  schedule: readonly ActivitySessionItem[];
}

export const ACTIVITY_CATEGORIES: readonly ActivityCategory[] = [
  'Cultural Events',
  'Sports & Tournaments',
  'Workshops & Seminars',
  'Competitions',
  'Conferences',
  'Social Events',
  'Volunteering',
  'University Programs',
] as const;

export const CAMPUS_ACTIVITIES: readonly CampusActivityItem[] = [
  {
    slug: 'nech-sar-culture-ideas-festival',
    title: 'Nech Sar Student Culture & Ideas Festival',
    shortTitle: 'Nech Sar Festival',
    summary:
      'An evening of student-led talks, acoustic performances, and cross-faculty exhibitions bringing all AMU campuses together under the stars.',
    overviewParagraph:
      'Hosted annually at the Main Campus Amphitheater, the Nech Sar Student Culture & Ideas Festival brings student societies, acoustic ensembles, and civic thinkers onto one shared stage for an evening of reflection, creative exchange, and community pride.',
    category: 'Cultural Events',
    status: 'Registration Open',
    timeframe: 'upcoming',
    dateRangeBucket: 'this-week',
    dateLabel: 'Dec 18, 2026',
    timeLabel: '4:00 PM – 8:30 PM',
    venue: 'Main Campus Amphitheater',
    campusLocation: 'Located centrally between the Main Library Plaza and Student Union Center, Arba Minch University Main Campus.',
    organizer: 'AMU Student Union Activities Office',
    contactEmail: 'union@amu.edu.et',
    participationModel:
      'Free registration · Limited-capacity seating (register with your AMU student ID).',
    objectives:
      'Celebrate student creativity, foster cross-campus dialogue, and highlight student-led initiatives.',
    requirements:
      'Open to all enrolled Arba Minch University students with a valid university ID.',
    speakers:
      'Student Union Executive Speakers, Campus Literary Society & Rift Valley Cultural Ensemble',
    image: '/images/union/activities-featured-festival.jpg',
    imageAlt: 'Nech Sar Student Culture and Ideas Festival at Main Campus Amphitheater',
    featured: true,
    calendarDay: { monthKey: '2026-12', day: 18 },
    schedule: [
      {
        time: '4:00 PM',
        title: 'Arrival & Club Exhibition Walk',
        description: 'Courtyard booths hosted by student societies and arts collectives.',
      },
      {
        time: '5:00 PM',
        title: 'Opening Remarks & Student Talks',
        description: 'Student Union President & invited student speakers on campus culture and ideas.',
      },
      {
        time: '6:30 PM',
        title: 'Cultural & Acoustic Performances',
        description: 'Live sets by the Rift Valley Cultural & Heritage Ensemble.',
      },
    ],
  },
  {
    slug: 'student-leadership-governance-symposium',
    title: 'Student Leadership & Governance Symposium',
    shortTitle: 'Leadership Symposium',
    summary:
      'Faculty delegates, club coordinators, and guest speakers discuss student participation and campus policy.',
    overviewParagraph:
      'A full-day governance and leadership forum convening hall representatives, club presidents, and faculty liaisons to review student welfare priorities and shared campus decision-making.',
    category: 'Conferences',
    status: 'Registration Open',
    timeframe: 'upcoming',
    dateRangeBucket: 'this-month',
    dateLabel: 'Dec 22, 2026',
    timeLabel: '9:00 AM – 4:00 PM',
    venue: 'Main Auditorium',
    campusLocation: 'Main Campus Academic Block A, adjacent to the Senate Gardens.',
    organizer: 'AMU Student Parliament & Executive Cabinet',
    contactEmail: 'governance@amu.edu.et',
    participationModel:
      'Free delegate registration · Open to class reps, club leads, and interested students.',
    objectives:
      'Strengthen transparent student representation and equip society leaders with practical governance tools.',
    requirements: 'AMU Student ID required at auditorium check-in.',
    speakers: 'Union Parliament Delegates, Dean of Students Office & Guest Civic Fellows',
    image: '/images/union/activities-symposium.jpg',
    imageAlt: 'Student delegates speaking at the Leadership and Governance Symposium',
    displayMode: 'row',
    calendarDay: { monthKey: '2026-12', day: 22 },
    schedule: [
      {
        time: '9:00 AM',
        title: 'Delegate Check-in & Keynote Panel',
        description: 'Opening address on responsive student governance across all six campuses.',
      },
      {
        time: '11:30 AM',
        title: 'Committee Roundtable Sessions',
        description: 'Breakout tracks covering housing, academic advocacy, and club budgeting.',
      },
      {
        time: '2:30 PM',
        title: 'Semester Action Charter Adoption',
        description: 'Drafting and ratifying shared union commitments for the upcoming term.',
      },
    ],
  },
  {
    slug: 'civic-design-prototyping-workshop',
    title: 'Civic Design & Prototyping Workshop',
    shortTitle: 'Civic Design Workshop',
    summary:
      'Hands-on afternoon session on collaborative problem framing and digital tools for student organizers.',
    overviewParagraph:
      'An applied studio clinic introducing human-centered design, rapid wireframing, and student service prototyping led by peer mentors from the Academic & Innovation Hub.',
    category: 'Workshops & Seminars',
    status: 'Fully Booked',
    timeframe: 'upcoming',
    dateRangeBucket: 'this-week',
    dateLabel: 'Dec 26, 2026',
    timeLabel: '2:00 PM – 5:30 PM',
    venue: 'Innovation Studio',
    campusLocation: 'Engineering & Technology Innovation Center, Room 204, Main Campus.',
    organizer: 'AMU Academic & Innovation Hub',
    contactEmail: 'innovation@amu.edu.et',
    participationModel:
      'Capped at 40 lab seats · Waitlist available via student registration form.',
    objectives:
      'Help student teams move from campus pain points to testable digital and service prototypes.',
    requirements: 'Bring a laptop or notebook; foundational familiarity with project teamwork helpful.',
    speakers: 'AMU Software Engineering Guild & Civic Tech Mentors',
    image: '/images/union/activities-workshop.jpg',
    imageAlt: 'Students collaborating during the Civic Design and Prototyping Workshop',
    displayMode: 'row',
    calendarDay: { monthKey: '2026-12', day: 26 },
    schedule: [
      {
        time: '2:00 PM',
        title: 'Campus Challenge Framing',
        description: 'Mapping student service bottlenecks in cross-disciplinary teams.',
      },
      {
        time: '3:15 PM',
        title: 'Rapid Sketching & Workflow Mapping',
        description: 'Guided hands-on studio critique and interactive interface sketching.',
      },
      {
        time: '4:45 PM',
        title: 'Demo Showcase & Feedback',
        description: 'Five-minute team pitches with actionable feedback from union mentors.',
      },
    ],
  },
  {
    slug: 'inter-college-athletics-football-cup',
    title: 'Inter-College Athletics & Football Cup',
    shortTitle: 'Inter-College Athletics',
    summary:
      'Annual track, field, and football championship uniting teams from Main, Chamo, Abaya, Kulfo, Sawla, and Nech Sar campuses.',
    overviewParagraph:
      'The signature winter sports festival organized by the Student Union Sports Committee, featuring qualifying rounds, relay heats, and the Inter-Faculty Trophy match.',
    category: 'Sports & Tournaments',
    status: 'Coming Soon',
    timeframe: 'upcoming',
    dateRangeBucket: 'next-month',
    dateLabel: 'Jan 09, 2027',
    timeLabel: '3:30 PM – 6:30 PM',
    venue: 'Main Stadium',
    campusLocation: 'Arba Minch University Main Stadium & Outdoor Athletics Track.',
    organizer: 'AMU Sports & Recreation Board',
    contactEmail: 'sports@amu.edu.et',
    participationModel: 'Free spectator entry · Team squad rosters submitted through faculty captains.',
    objectives: 'Build inter-campus camaraderie, sportsmanship, and healthy active student life.',
    requirements: 'Registered student athletes must complete sports clearance prior to match day.',
    speakers: 'Faculty Athletics Captains & University Sports Coordinators',
    image: '/images/union/activities-athletics.jpg',
    imageAlt: 'Student athletes competing during the Inter-College Athletics and Football Cup',
    displayMode: 'compact',
    calendarDay: { monthKey: '2027-01', day: 9 },
    schedule: [
      {
        time: '3:30 PM',
        title: 'Parade of Faculties & Track Heats',
        description: '100m, 400m, and 4x100m relay qualifiers across six campus delegations.',
      },
      {
        time: '4:45 PM',
        title: 'Inter-College Football Semifinal',
        description: 'Ninety-minute knock-out match at the Main Stadium pitch.',
      },
    ],
  },
  {
    slug: 'lake-chamo-campus-greening-day',
    title: 'Lake Chamo Campus Greening Day',
    shortTitle: 'Campus Greening Day',
    summary:
      'Morning tree-planting and watershed stewardship volunteer action connecting student volunteers across faculties.',
    overviewParagraph:
      'Led by the Nech Sar Environmental & Volunteer Network in partnership with campus groundskeepers, focused on native shade-tree planting and clean walkway corridors.',
    category: 'Volunteering',
    status: 'Registration Closed',
    timeframe: 'upcoming',
    dateRangeBucket: 'this-month',
    dateLabel: 'Dec 29, 2026',
    timeLabel: '8:00 AM – 12:30 PM',
    venue: 'Chamo Gate',
    campusLocation: 'Meeting point at Chamo Campus North Gate Botanical Trail.',
    organizer: 'Nech Sar Environmental & Volunteer Network',
    contactEmail: 'volunteers@amu.edu.et',
    participationModel: 'Volunteer group capacity reached · Next greening cohort opens in February.',
    objectives: 'Expand shaded campus green belts and cultivate environmental stewardship.',
    requirements: 'Comfortable outdoor footwear; tools and seedlings provided on site.',
    speakers: 'Environmental Science Student Leads & Grounds Stewardship Office',
    image: '/images/union/activities-greening.jpg',
    imageAlt: 'Student volunteers planting saplings during Lake Chamo Campus Greening Day',
    displayMode: 'compact',
    calendarDay: { monthKey: '2026-12', day: 29 },
    schedule: [
      {
        time: '8:00 AM',
        title: 'Briefing & Tool Distribution',
        description: 'Safety orientation and sector assignment at Chamo Gate.',
      },
      {
        time: '9:00 AM',
        title: 'Native Sapling Planting & Trail Care',
        description: 'Coordinated team planting along walkway corridors.',
      },
    ],
  },
  {
    slug: 'rift-valley-innovation-challenge',
    title: 'Rift Valley Student Innovation Challenge',
    shortTitle: 'Innovation Challenge',
    summary:
      'Interdisciplinary student pitch competition tackling clean water access, agro-tech, and campus sustainability.',
    overviewParagraph:
      'Student teams present working research prototypes and social-venture pitches before faculty mentors and alumni judges.',
    category: 'Competitions',
    status: 'Registration Open',
    timeframe: 'upcoming',
    dateRangeBucket: 'next-month',
    dateLabel: 'Jan 16, 2027',
    timeLabel: '10:00 AM – 4:30 PM',
    venue: 'Senate Conference Hall',
    campusLocation: 'Main Campus Administration & Conference Wing, 2nd Floor.',
    organizer: 'AMU Innovation & Entrepreneurship Desk',
    contactEmail: 'innovation@amu.edu.et',
    participationModel: 'Open registration for student teams of 2–4 members.',
    objectives: 'Accelerate student applied research into viable regional impact projects.',
    requirements: 'Submit a 1-page team abstract during online registration.',
    speakers: 'Engineering Faculty Panel & Alumni Startup Founders',
    image: '/images/union/acad-engineering.jpg',
    imageAlt: 'Student teams presenting engineering prototypes at the Rift Valley Innovation Challenge',
    calendarDay: { monthKey: '2027-01', day: 16 },
    schedule: [
      {
        time: '10:00 AM',
        title: 'Exhibition Booth Judging',
        description: 'Hardware and software demonstrations reviewed by faculty mentors.',
      },
      {
        time: '2:00 PM',
        title: 'Finalist Stage Pitches & Awards',
        description: 'Top five student teams present to the Senate Conference Hall audience.',
      },
    ],
  },
  {
    slug: 'freshers-academic-orientation-forum',
    title: 'Mid-Year Academic Advising & Research Fair',
    shortTitle: 'Academic Advising Fair',
    summary:
      'Departmental peer mentors, library workshops, and scholarship clinics for all incoming and returning cohorts.',
    overviewParagraph:
      'A university-wide Student Union and Academic Affairs collaboration pairing senior peer tutors with first-year and second-year students.',
    category: 'University Programs',
    status: 'Coming Soon',
    timeframe: 'upcoming',
    dateRangeBucket: 'next-month',
    dateLabel: 'Feb 06, 2027',
    timeLabel: '9:30 AM – 3:00 PM',
    venue: 'Main Library Forecourt',
    campusLocation: 'Main Campus Library Promenade & Reading Pavilions.',
    organizer: 'AMU Academic Affairs & Peer Mentorship Desk',
    contactEmail: 'academic@amu.edu.et',
    participationModel: 'Free drop-in participation across all academic clinics.',
    objectives: 'Support academic transition, research literacy, and scholarship readiness.',
    requirements: 'Open to all students; bring course syllabi for peer advising tables.',
    speakers: 'Senior Peer Mentors, Library Research Fellows & Faculty Advisors',
    image: '/images/union/news-library.jpg',
    imageAlt: 'Students collaborating outside the Arba Minch University Main Library',
    calendarDay: { monthKey: '2027-02', day: 6 },
    schedule: [
      {
        time: '9:30 AM',
        title: 'Faculty Peer Advising Desks',
        description: 'One-on-one study planning with senior department mentors.',
      },
      {
        time: '1:30 PM',
        title: 'Research & Scholarship Clinic',
        description: 'Interactive seminar on citation tools and fellowship applications.',
      },
    ],
  },
  {
    slug: 'outdoor-acoustic-poetry-night',
    title: 'Outdoor Acoustic & Poetry Night',
    shortTitle: 'Acoustic & Poetry Night',
    summary:
      'Rescheduled student spoken-word and unplugged music gathering at the Student Plaza.',
    overviewParagraph:
      'Originally scheduled for the Student Plaza lawn, this evening gathering is marked cancelled due to seasonal evening rain maintenance and will reopen in the spring cultural calendar.',
    category: 'Social Events',
    status: 'Cancelled',
    timeframe: 'past',
    dateRangeBucket: 'this-month',
    dateLabel: 'Dec 12, 2026',
    timeLabel: '6:00 PM – 8:30 PM',
    venue: 'Student Plaza',
    campusLocation: 'Student Union Open Plaza, Main Campus.',
    organizer: 'Ink & Voice Literary Circle',
    contactEmail: 'culture@amu.edu.et',
    participationModel: 'Session cancelled · Registered performers notified for spring rescheduling.',
    objectives: 'Provide an intimate open-mic evening for student songwriters and poets.',
    requirements: 'Wait for updated spring schedule announcements.',
    speakers: 'Ink & Voice Literary Circle & Campus Acoustic Collective',
    image: '/images/union/activities-poetry.jpg',
    imageAlt: 'Students gathered under evening lights for acoustic music and poetry',
    displayMode: 'compact',
    schedule: [
      {
        time: '6:00 PM',
        title: 'Program Update',
        description: 'Original program deferred to the Spring Cultural Calendar.',
      },
    ],
  },
];

export function getActivityBySlug(slug: string): CampusActivityItem {
  return (
    CAMPUS_ACTIVITIES.find((item) => item.slug === slug) ?? CAMPUS_ACTIVITIES[0]
  );
}

export interface CalendarMonthConfig {
  key: CalendarMonthKey;
  label: string;
  monthShort: string;
  year: string;
  daysInMonth: number;
  leadingEmptyDays: number;
}

export const CALENDAR_MONTHS: readonly CalendarMonthConfig[] = [
  {
    key: '2026-12',
    label: 'December 2026',
    monthShort: 'December',
    year: '2026',
    daysInMonth: 31,
    leadingEmptyDays: 2, // Dec 1, 2026 is Tuesday
  },
  {
    key: '2027-01',
    label: 'January 2027',
    monthShort: 'January',
    year: '2027',
    daysInMonth: 31,
    leadingEmptyDays: 5, // Jan 1, 2027 is Friday
  },
  {
    key: '2027-02',
    label: 'February 2027',
    monthShort: 'February',
    year: '2027',
    daysInMonth: 28,
    leadingEmptyDays: 1, // Feb 1, 2027 is Monday
  },
] as const;

export type PastArchiveCategory = 'Cultural' | 'Innovation' | 'Sports' | 'Volunteering';

export interface PastArchiveItem {
  id: string;
  title: string;
  year: string;
  dateLabel: string;
  category: PastArchiveCategory;
  summary: string;
  image: string;
  imageAlt: string;
}

export const PAST_ARCHIVE_ITEMS: readonly PastArchiveItem[] = [
  {
    id: 'past-cultural-heritage',
    title: 'Annual Cultural & Heritage Showcase',
    year: '2026',
    dateLabel: 'Nov 2026',
    category: 'Cultural',
    summary:
      'Over 1,400 students gathered for traditional music ensembles, heritage exhibitions, and regional culinary pavilions.',
    image: '/images/union/activities-past-cultural.jpg',
    imageAlt: 'Students celebrating during the Annual Cultural and Heritage Showcase',
  },
  {
    id: 'past-robotics-expo',
    title: 'Rift Valley Engineering & Robotics Expo',
    year: '2026',
    dateLabel: 'Oct 2026',
    category: 'Innovation',
    summary:
      'Student robotics teams demonstrated autonomous irrigation prototypes and clean-energy microgrid projects.',
    image: '/images/union/activities-past-robotics.jpg',
    imageAlt: 'Student engineers testing robotics prototypes at the campus expo',
  },
  {
    id: 'past-basketball-finals',
    title: 'Inter-Campus Athletics & Basketball Finals',
    year: '2025',
    dateLabel: 'Dec 2025',
    category: 'Sports',
    summary:
      'Standing-room finals uniting Main, Chamo, and Abaya squads across basketball, track, and volleyball.',
    image: '/images/union/activities-past-basketball.jpg',
    imageAlt: 'Basketball players competing in front of cheering student crowds',
  },
  {
    id: 'past-welcome-cultural-day',
    title: 'Annual Campus Welcome & Cultural Day',
    year: '2026',
    dateLabel: 'Sep 2026',
    category: 'Cultural',
    summary:
      'An afternoon of student performances, society showcases, and welcome gatherings for incoming cohorts.',
    image: '/images/union/activities-past-hero.jpg',
    imageAlt: 'Students celebrating outdoors during Annual Campus Welcome and Cultural Day',
  },
  {
    id: 'past-studio-exhibition',
    title: 'Open Studio & Photography Exhibition',
    year: '2026',
    dateLabel: 'Aug 2026',
    category: 'Cultural',
    summary:
      'Student visual artists and documentary photographers exhibiting semester portfolio work in the Student Center.',
    image: '/images/union/activities-studio-art.jpg',
    imageAlt: 'Student fine arts and photography exhibition showcase',
  },
  {
    id: 'past-greening-drive',
    title: 'Chamo Watershed Volunteer Greening Drive',
    year: '2025',
    dateLabel: 'Nov 2025',
    category: 'Volunteering',
    summary:
      'Student volunteers planted 650 native trees across perimeter walkways and campus study gardens.',
    image: '/images/union/activities-greening.jpg',
    imageAlt: 'Student volunteers planting saplings during the campus greening drive',
  },
] as const;

export interface HighlightPhotoItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  spanClass: string;
  aspectClass: string;
}

export const PAST_PHOTO_HIGHLIGHTS: readonly HighlightPhotoItem[] = [
  {
    id: 'photo-symposium',
    src: '/images/union/activities-featured-festival.jpg',
    alt: 'Evening symposium at the Main Campus Amphitheater',
    caption: 'Evening symposium at the Main Campus Amphitheater.',
    spanClass: 'md:col-span-7',
    aspectClass: 'aspect-[16/9]',
  },
  {
    id: 'photo-studio',
    src: '/images/union/activities-studio-art.jpg',
    alt: 'Fine arts open studio exhibition',
    caption: 'Fine arts open studio exhibition.',
    spanClass: 'md:col-span-5',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'photo-volunteers',
    src: '/images/union/activities-greening.jpg',
    alt: 'Student volunteers during campus greening initiative',
    caption: 'Student volunteers during campus greening initiative.',
    spanClass: 'md:col-span-5',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'photo-orientation',
    src: '/images/union/activities-past-orientation.jpg',
    alt: 'Students walking together after orientation week',
    caption: 'Students walking together after orientation week.',
    spanClass: 'md:col-span-7',
    aspectClass: 'aspect-[16/9]',
  },
] as const;
