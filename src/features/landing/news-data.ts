export type NewsCategory =
  | 'Official Notice'
  | 'Union Update'
  | 'Student Story'
  | 'Campus Advisory'
  | 'Research & Makerspace';

export interface NewsArticleItem {
  slug: string;
  title: string;
  summary: string;
  category: NewsCategory;
  dateLabel: string;
  isoDate: string;
  readTime: string;
  authorUnit: string;
  featured?: boolean;
  image: string;
  imageAlt: string;
  takeaways: readonly string[];
  body: readonly string[];
}

export const NEWS_CATEGORIES: readonly NewsCategory[] = [
  'Official Notice',
  'Union Update',
  'Student Story',
  'Campus Advisory',
  'Research & Makerspace',
] as const;

export const NEWS_ARTICLES: readonly NewsArticleItem[] = [
  {
    slug: 'extended-24-hour-library-access',
    title: 'Extended 24-Hour Library Access Approved for Final Examination Weeks',
    summary:
      'Following joint consultations between the Student Union Academic Committee and university leadership, main and engineering reading halls will remain open around the clock with shuttle support.',
    category: 'Official Notice',
    dateLabel: 'Dec 10, 2026',
    isoDate: '2026-12-10',
    readTime: '3 min read',
    authorUnit: 'AMU Academic & Student Welfare Committee',
    featured: true,
    image: '/images/union/news-library.jpg',
    imageAlt: 'Students studying in the Arba Minch University Main Library reading hall',
    takeaways: [
      'North & West quiet reading halls remain open 24/7 through December 28.',
      '20-minute night shuttle loops operate between Main, Chamo, and Abaya gates.',
      'Extra power strips and backup generators verified for evening reliability.',
    ],
    body: [
      'After two weeks of structured student feedback gathered through class representatives and Campus Care submissions, Arba Minch University administration has ratified the Student Union proposal for continuous 24-hour reading hall access during final examination weeks.',
      'Engineering Block study wings and the Main Library Mezzanine will remain staffed by security and evening librarians from 22:00 through 06:00. Students only need to present a valid university ID card upon entry.',
      'To ensure safe late-night transit, Student Union transport coordinators and University Fleet Services have synchronized 20-minute shuttle dispatches linking Main Campus, Chamo Campus, and Abaya student residences.',
    ],
  },
  {
    slug: 'student-club-annual-grant-cycle',
    title: 'Call for Applications: Student Club Annual Grant Cycle',
    summary:
      'Registered student societies may submit activity proposals for spring semester funding, workshop equipment, and inter-faculty events.',
    category: 'Official Notice',
    dateLabel: 'Dec 06, 2026',
    isoDate: '2026-12-06',
    readTime: '4 min read',
    authorUnit: 'Clubs & Societies Allocations Board',
    image: '/images/union/clubs-cultural-cover.jpg',
    imageAlt: 'Student club leaders preparing spring semester cultural and technical showcases',
    takeaways: [
      'Micro-grants up to 18,000 ETB open to all active chartered organizations.',
      'Joint multi-club collaborations receive priority scoring for Main Hall bookings.',
      'Proposal deadline closes January 12, 2027 at 17:00 EAT.',
    ],
    body: [
      'The Clubs & Societies Allocations Board invites all chartered student clubs, cultural associations, and academic societies to submit their spring activity budgets and room allocation calendars.',
      'Priority will be awarded to initiatives that foster cross-campus student participation, practical skills workshops, community service around Arba Minch, and transparent post-event reporting.',
      'Clubs seeking assistance with budget templates may attend drop-in treasury clinics at the Student Union Office every Tuesday and Thursday afternoon.',
    ],
  },
  {
    slug: 'campus-dining-cafeteria-review',
    title: 'Campus Dining & Cafeteria Quality Review Summary Published',
    summary:
      "Read the Welfare Committee's inspection findings, student satisfaction survey breakdown, and scheduled kitchen improvements across five dining halls.",
    category: 'Union Update',
    dateLabel: 'Nov 29, 2026',
    isoDate: '2026-11-29',
    readTime: '5 min read',
    authorUnit: 'Student Welfare & Cafeteria Inspection Taskforce',
    image: '/images/union/representation-assembly.jpg',
    imageAlt: 'Student Union delegates reviewing dining inspection notes during senate session',
    takeaways: [
      'Unannounced hygiene and portion audits completed across 5 campus dining blocks.',
      'Updated weekly menu rotation introduces higher-protein breakfast options.',
      'Dedicated student feedback QR stickers posted at every cafeteria exit.',
    ],
    body: [
      'Over the past month, student delegates on the Welfare Committee conducted unannounced early-morning and lunch inspections across Main, Chamo, Abaya, Kulfo, and Nech Sar dining centers.',
      'Working alongside University Catering Administration, the committee verified refrigeration logs, water filtration cartridges, and meal serving schedules, addressing bottlenecks identified by students during peak noon breaks.',
      'Full inspection checklists are archived at the Student Union notice board, and students can report urgent dining concerns directly through Campus Care.',
    ],
  },
  {
    slug: 'amu-makerspace-hydrology-sensors',
    title: 'Inside the AMU Makerspace: How Hydrology Students Built Low-Cost River Sensors',
    summary:
      'A student-led engineering collective partners with local communities around Lake Chamo to monitor seasonal water quality and flood levels.',
    category: 'Research & Makerspace',
    dateLabel: 'Nov 18, 2026',
    isoDate: '2026-11-18',
    readTime: '4 min read',
    authorUnit: 'AMU Innovation Desk Feature',
    image: '/images/union/acad-engineering.jpg',
    imageAlt: 'Engineering students assembling ultrasonic water level sensors in the campus lab',
    takeaways: [
      'Hardware prototypes built for under 2,200 ETB using locally sourced enclosures.',
      'Live telemetry dashboards tested by fourth-year Hydrology and Electrical teams.',
      'Project supported by the AMU Student Union Micro-Research Seed Fund.',
    ],
    body: [
      'Inside the second-floor Engineering Makerspace, an interdisciplinary student team spent eight weeks calibrating solar-powered ultrasonic stream gauges designed specifically for tributaries feeding Lake Chamo.',
      'Rather than relying on imported proprietary telemetry hardware, the students combined low-power microcontrollers with 3D-printed weatherproof housings fabricated right on campus.',
      'Their open hardware documentation will be showcased at the upcoming Rift Valley Student Innovation Challenge in January.',
    ],
  },
  {
    slug: 'inter-campus-sports-fixtures-announced',
    title: 'Winter Inter-Faculty Athletics & Football Fixtures Released',
    summary:
      'Team captains and sports organizers lock in qualifying heats, indoor basketball courts, and Main Stadium weekend match schedules.',
    category: 'Student Story',
    dateLabel: 'Nov 14, 2026',
    isoDate: '2026-11-14',
    readTime: '3 min read',
    authorUnit: 'Sports & Recreation Editorial Desk',
    image: '/images/union/culture-basketball.jpg',
    imageAlt: 'AMU student basketball athletes competing on the outdoor university court',
    takeaways: [
      'Six campus delegations competing across football, basketball, volleyball, and track.',
      'Medical clearance desks open Mondays and Wednesdays at the Campus Clinic.',
    ],
    body: [
      'Excitement is building across AMU sports courts as the Student Union Sports Committee publishes the official draw for the winter Inter-Faculty Cup.',
      'Matches begin with opening track heats at the Main Stadium before group-stage football and basketball tip-offs run across Main and Chamo courts throughout January.',
    ],
  },
  {
    slug: 'clean-water-booster-upgrade-advisory',
    title: 'Infrastructure Update: Dormitory Water Booster Valve Upgrade Completed',
    summary:
      'Plumbing crews and student hall reps sign off on upgraded pressure regulators serving upper-floor residential blocks.',
    category: 'Campus Advisory',
    dateLabel: 'Nov 09, 2026',
    isoDate: '2026-11-09',
    readTime: '2 min read',
    authorUnit: 'Campus Care Operations Desk',
    image: '/images/union/about-story.jpg',
    imageAlt: 'Arba Minch University residential and academic campus grounds',
    takeaways: [
      'Fourth-floor hostel pressure stabilized following Campus Care escalation.',
      'After-hours emergency valve hotline posted in every dormitory foyer.',
    ],
    body: [
      'Following coordinated student reports logged via Campus Care, the Water & Plumbing Maintenance unit completed installation of high-capacity booster check valves serving residential buildings B through E.',
      'Hall representatives verified steady flow across top-floor taps during peak morning hours, closing one of the semester’s most upvoted student welfare tickets.',
    ],
  },
] as const;

export function getNewsArticleBySlug(slug: string): NewsArticleItem {
  return NEWS_ARTICLES.find((article) => article.slug === slug) ?? NEWS_ARTICLES[0];
}
