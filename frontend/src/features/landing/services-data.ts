export type ConcernStatus = 'SUBMITTED' | 'TRIAGED' | 'IN_PROGRESS' | 'RESOLVED';

export interface PublicConcernSummary {
  id: string;
  title: string;
  description: string;
  category: string;
  categoryLabel: string;
  status: string;
  priority: string;
  location: string;
  supportVotesCount: number;
  affectedStudentsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicAdvisoryItem {
  id: string;
  title: string;
  message: string;
  severity: string;
  audience: string;
  pinBanner: boolean;
  departmentName: string | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface PublicOverviewResponse {
  hasLiveData: boolean;
  stats: {
    openCount: number;
    resolvedCount: number;
    teamsCount: number;
    avgResponseLabel: string;
  };
  categories: Array<{ value: string; label: string }>;
  issues: PublicConcernSummary[];
  advisories: PublicAdvisoryItem[];
}

export interface IntakeCategoryGuide {
  id: string;
  title: string;
  slaTarget: string;
  department: string;
  examples: string;
}

export const INTAKE_CATEGORY_GUIDES: readonly IntakeCategoryGuide[] = [
  {
    id: 'WATER',
    title: 'Water & Sanitation',
    slaTarget: 'Priority triage · < 4 hours',
    department: 'Water & Plumbing Maintenance',
    examples: 'Dormitory riser pressure drops, broken taps, restroom leaks, or tank refills.',
  },
  {
    id: 'POWER',
    title: 'Electrical & Lighting',
    slaTarget: 'Urgent safety · < 2 hours',
    department: 'Campus Electrical Engineering Unit',
    examples: 'Hall blackout, corridor lighting faults, lab power instability, or exposed sockets.',
  },
  {
    id: 'FACILITIES',
    title: 'Dormitories & Lecture Halls',
    slaTarget: 'Standard dispatch · < 24 hours',
    department: 'Estates & Facilities Management',
    examples: 'Broken seating, door locks, window latches, or classroom projector mounts.',
  },
  {
    id: 'NETWORK',
    title: 'Campus Wi-Fi & IT Labs',
    slaTarget: 'ICT desk review · < 12 hours',
    department: 'AMU ICT Services Directorate',
    examples: 'Library wireless dead zones, portal access issues, or engineering lab terminals.',
  },
  {
    id: 'WELFARE',
    title: 'Dining, Shuttle & Welfare',
    slaTarget: 'Union escalation · Same day',
    department: 'Student Welfare & Cafeteria Committee',
    examples: 'Cafeteria hygiene feedback, evening campus shuttle schedule gaps, or clinic wait times.',
  },
  {
    id: 'SAFETY',
    title: 'Campus Safety & Accessibility',
    slaTarget: 'Immediate response · < 1 hour',
    department: 'Campus Security & Union Ombuds',
    examples: 'Walkway lighting, gate access concerns, ramp hazards, or emergency exits.',
  },
] as const;

export const FALLBACK_PUBLIC_CONCERNS: readonly PublicConcernSummary[] = [
  {
    id: 'AMU-CARE-408',
    title: 'Dormitory Block B Third-Floor Cold Water Pressure Restoration',
    description:
      'Main riser booster valve calibrated and verified with resident representatives across rooms 301–324.',
    category: 'WATER',
    categoryLabel: 'Water & Sanitation',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    location: 'Main Campus · Dormitory Block B',
    supportVotesCount: 42,
    affectedStudentsCount: 96,
    createdAt: '2026-12-13T08:15:00.000Z',
    updatedAt: '2026-12-14T11:30:00.000Z',
  },
  {
    id: 'AMU-CARE-402',
    title: 'Main Library Quiet Wing Evening Reading Lamp Replacement',
    description:
      'Sixteen LED desk ballasts replaced on the 2nd floor east mezzanine ahead of midterm study weeks.',
    category: 'POWER',
    categoryLabel: 'Electrical & Lighting',
    status: 'RESOLVED',
    priority: 'MEDIUM',
    location: 'Main Campus · Central Library',
    supportVotesCount: 31,
    affectedStudentsCount: 140,
    createdAt: '2026-12-10T14:20:00.000Z',
    updatedAt: '2026-12-12T16:45:00.000Z',
  },
  {
    id: 'AMU-CARE-395',
    title: 'Chamo Campus Evening Shuttle Loop Frequency Increase',
    description:
      'Student Union Transport Desk coordinated an extra 19:30 and 20:15 shuttle dispatch for evening lab sections.',
    category: 'WELFARE',
    categoryLabel: 'Dining, Shuttle & Welfare',
    status: 'TRIAGED',
    priority: 'HIGH',
    location: 'Chamo Campus · Main Gate Bus Bay',
    supportVotesCount: 68,
    affectedStudentsCount: 215,
    createdAt: '2026-12-12T09:00:00.000Z',
    updatedAt: '2026-12-14T09:10:00.000Z',
  },
  {
    id: 'AMU-CARE-389',
    title: 'Engineering Block Seminar Room C2 Wi-Fi Access Point Reset',
    description:
      'Dual-band router firmware updated and channel congestion cleared for robotics lab teams.',
    category: 'NETWORK',
    categoryLabel: 'Campus Wi-Fi & IT Labs',
    status: 'RESOLVED',
    priority: 'MEDIUM',
    location: 'Main Campus · Engineering Block C',
    supportVotesCount: 27,
    affectedStudentsCount: 75,
    createdAt: '2026-12-08T10:30:00.000Z',
    updatedAt: '2026-12-09T15:00:00.000Z',
  },
] as const;

export const FALLBACK_PUBLIC_ADVISORIES: readonly PublicAdvisoryItem[] = [
  {
    id: 'ADV-101',
    title: 'Scheduled Water Tank Cleaning — Abaya & Main Hostel Zone',
    message:
      'Maintenance teams are flushing elevated storage reservoirs between 13:00 and 15:30 today. Temporary low pressure may affect upper floors.',
    severity: 'WARNING',
    audience: 'STUDENTS',
    pinBanner: true,
    departmentName: 'Water & Plumbing Maintenance',
    createdAt: '2026-12-14T07:00:00.000Z',
    expiresAt: null,
  },
  {
    id: 'ADV-102',
    title: 'Finals Prep 24/7 Library & Extended Night Shuttle Active',
    message:
      'North & West reading halls remain open overnight with 20-minute security shuttle loops through the examination period.',
    severity: 'INFO',
    audience: 'ALL',
    pinBanner: false,
    departmentName: 'AMU Student Union Welfare Office',
    createdAt: '2026-12-13T12:00:00.000Z',
    expiresAt: null,
  },
] as const;

export type OpportunityCategory =
  | 'Scholarships'
  | 'Internships'
  | 'Research Grants'
  | 'Competitions'
  | 'Leadership Training';

export type EligibilityLevel = 'All Students' | 'Undergraduate' | 'Postgraduate';

export interface StudentOpportunityItem {
  id: string;
  title: string;
  category: OpportunityCategory;
  eligibility: EligibilityLevel;
  sponsor: string;
  fundingOrStipend: string;
  deadlineLabel: string;
  statusLabel: 'Open for Applications' | 'Closing Soon' | 'Upcoming Cycle';
  summary: string;
  checklist: readonly string[];
  endorsementNote: string;
}

export const OPPORTUNITY_CATEGORIES: readonly OpportunityCategory[] = [
  'Scholarships',
  'Internships',
  'Research Grants',
  'Competitions',
  'Leadership Training',
] as const;

export const STUDENT_OPPORTUNITIES: readonly StudentOpportunityItem[] = [
  {
    id: 'opp-rift-valley-fellowship',
    title: 'Rift Valley Water & Climate Excellence Scholarship',
    category: 'Scholarships',
    eligibility: 'Undergraduate',
    sponsor: 'East Africa Hydrology Consortium & AMU Senate',
    fundingOrStipend: 'Full tuition + 4,500 ETB/month research stipend',
    deadlineLabel: 'Jan 24, 2027',
    statusLabel: 'Open for Applications',
    summary:
      'Merit-based scholarship supporting third- and fourth-year Water Technology, Environmental Engineering, and Agriculture students conducting lake-basin sustainability projects.',
    checklist: [
      'Cumulative GPA of 3.40 or higher verified by the Registrar Office',
      'Two-page project statement addressing Rift Valley water stewardship',
      'Student Union Community Service or Academic Club endorsement letter',
    ],
    endorsementNote: 'Request endorsement verification at the Student Union Academic Desk (Main Campus, Room 104).',
  },
  {
    id: 'opp-ethiopian-engineering-intern',
    title: 'Summer Civil & Clean-Tech Engineering Placement Program',
    category: 'Internships',
    eligibility: 'Undergraduate',
    sponsor: 'Ethiopian Renewable & Infrastructure Partners',
    fundingOrStipend: 'Paid 10-week summer placement + housing allowance',
    deadlineLabel: 'Feb 12, 2027',
    statusLabel: 'Open for Applications',
    summary:
      'Hands-on field and CAD design placements across hydropower, solar microgrid, and municipal water projects for rising senior engineering cohorts.',
    checklist: [
      'Updated 1-page technical CV and unofficial academic transcript',
      'Completed Sophomore or Junior core studio coursework',
      'Faculty advisor + Student Union Career Desk placement form',
    ],
    endorsementNote: 'CV review clinics run every Tuesday and Thursday from 14:00 to 16:30.',
  },
  {
    id: 'opp-amu-undergrad-research',
    title: 'AMU Student Union Micro-Research & Prototype Grant',
    category: 'Research Grants',
    eligibility: 'All Students',
    sponsor: 'AMU Student Union Innovation Fund',
    fundingOrStipend: 'Up to 25,000 ETB in lab materials & field consumables',
    deadlineLabel: 'Jan 15, 2027',
    statusLabel: 'Closing Soon',
    summary:
      'Seed funding enabling student teams across engineering, natural sciences, and humanities to build hardware prototypes, software tools, or campus impact studies.',
    checklist: [
      'Team of 2–4 currently enrolled AMU students from any faculty',
      'Itemized equipment budget and 12-week milestone timeline',
      'Short faculty mentor sign-off confirming lab safety compliance',
    ],
    endorsementNote: 'Shortlisted teams present a 5-minute pitch to the Joint Union & Research Review Panel.',
  },
  {
    id: 'opp-civic-debate-cup',
    title: 'Pan-University Civic Policy & Debate Fellowship',
    category: 'Competitions',
    eligibility: 'All Students',
    sponsor: 'National Inter-University Debate Council',
    fundingOrStipend: 'Travel sponsorship + national finalist awards',
    deadlineLabel: 'Feb 01, 2027',
    statusLabel: 'Open for Applications',
    summary:
      'Represent Arba Minch University at the national inter-university parliamentary debate and public policy brief competition in Addis Ababa.',
    checklist: [
      'Attend one campus qualifying round hosted by AMU Debate & Civic Forum',
      'Submit a 600-word policy memo on youth digital governance',
    ],
    endorsementNote: 'Delegation travel and lodging fully funded by the Student Union Activities Office.',
  },
  {
    id: 'opp-women-stem-mentorship',
    title: 'Postgraduate Women in STEM & Leadership Grant',
    category: 'Scholarships',
    eligibility: 'Postgraduate',
    sponsor: 'African Higher Education STEM Initiative',
    fundingOrStipend: 'Thesis fieldwork funding + regional conference travel',
    deadlineLabel: 'Mar 05, 2027',
    statusLabel: 'Upcoming Cycle',
    summary:
      'Supporting master’s and doctoral researchers in computing, biotechnology, civil engineering, and applied mathematics with thesis publication and travel support.',
    checklist: [
      'Approved postgraduate thesis proposal abstract',
      'Department chair confirmation of active research standing',
      'Commitment to mentor two undergraduate STEM students per semester',
    ],
    endorsementNote: 'Postgraduate applicants receive priority one-on-one grant writing feedback.',
  },
  {
    id: 'opp-union-leadership-academy',
    title: 'Student Governance & Digital Product Leadership Bootcamp',
    category: 'Leadership Training',
    eligibility: 'All Students',
    sponsor: 'AMU Student Union & ICT Entrepreneurship Hub',
    fundingOrStipend: 'Certificate + alumni mentorship cohort (Tuition-free)',
    deadlineLabel: 'Jan 30, 2027',
    statusLabel: 'Open for Applications',
    summary:
      'Six-week intensive evening academy covering civic budgeting, collaborative software tools, public speaking, and student organization management.',
    checklist: [
      'Open to incoming club officers, hall reps, and self-nominated students',
      'Short 200-word motivation note describing a campus community goal',
    ],
    endorsementNote: 'Sessions are scheduled outside standard lecture hours on Main and Chamo campuses.',
  },
] as const;

export interface AdvisoryPillar {
  title: string;
  description: string;
  schedule: string;
}

export const CAREER_ADVISORY_PILLARS: readonly AdvisoryPillar[] = [
  {
    title: 'Union Endorsement & Verification Letters',
    description:
      'Official student standing, volunteer service, and leadership verification letters processed within 48 hours for external scholarship boards.',
    schedule: 'Mon–Fri · 09:00–12:00',
  },
  {
    title: 'CV, Portfolio & Statement Clinics',
    description:
      'Structured peer and alumni feedback on engineering CVs, fellowship essays, and research motivation letters.',
    schedule: 'Tue & Thu · 14:00–16:30',
  },
  {
    title: 'Verified Internship Placement Desk',
    description:
      'Direct university coordination letters for required academic summer placements across regional institutions and partner firms.',
    schedule: 'Wednesdays · 10:00–16:00',
  },
  {
    title: 'Grant & Travel Award Briefings',
    description:
      'Monthly walkthroughs demystifying national and international exchange deadlines, rubric criteria, and interview preparation.',
    schedule: 'First Friday monthly · 15:00',
  },
] as const;
