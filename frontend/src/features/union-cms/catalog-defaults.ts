import type { LiveBlockMeta } from '@/features/landing/useUnionContent';

export interface PageSectionDefault {
  pageKey: string;
  pageLabel: string;
  publicHref: string;
  sectionKey: string;
  sectionLabel: string;
  aspectHint: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  imageUrl: string;
  imageAlt: string;
  meta?: LiveBlockMeta;
}

export const UNION_PAGE_SECTIONS: readonly PageSectionDefault[] = [
  // =========================================================================
  // GLOBAL SITE CHROME (HEADER, ANNOUNCEMENT BAR & FOOTER)
  // =========================================================================
  {
    pageKey: 'site',
    pageLabel: 'Site Settings (Header & Footer)',
    publicHref: '/',
    sectionKey: 'header',
    sectionLabel: 'Header Brand & Announcement Bar',
    aspectHint: 'No Photo Required',
    eyebrow: 'Arba Minch University',
    headline: 'AMU Student Union',
    subheadline: 'Global navigation brand label and optional urgent announcement bar.',
    body: 'Enable the top announcement bar to broadcast urgent campus notices, exam schedules, or club deadlines across every public page.',
    ctaLabel: 'Report Issue',
    ctaHref: '/student/report-issue',
    secondaryCtaLabel: 'Sign In',
    secondaryCtaHref: '/login',
    imageUrl: '/images/union/about-hero.jpg',
    imageAlt: 'AMU Student Union campus header brand',
    meta: {
      bannerEnabled: false,
      bannerText: 'Campus Care Portal & Student Club Membership are open across all six AMU campuses.',
      bannerHref: '/community/clubs',
    },
  },
  {
    pageKey: 'site',
    pageLabel: 'Site Settings (Header & Footer)',
    publicHref: '/',
    sectionKey: 'footer',
    sectionLabel: 'Footer Contact, Address & Social Links',
    aspectHint: 'No Photo Required',
    eyebrow: 'Arba Minch University',
    headline: 'AMU Student Union',
    subheadline:
      'The official representative body of students at Arba Minch University, advocating for student welfare, community life, and shared governance.',
    body: 'Student Union Office, Main Campus · Arba Minch University · Arba Minch, Ethiopia',
    ctaLabel: 'union@amu.edu.et',
    ctaHref: 'mailto:union@amu.edu.et',
    secondaryCtaLabel: 'Serving Main, Chamo, Abaya, Kulfo, Sawla, and Nech Sar Campuses.',
    secondaryCtaHref: '/about',
    imageUrl: '/images/union/about-courtyard.jpg',
    imageAlt: 'AMU Student Union footer showcase',
    meta: {
      caption: '© 2026 Arba Minch University Student Union. All rights reserved.',
      items: [
        { id: 'soc-tg', title: 'Telegram', href: '/register' },
        { id: 'soc-ig', title: 'Instagram', href: '/register' },
        { id: 'soc-li', title: 'LinkedIn', href: '/register' },
      ],
    },
  },

  // =========================================================================
  // HOME PAGE (/)
  // =========================================================================
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'hero',
    sectionLabel: 'Hero Banner',
    aspectHint: '16:9 Widescreen Hero',
    eyebrow: 'Arba Minch University · Student Union',
    headline: 'Where voices become a force.',
    subheadline:
      'Representing every student voice, uniting communities, and shaping life across all six Arba Minch University campuses.',
    body: 'Discover active societies, submit campus concerns with real accountability, and join student governance.',
    ctaLabel: 'Discover the Union',
    ctaHref: '#about',
    secondaryCtaLabel: 'Explore Our Community',
    secondaryCtaHref: '#community',
    imageUrl: '/images/union/about-hero.jpg',
    imageAlt: 'Arba Minch University students walking across campus courtyard',
    meta: {
      videoUrl: '',
      videoPublicId: null,
    },
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'about',
    sectionLabel: 'About Section, Mission/Vision & Caption',
    aspectHint: '4:3 Editorial Photo',
    eyebrow: 'THE UNION',
    headline: 'A union built around students.',
    subheadline:
      'The Student Union exists to represent student interests, strengthen campus communities and create meaningful opportunities for every student.',
    body: 'Across every college and campus at Arba Minch University, elected student leaders and council committees work alongside faculty and administration to turn student priorities into lasting institutional action.',
    ctaLabel: 'About the Union',
    ctaHref: '/about',
    imageUrl: '/images/union/about-courtyard.jpg',
    imageAlt: 'Arba Minch University students collaborating in an outdoor sunlit campus courtyard',
    meta: {
      caption: 'Student delegates and organizers preparing semester initiatives at Main Campus.',
      missionText:
        'To champion student academic freedom, campus welfare, and equitable services through transparent, accountable student leadership across every AMU campus.',
      visionText:
        'A unified, vibrant university community where every Arba Minch University student has direct agency in governance, innovation, and campus life.',
    },
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'community',
    sectionLabel: 'Clubs & 5 Category Tiles',
    aspectHint: '4:3 Editorial Showcase',
    eyebrow: 'STUDENT ORGANIZATIONS',
    headline: 'Find your people.',
    subheadline:
      'Student-led societies, technical collectives, and cultural ensembles shaping life across Arba Minch University.',
    body: 'Browse chartered student societies or open the interactive directory across academic, cultural, and sports tracks.',
    ctaLabel: 'Explore All Communities',
    ctaHref: '/community/clubs',
    imageUrl: '/images/union/club-academic.jpg',
    imageAlt: 'Students discussing research in the university library',
    meta: {
      items: [
        {
          id: 'academic',
          title: 'Academic and Professional Clubs',
          description: 'Debate societies, engineering chapters, and faculty research circles.',
          imageUrl: '/images/union/club-academic.jpg',
          imageAlt: 'Students discussing research in the university library',
          tag: 'Academic',
        },
        {
          id: 'tech',
          title: 'Technology and Innovation',
          description: 'Software guilds, robotics labs, and campus design collectives.',
          imageUrl: '/images/union/club-tech.jpg',
          imageAlt: 'Students building hardware and software prototypes in an innovation lab',
          tag: 'Technology',
        },
        {
          id: 'culture',
          title: 'Culture and Arts',
          description: 'Music ensembles, campus theater, literature, and heritage showcases.',
          imageUrl: '/images/union/club-culture.jpg',
          imageAlt: 'Students performing traditional and contemporary Ethiopian music and arts',
          tag: 'Arts & Culture',
        },
        {
          id: 'sports',
          title: 'Sports and Recreation',
          description: 'Inter-faculty athletics, football leagues, and outdoor trekking.',
          imageUrl: '/images/union/club-sports.jpg',
          imageAlt: 'Students running on a lush green campus athletic field',
          tag: 'Sports',
        },
        {
          id: 'volunteer',
          title: 'Social and Volunteer Organizations',
          description: 'Environmental stewardship, peer mentorship, and civic outreach.',
          imageUrl: '/images/union/club-volunteer.jpg',
          imageAlt: 'Student volunteers planting trees and organizing community outreach on campus',
          tag: 'Community',
        },
      ],
    },
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'representation',
    sectionLabel: 'Student Representation & 4 Advocacy Cards',
    aspectHint: '4:5 Portrait or 4:3 Editorial Photo',
    eyebrow: 'REPRESENTATION & ADVOCACY',
    headline: 'Your voice deserves to be heard.',
    subheadline:
      'From everyday campus challenges to ideas that shape the future, every student deserves a platform to be heard.',
    body: 'Campus Care routes infrastructure, dining, dormitory, and academic facility issues directly to accountable university departments.',
    ctaLabel: 'Report an Issue',
    ctaHref: '/student/report-issue',
    secondaryCtaLabel: 'View Governance',
    secondaryCtaHref: '/about#leadership',
    imageUrl: '/images/union/representation-assembly.jpg',
    imageAlt: 'AMU Student Union council representatives speaking during an assembly',
    meta: {
      items: [
        {
          id: 'rep-1',
          title: 'Submit an issue',
          description: 'Raise academic, housing, dining, or facility concerns directly to the council.',
          href: '/student/report-issue',
          imageUrl: '/images/union/about-stand-for.jpg',
          imageAlt: 'Student representatives reviewing campus issue priorities',
        },
        {
          id: 'rep-2',
          title: 'Share feedback and suggestions',
          description: 'Propose policy improvements and campus initiatives for upcoming senate reviews.',
          href: '/register',
          imageUrl: '/images/union/activities-symposium.jpg',
          imageAlt: 'Students sharing policy ideas at an open town hall',
        },
        {
          id: 'rep-3',
          title: 'Track reported concerns',
          description: 'Follow transparent status updates from intake through university resolution.',
          href: '/services/track-concerns',
          imageUrl: '/images/union/news-library.jpg',
          imageAlt: 'University study facilities monitored by Campus Care',
        },
        {
          id: 'rep-4',
          title: 'Connect with student representatives',
          description: 'Reach your college delegates and union executive office hours.',
          href: '/login',
          imageUrl: '/images/union/about-impact.jpg',
          imageAlt: 'Elected student union delegates collaborating across campuses',
        },
      ],
    },
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'events',
    sectionLabel: 'Events & Upcoming Cards Preview',
    aspectHint: '16:9 Feature Photo',
    eyebrow: 'EVENTS & ACTIVITIES',
    headline: 'Life beyond the classroom.',
    subheadline:
      'An evening of student-led talks, acoustic performances, and cross-faculty exhibitions celebrating creativity across all AMU campuses.',
    body: 'Stay connected with upcoming campus highlights or explore photos from past student gatherings.',
    ctaLabel: 'All Activities & Calendar',
    ctaHref: '/activities',
    secondaryCtaLabel: 'Past Highlights',
    secondaryCtaHref: '/activities/past',
    imageUrl: '/images/union/event-festival.jpg',
    imageAlt: 'Evening student symposium and cultural gathering at the campus amphitheater',
    meta: {
      calloutTitle: 'Nech Sar Student Culture & Ideas Festival',
      calloutDescription:
        'An evening of student-led talks, acoustic performances, and cross-faculty exhibitions celebrating creativity across all AMU campuses.',
      tag: 'Featured · Cultural & Innovation',
      subtitle: 'Nov 14 · Main Campus Amphitheater',
      items: [
        {
          id: 'evt-assembly',
          tag: 'Leadership',
          subtitle: 'Nov 20 · Senate Hall',
          title: 'Annual Student Assembly & Town Hall',
          description: 'Open floor with executive delegates on semester priorities and campus welfare.',
          imageUrl: '/images/union/activities-symposium.jpg',
          imageAlt: 'Student leaders speaking at the Annual Student Assembly in Senate Hall',
        },
        {
          id: 'evt-hackathon',
          tag: 'Technology',
          subtitle: 'Nov 28 · Engineering Block',
          title: 'Water & Climate Hackathon',
          description: '48-hour interdisciplinary build sprint focused on Rift Valley sustainability.',
          imageUrl: '/images/union/activities-workshop.jpg',
          imageAlt: 'Engineering and computing teams collaborating during the campus hackathon',
        },
        {
          id: 'evt-athletics',
          tag: 'Sports',
          subtitle: 'Dec 05 · Main Stadium',
          title: 'Inter-College Athletics Cup',
          description: 'Track, football, and volleyball finals uniting all six university campuses.',
          imageUrl: '/images/union/activities-athletics.jpg',
          imageAlt: 'AMU student athletes competing at the Main Stadium track',
        },
      ],
    },
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'news',
    sectionLabel: 'News & Default Dispatches Preview',
    aspectHint: '16:9 Editorial Feature',
    eyebrow: 'THE DISPATCH',
    headline: "What's happening around us.",
    subheadline:
      'Following joint consultations between the Student Union Academic Committee and university leadership, main and engineering reading halls will remain open around the clock with shuttle support.',
    body: 'Follow verified resolutions from Student Union committees, reading room extensions, and annual grant windows.',
    ctaLabel: 'Read All Dispatches',
    ctaHref: '/news',
    imageUrl: '/images/union/news-library.jpg',
    imageAlt: 'Arba Minch University student center plaza in morning light',
    meta: {
      calloutTitle: 'Extended 24-Hour Library Access Approved for Final Examination Weeks',
      calloutDescription:
        'Following joint consultations between the Student Union Academic Committee and university leadership, main and engineering reading halls will remain open around the clock with shuttle support.',
      tag: 'Featured Announcement',
      subtitle: 'Dec 10, 2026',
      items: [
        {
          id: 'story-1',
          tag: 'Official Notice',
          subtitle: 'Dec 06, 2026',
          title: 'Call for Applications: Student Club Annual Grant Cycle',
          description:
            'Registered student societies may submit activity proposals for spring semester funding.',
          imageUrl: '/images/union/about-story.jpg',
          imageAlt: 'Student society treasurers and leaders reviewing semester grant proposals',
        },
        {
          id: 'story-2',
          tag: 'Union Update',
          subtitle: 'Nov 29, 2026',
          title: 'Campus Dining & Cafeteria Quality Review Summary Published',
          description: "Read the Welfare Committee's inspection findings and scheduled menu improvements.",
          imageUrl: '/images/union/about-courtyard.jpg',
          imageAlt: 'Students discussing campus dining improvements in the central courtyard',
        },
        {
          id: 'story-3',
          tag: 'Student Story',
          subtitle: 'Nov 18, 2026',
          title:
            'Inside the AMU Makerspace: How Hydrology Students Built Low-Cost River Sensors',
          description:
            'A student-led engineering collective partners with local communities around Lake Chamo.',
          imageUrl: '/images/union/acad-engineering.jpg',
          imageAlt: 'Hydrology and engineering students building sensor prototypes in the makerspace',
        },
      ],
    },
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'opportunities',
    sectionLabel: 'Opportunities & 5 Pathways Rows',
    aspectHint: 'No Photo Required',
    eyebrow: 'OPPORTUNITIES',
    headline: 'Make your next move.',
    subheadline:
      'Curated pathways connecting AMU students to funding, practical experience, and leadership growth.',
    body: 'Explore scholarships, research assistantships, internship placements, and career endorsement clinics.',
    ctaLabel: 'Explore Opportunities',
    ctaHref: '/services/scholarships-internships',
    imageUrl: '/images/union/about-impact.jpg',
    imageAlt: 'AMU students preparing scholarship and leadership applications',
    meta: {
      items: [
        {
          id: 'opp-scholarships',
          title: 'Scholarships',
          description: 'Merit fellowships, research stipends, and international exchange grants.',
          href: '/services/scholarships-internships',
          imageUrl: '/images/union/club-academic.jpg',
          imageAlt: 'University students studying for merit scholarships in the library',
        },
        {
          id: 'opp-internships',
          title: 'Internships',
          description: 'Summer placements with engineering firms, NGOs, and regional institutions.',
          href: '/services/scholarships-internships',
          imageUrl: '/images/union/acad-engineering.jpg',
          imageAlt: 'Engineering students working on practical field placements',
        },
        {
          id: 'opp-competitions',
          title: 'Competitions',
          description: 'National debate tournaments, design challenges, and innovation prizes.',
          href: '/services/scholarships-internships',
          imageUrl: '/images/union/activities-past-robotics.jpg',
          imageAlt: 'Student teams presenting technical prototypes at innovation competitions',
        },
        {
          id: 'opp-volunteering',
          title: 'Volunteering',
          description: 'Campus orientation leadership, literacy tutoring, and community initiatives.',
          href: '/services/scholarships-internships',
          imageUrl: '/images/union/activities-greening.jpg',
          imageAlt: 'Student volunteers leading environmental outreach across campus',
        },
        {
          id: 'opp-training',
          title: 'Training and development',
          description: 'Workshops on civic leadership, public speaking, and career readiness.',
          href: '/services/scholarships-internships',
          imageUrl: '/images/union/activities-workshop.jpg',
          imageAlt: 'Students participating in leadership and career readiness workshops',
        },
      ],
    },
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'cta',
    sectionLabel: 'Closing Invitation',
    aspectHint: '4:3 Editorial Photo',
    eyebrow: 'Join the Movement',
    headline: 'The university is ours to shape.',
    subheadline: 'Connect, participate and make your voice count.',
    body: 'Join an existing society, nominate yourself as a hall representative, or propose a new student initiative.',
    ctaLabel: 'Join the Union',
    ctaHref: '/register',
    secondaryCtaLabel: 'Sign in to Portal',
    secondaryCtaHref: '/login',
    imageUrl: '/images/union/activities-past-orientation.jpg',
    imageAlt: 'AMU Student Union members welcoming students on campus',
  },

  // =========================================================================
  // ABOUT US (/about)
  // =========================================================================
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'hero',
    sectionLabel: 'About Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / About',
    headline: 'More than a union. A voice for every student.',
    subheadline:
      'Representing undergraduate and postgraduate learners across Main, Chamo, Abaya, Kulfo, Sawla, and Nech Sar campuses.',
    body: 'Learn how our elected council, academic committees, and welfare taskforces serve the university community.',
    ctaLabel: 'Meet Our Leadership',
    ctaHref: '#leadership',
    imageUrl: '/images/union/about-hero.jpg',
    imageAlt: 'Student Union delegates gathered in the Arba Minch University hall',
  },
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'story',
    sectionLabel: 'Our Story Feature & Caption',
    aspectHint: '4:3 Editorial Photo',
    eyebrow: 'Our Heritage',
    headline: 'Built on the power of student representation.',
    subheadline: 'Built by generations of Arba Minch University delegates.',
    body: 'Our Student Union connects academic life, residence welfare, civic leadership, and rich cultural heritage into one cohesive representative body.',
    ctaLabel: 'Read Charter',
    ctaHref: '#what-we-stand-for',
    imageUrl: '/images/union/about-story.jpg',
    imageAlt: 'Arba Minch University academic grounds and student walkways',
    meta: {
      secondaryBody:
        'Through delegated campus councils, the Union coordinates unified representation and shared student services across Main, Chamo, Abaya, Kulfo, Sawla, and Nech Sar campuses.',
      caption: 'Student representatives collaborating on policy and campus community initiatives.',
    },
  },
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'mission',
    sectionLabel: 'Mission, Vision & 6 Core Values',
    aspectHint: 'No Photo Required',
    eyebrow: 'MISSION',
    headline:
      'Represent student interests and advocate for an inclusive, supportive university environment.',
    subheadline: 'Build a connected, empowered and engaged student community.',
    body: 'Six principles guiding every council decision, student service, and campus partnership.',
    ctaLabel: 'See Our Mandate',
    ctaHref: '#what-we-stand-for',
    imageUrl: '/images/union/about-courtyard.jpg',
    imageAlt: 'Arba Minch University students collaborating in the central courtyard',
    meta: {
      items: [
        { id: 'val-1', title: 'Representation', tag: 'accent' },
        { id: 'val-2', title: 'Transparency', tag: 'accent' },
        { id: 'val-3', title: 'Inclusion', tag: 'accent' },
        { id: 'val-4', title: 'Accountability' },
        { id: 'val-5', title: 'Leadership' },
        { id: 'val-6', title: 'Collaboration' },
      ],
    },
  },
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'stand-for',
    sectionLabel: 'What We Stand For & 6 Mandate Pillars',
    aspectHint: '4:3 Editorial Photo',
    eyebrow: 'WHAT WE STAND FOR',
    headline: 'Our mandate across campus life.',
    subheadline:
      'Six core commitments anchoring student representation, welfare, and democratic participation.',
    body: 'From senate advocacy to dormitory welfare and grant support, our mandate serves every AMU student.',
    ctaLabel: 'View Leadership',
    ctaHref: '#leadership',
    imageUrl: '/images/union/about-stand-for.jpg',
    imageAlt: 'Students collaborating on campus initiatives',
    meta: {
      items: [
        {
          id: 'mand-1',
          title: 'Student representation',
          description:
            'Advocating for student perspectives within university senate, faculty boards, and campus committees.',
        },
        {
          id: 'mand-2',
          title: 'Student welfare and support',
          description:
            'Monitoring residential life, dining services, health access, and everyday campus wellbeing.',
        },
        {
          id: 'mand-3',
          title: 'Community development',
          description:
            'Supporting student-led clubs, cultural associations, and peer networks across every campus.',
        },
        {
          id: 'mand-4',
          title: 'Leadership and participation',
          description:
            'Encouraging democratic participation, transparent elections, and civic responsibility.',
        },
        {
          id: 'mand-5',
          title: 'Student opportunities',
          description:
            'Connecting students with scholarships, internships, competitions, and skill-building programs.',
        },
        {
          id: 'mand-6',
          title: 'Communication and advocacy',
          description:
            'Maintaining open channels for official notices, issue reporting, and transparent council updates.',
        },
      ],
    },
  },
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'leadership',
    sectionLabel: 'Leadership Intro',
    aspectHint: 'No Photo Required',
    eyebrow: 'LEADERSHIP',
    headline: 'The people behind your voice.',
    subheadline: 'Elected Student Union executive officers holding weekly open office hours.',
    body: 'Meet the Student Union executive team serving across Main Campus and sister colleges.',
    ctaLabel: 'Meet Our Leadership',
    ctaHref: '#leadership',
    imageUrl: '/images/union/about-hero.jpg',
    imageAlt: 'Executive cabinet members of the AMU Student Union',
  },
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'departments',
    sectionLabel: 'Departments & 4 Governance Units',
    aspectHint: 'No Photo Required',
    eyebrow: 'GOVERNANCE & STRUCTURE',
    headline: 'Departments and structure.',
    subheadline:
      'The Student Union operates through dedicated executive offices and standing committees chartered to serve every Arba Minch University campus.',
    body: 'Standing offices coordinate Senate Affairs, Welfare Services, Clubs & Sports, and Outreach.',
    ctaLabel: 'View Executive Roster',
    ctaHref: '#leadership',
    imageUrl: '/images/union/representation-assembly.jpg',
    imageAlt: 'Student council standing committee assembly',
    meta: {
      items: [
        {
          id: 'dept-1',
          title: 'Academic & Senate Affairs',
          description:
            'Coordinates faculty delegates, library and curriculum feedback, and academic policy representation.',
        },
        {
          id: 'dept-2',
          title: 'Student Welfare & Services',
          description:
            'Oversees dormitory, dining, health, and campus facility issue intake and resolution tracking.',
        },
        {
          id: 'dept-3',
          title: 'Clubs, Culture & Sports',
          description:
            'Supports registered student societies, annual grants, cultural showcases, and inter-college athletics.',
        },
        {
          id: 'dept-4',
          title: 'Communications & Outreach',
          description:
            'Publishes official notices, council dispatches, and student opportunity announcements.',
        },
      ],
    },
  },
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'impact',
    sectionLabel: 'Our Impact Feature & Highlights',
    aspectHint: '16:9 Editorial Photo',
    eyebrow: 'OUR IMPACT',
    headline: 'Work grounded in everyday student life.',
    subheadline:
      'From university-wide campus representation to real-time Campus Care resolution tracking, every milestone reflects collective student action.',
    body: 'Six campuses represented, active student societies, and verified Campus Care improvements.',
    ctaLabel: 'Track Campus Concerns',
    ctaHref: '/services/track-concerns',
    imageUrl: '/images/union/about-impact.jpg',
    imageAlt: 'Students walking along a sunlit tree-lined pathway at Arba Minch University',
    meta: {
      items: [
        {
          id: 'imp-1',
          title: '6 Campuses',
          subtitle: 'Campuses Represented',
          description:
            'Main, Chamo, Abaya, Kulfo, Sawla, and Nech Sar unified under one Student Council.',
        },
        {
          id: 'imp-2',
          title: '28+ Societies',
          subtitle: 'Active Student Clubs',
          description:
            'Registered academic, technical, cultural, athletic, and volunteer organizations.',
        },
      ],
    },
  },
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'join',
    sectionLabel: 'Closing Join CTA',
    aspectHint: 'No Photo Required',
    eyebrow: 'Get Involved',
    headline: 'Your voice belongs here.',
    subheadline:
      'Be part of a community that believes in representation, collaboration and meaningful change.',
    body: 'Register for the Student Portal or report an issue directly to campus teams.',
    ctaLabel: 'Join the Union',
    ctaHref: '/register',
    secondaryCtaLabel: 'Report a Campus Issue',
    secondaryCtaHref: '/student/report-issue',
    imageUrl: '/images/union/about-story.jpg',
    imageAlt: 'Students engaging in Student Union governance on campus',
  },

  // =========================================================================
  // COMMUNITY: CLUBS & ORGANIZATIONS (/community/clubs)
  // =========================================================================
  {
    pageKey: 'community-clubs',
    pageLabel: 'Community: Clubs & Organizations',
    publicHref: '/community/clubs',
    sectionKey: 'hero',
    sectionLabel: 'Clubs Directory Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Community / Clubs & Organizations',
    headline: 'Find your people. Build your community.',
    subheadline:
      'Discover student-led societies, technical guilds, cultural circles, and service organizations open to every Arba Minch University student.',
    body: 'Browse active organizations by campus interest or register directly when membership windows are open.',
    ctaLabel: 'Explore Clubs',
    ctaHref: '#club-discovery',
    imageUrl: '/images/union/clubs-hero.jpg',
    imageAlt: 'Arba Minch University student clubs fair on campus lawn',
  },
  {
    pageKey: 'community-clubs',
    pageLabel: 'Community: Clubs & Organizations',
    publicHref: '/community/clubs',
    sectionKey: 'clubs-president',
    sectionLabel: 'Clubs & Societies President',
    aspectHint: '4:5 Portrait Frame',
    eyebrow: 'Clubs & Societies President',
    headline: 'Student Union Clubs & Societies Coordinator',
    subheadline: 'Main Campus · Student Union Annex Room 104 · clubs@amu.edu.et',
    body: 'Overseeing all chartered student clubs, societies, cultural ensembles, and campus volunteer networks across Arba Minch University—supporting activity grants, compliance, and student onboarding.',
    ctaLabel: 'Browse Directory',
    ctaHref: '#club-discovery',
    imageUrl: '/images/union/representation-assembly.jpg',
    imageAlt: 'President of Arba Minch University Student Clubs and Societies',
  },
  {
    pageKey: 'community-clubs',
    pageLabel: 'Community: Clubs & Organizations',
    publicHref: '/community/clubs',
    sectionKey: 'directory',
    sectionLabel: 'Directory Header',
    aspectHint: 'No Photo Required',
    eyebrow: 'DIRECTORY · /COMMUNITY/CLUBS',
    headline: 'Explore student communities.',
    subheadline: 'Filter chartered clubs by track, college, or registration status.',
    body: 'Select any organization card or list row to inspect schedule details and submit a student membership form.',
    ctaLabel: 'View All Clubs',
    ctaHref: '#club-discovery',
    imageUrl: '/images/union/clubs-hero.jpg',
    imageAlt: 'Students discovering campus clubs',
  },
  {
    pageKey: 'community-clubs',
    pageLabel: 'Community: Clubs & Organizations',
    publicHref: '/community/clubs',
    sectionKey: 'membership',
    sectionLabel: 'How Membership Works & 3 Steps',
    aspectHint: 'No Photo Required',
    eyebrow: 'MEMBERSHIP',
    headline: 'Your next community starts here.',
    subheadline:
      'Three simple steps to explore societies and submit your student membership registration.',
    body: 'Discover an organization, review meeting schedules, and submit your student ID and interest note.',
    ctaLabel: 'Browse Clubs',
    ctaHref: '#club-discovery',
    imageUrl: '/images/union/clubs-academic.jpg',
    imageAlt: 'Student society onboarding session',
    meta: {
      items: [
        {
          id: 'step-1',
          tag: 'Step 1',
          title: 'Discover an organization',
          description: 'Browse registered clubs by discipline, campus, or shared creative interest.',
        },
        {
          id: 'step-2',
          tag: 'Step 2',
          title: 'Explore its activities and requirements',
          description:
            'Open any organization profile to review meeting schedules, leadership contacts, and membership criteria.',
        },
        {
          id: 'step-3',
          tag: 'Step 3',
          title: 'Submit a membership request',
          description:
            'Send your student ID and interest note directly to the club coordinator for onboarding.',
        },
      ],
    },
  },

  // =========================================================================
  // COMMUNITY: ACADEMIC & INNOVATION (/community/academic-innovation)
  // =========================================================================
  {
    pageKey: 'community-academic',
    pageLabel: 'Community: Academic & Innovation',
    publicHref: '/community/academic-innovation',
    sectionKey: 'hero',
    sectionLabel: 'Academic Hub Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Community / Academic & Innovation',
    headline: "Think boldly. Create what's next.",
    subheadline:
      'Interdisciplinary guilds, engineering makerspaces, peer study circles, and hackathon teams across AMU.',
    body: 'Explore student-run labs in software, water engineering, entrepreneurship, and applied sciences.',
    ctaLabel: 'Explore Communities',
    ctaHref: '#academic-communities',
    imageUrl: '/images/union/acad-hero.jpg',
    imageAlt: 'Students collaborating inside the engineering innovation hub',
  },
  {
    pageKey: 'community-academic',
    pageLabel: 'Community: Academic & Innovation',
    publicHref: '/community/academic-innovation',
    sectionKey: 'directory',
    sectionLabel: 'Academic Disciplines Header',
    aspectHint: 'No Photo Required',
    eyebrow: 'DISCIPLINES & LABS · /COMMUNITY/ACADEMIC-INNOVATION',
    headline: 'Academic & innovation communities.',
    subheadline: 'Filter faculty research circles, robotics labs, and venture incubators across AMU.',
    body: 'Join a peer research circle or request student innovation lab access.',
    ctaLabel: 'Filter Disciplines',
    ctaHref: '#academic-communities',
    imageUrl: '/images/union/acad-engineering.jpg',
    imageAlt: 'Students prototyping engineering systems',
  },
  {
    pageKey: 'community-academic',
    pageLabel: 'Community: Academic & Innovation',
    publicHref: '/community/academic-innovation',
    sectionKey: 'stories',
    sectionLabel: 'Featured Innovation Stories',
    aspectHint: 'No Photo Required',
    eyebrow: 'FEATURED INNOVATION STORIES',
    headline: 'Ideas taking shape on campus.',
    subheadline:
      'Student-engineered prototypes, campus research circles, and national competition milestones across Arba Minch University.',
    body: 'Highlights from the AMU Makerspace, AgriTech teams, and hackathon winners.',
    ctaLabel: 'Read Campus News',
    ctaHref: '/news',
    imageUrl: '/images/union/acad-engineering.jpg',
    imageAlt: 'Student engineers testing hydrology telemetry hardware',
    meta: {
      items: [
        {
          id: 'acad-story-1',
          tag: 'Student Project · Water & IoT',
          title: 'Lake Chamo Smart Hydrology & River-Level Sensor Network',
          description:
            'Built by Civil & Electrical Engineering undergraduates at Main Campus, deploying low-cost solar telemetry nodes to help local agricultural cooperatives monitor seasonal water flow.',
        },
        {
          id: 'acad-story-2',
          tag: 'Student Startup · AgriTech',
          title: 'Nech Sar Solar Cold-Chain Produce Telemetry',
          description:
            'Student-founded venture incubated at the AMU Innovation Hub, reducing post-harvest spoilage for regional fruit growers through mobile sensor alerts.',
        },
        {
          id: 'acad-story-3',
          tag: 'Academic Competition · National Recognition',
          title: '1st Place — Inter-University Rift Valley Climate Hackathon',
          description:
            'Cross-faculty Software Engineering and Hydrology team recognized for an open-data campus water conservation dashboard.',
        },
      ],
    },
  },
  {
    pageKey: 'community-academic',
    pageLabel: 'Community: Academic & Innovation',
    publicHref: '/community/academic-innovation',
    sectionKey: 'competitions',
    sectionLabel: 'Competitions & 6 Program Cards',
    aspectHint: 'No Photo Required',
    eyebrow: 'COMPETITIONS & PROGRAMS',
    headline: 'Put your curiosity to work.',
    subheadline:
      'Year-round hackathons, research symposia, and entrepreneurship workshops open to all AMU students.',
    body: 'Explore hackathons, paper competitions, innovation workshops, and technology demo days.',
    ctaLabel: 'Explore Opportunities',
    ctaHref: '/#opportunities',
    imageUrl: '/images/union/acad-hero.jpg',
    imageAlt: 'Student teams presenting at campus research symposium',
    meta: {
      items: [
        {
          id: 'prog-1',
          title: 'Hackathons',
          description: '48-hour software and civic technology build sprints.',
        },
        {
          id: 'prog-2',
          title: 'Research competitions',
          description: 'Annual undergraduate paper and poster presentations.',
        },
        {
          id: 'prog-3',
          title: 'Academic challenges',
          description: 'Inter-college quizzes, moot courts, and case debates.',
        },
        {
          id: 'prog-4',
          title: 'Innovation workshops',
          description: 'Hands-on CAD, data science, and prototyping clinics.',
        },
        {
          id: 'prog-5',
          title: 'Entrepreneurship programs',
          description: 'Venture validation, pitch coaching, and seed mentorship.',
        },
        {
          id: 'prog-6',
          title: 'Technology events',
          description: 'Guest lectures, demo days, and engineering showcases.',
        },
      ],
    },
  },
  {
    pageKey: 'community-academic',
    pageLabel: 'Community: Academic & Innovation',
    publicHref: '/community/academic-innovation',
    sectionKey: 'cta',
    sectionLabel: 'Start Initiative CTA',
    aspectHint: 'No Photo Required',
    eyebrow: 'Student Initiatives',
    headline: 'Your next big idea starts with a community.',
    subheadline: 'Connect with an existing research guild or propose a new academic initiative.',
    body: 'Submit your concept for Student Union mentorship and lab coordination.',
    ctaLabel: 'Explore Existing Organizations',
    ctaHref: '/#community',
    imageUrl: '/images/union/acad-hero.jpg',
    imageAlt: 'Arba Minch University student innovators',
  },

  // =========================================================================
  // COMMUNITY: CULTURE, ARTS & SPORTS (/community/culture-arts-sports)
  // =========================================================================
  {
    pageKey: 'community-culture',
    pageLabel: 'Community: Culture, Arts & Sports',
    publicHref: '/community/culture-arts-sports',
    sectionKey: 'hero',
    sectionLabel: 'Culture & Sports Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Community / Culture, Arts & Sports',
    headline: 'Celebrate culture. Express yourself. Play together.',
    subheadline:
      'A vibrant community where creativity, culture, talent and teamwork bring students together.',
    body: 'Join heritage groups, fine arts circles, campus music studios, and inter-faculty athletics.',
    ctaLabel: 'Explore Communities',
    ctaHref: '#cultural-communities',
    secondaryCtaLabel: 'Discover Activities',
    secondaryCtaHref: '#sports-recreation',
    imageUrl: '/images/union/culture-hero.jpg',
    imageAlt: 'Students celebrating culture and music on stage at AMU',
  },
  {
    pageKey: 'community-culture',
    pageLabel: 'Community: Culture, Arts & Sports',
    publicHref: '/community/culture-arts-sports',
    sectionKey: 'cultural',
    sectionLabel: 'Cultural Communities & Focus Items',
    aspectHint: '16:10 Editorial Photo',
    eyebrow: 'Cultural Communities · /community/culture-arts-sports',
    headline: 'Culture connects us.',
    subheadline:
      'Celebrate diverse heritages, share traditions, and experience music, dance, and language on campus.',
    body: 'Annual Cultural Week uniting student associations across all faculties.',
    ctaLabel: 'Explore Heritage Circles',
    ctaHref: '#cultural-communities',
    imageUrl: '/images/union/clubs-cultural-cover.jpg',
    imageAlt:
      'Students celebrating traditional Ethiopian heritage and music at the AMU cultural festival',
    meta: {
      calloutTitle: 'Campus Heritage Showcase',
      primaryImageCaption: 'Annual Cultural Week uniting student associations across all faculties.',
      items: [
        {
          id: 'heritage',
          title: 'Cultural associations & heritage groups',
          subtitle: 'Thursdays · 17:00',
          tag: 'Student Union Cultural Hall',
          description:
            'Student-led regional heritage associations hosting storytelling evenings, culinary tastings, and annual campus heritage showcases.',
        },
        {
          id: 'dance-music',
          title: 'Traditional dance & music communities',
          subtitle: 'Tue & Fri · 16:30',
          tag: 'Amphitheatre Rehearsal Room',
          description:
            'Collaborative ensembles practicing traditional instrumentation, choreography, and ceremonial performances for university-wide festivals.',
        },
        {
          id: 'language-circles',
          title: 'Performing arts & language circles',
          subtitle: 'Wednesdays · 18:00',
          tag: 'Humanities Courtyard Pavilion',
          description:
            'Open-mic poetry, multilingual conversation cafés, and dramatic readings welcoming beginners and seasoned performers alike.',
        },
      ],
    },
  },
  {
    pageKey: 'community-culture',
    pageLabel: 'Community: Culture, Arts & Sports',
    publicHref: '/community/culture-arts-sports',
    sectionKey: 'arts',
    sectionLabel: 'Arts & Creative Communities',
    aspectHint: '4:3 Feature Photo',
    eyebrow: 'Arts & Creative Communities',
    headline: 'Creativity has a place here.',
    subheadline:
      'Whether behind a lens, on stage, or with a sketchbook, there is a space for your creative expression.',
    body: 'Explore campus circles in film, photography, literature, theatre, fine arts, and acoustic music.',
    ctaLabel: 'View Creative Circles',
    ctaHref: '#arts-creative',
    imageUrl: '/images/union/clubs-arts-cover.jpg',
    imageAlt: 'Students collaborating on creative photography, music, and stage arts projects',
    meta: {
      items: [
        {
          id: 'photography',
          title: 'Photography & film',
          tag: 'AMU Visual Storytelling & Film Club',
          subtitle: 'Weekly campus photo walks & critiques',
          description:
            'Documentary photography, short student cinema, color grading clinics, and semester campus exhibitions.',
        },
        {
          id: 'music',
          title: 'Music',
          tag: 'Campus Acoustic & Choir Guild',
          subtitle: 'Open jam sessions every Wednesday',
          description:
            'Vocal ensembles, acoustic bands, and sound-engineering mentorship inside the Student Center studio.',
        },
        {
          id: 'theatre',
          title: 'Theatre & drama',
          tag: 'Arba Minch Stage Society',
          subtitle: 'Twice-weekly script & stage rehearsals',
          description:
            'Original student plays, classic adaptations, stagecraft, and annual Main Hall drama nights.',
        },
        {
          id: 'visual-arts',
          title: 'Visual arts',
          tag: 'Canvas & Mural Atelier',
          subtitle: 'Open studio hours every Friday',
          description:
            'Painting, illustration, printmaking, and collaborative campus mural projects.',
        },
        {
          id: 'design',
          title: 'Design',
          tag: 'Union Editorial & Media Lab',
          subtitle: 'Design sprints every Thursday',
          description:
            'Poster typography, motion graphics, and visual identity support for student-led initiatives.',
        },
        {
          id: 'literature',
          title: 'Writing & literature',
          tag: 'Ink & Voice Literary Circle',
          subtitle: 'Bi-weekly reading salons',
          description:
            'Short fiction, essays, spoken-word nights, and contributions to the annual Student Union anthology.',
        },
      ],
    },
  },
  {
    pageKey: 'community-culture',
    pageLabel: 'Community: Culture, Arts & Sports',
    publicHref: '/community/culture-arts-sports',
    sectionKey: 'sports',
    sectionLabel: 'Sports & Recreation (Both Photos & Tracks)',
    aspectHint: '4:5 Dual Athletic Photos',
    eyebrow: 'Sports & Recreation',
    headline: 'More than a game.',
    subheadline:
      'Stay active, build team spirit, and represent your faculty or campus in friendly and competitive athletics.',
    body: 'Inter-faculty football, basketball, volleyball, track athletics, and outdoor recreation.',
    ctaLabel: 'Explore campus sports societies',
    ctaHref: '/community/clubs',
    imageUrl: '/images/union/clubs-athletics-cover.jpg',
    imageAlt: 'Students competing in campus track and football athletics',
    meta: {
      secondaryImageUrl: '/images/union/culture-basketball.jpg',
      secondaryImageAlt: 'Students playing basketball on the outdoor university court',
      items: [
        {
          id: 'sp-1',
          subtitle: 'Team Activities',
          title: 'Football, Basketball, Volleyball & Athletics',
        },
        {
          id: 'sp-2',
          subtitle: 'Upcoming Competitions',
          title: 'Inter-Faculty Cup & Indoor Tournaments',
        },
        {
          id: 'sp-3',
          subtitle: 'Participation',
          title: 'Student Sports Clubs & Outdoor Recreation',
        },
      ],
    },
  },
  {
    pageKey: 'community-culture',
    pageLabel: 'Community: Culture, Arts & Sports',
    publicHref: '/community/culture-arts-sports',
    sectionKey: 'highlights',
    sectionLabel: 'Community Highlights (Both Photos)',
    aspectHint: '16:10 + 4:5 Dual Photos',
    eyebrow: 'Community Highlights',
    headline: 'Moments that bring the campus together.',
    subheadline:
      'From annual cultural festivals to creative showcases and sports finals, these events create lasting campus memories.',
    body: 'Main Quadrangle festivals, open-air music showcases, and stadium championship matches.',
    ctaLabel: 'Past Highlights',
    ctaHref: '/activities/past',
    imageUrl: '/images/union/culture-highlights-main.jpg',
    imageAlt: 'Large student gathering enjoying an outdoor campus music and arts festival',
    meta: {
      calloutTitle: 'Main Quadrangle Festival',
      primaryImageCaption:
        'Live music, student-run booths, and cross-faculty cultural celebration.',
      secondaryImageUrl: '/images/union/culture-highlights-side.jpg',
      secondaryImageAlt: 'Students cheering together during an inter-faculty championship final',
      tag: 'Inter-Faculty Finals',
      secondaryImageCaption: 'Standing-room energy across courts and stadium bleachers.',
    },
  },
  {
    pageKey: 'community-culture',
    pageLabel: 'Community: Culture, Arts & Sports',
    publicHref: '/community/culture-arts-sports',
    sectionKey: 'cta',
    sectionLabel: 'Join the Movement CTA',
    aspectHint: 'No Photo Required',
    eyebrow: 'Campus Community',
    headline: 'Bring your passion. Find your people.',
    subheadline:
      'Discover clubs, activities, and communities ready to welcome your energy and ideas.',
    body: 'Connect with Student Union societies across Main Campus and sister campuses.',
    ctaLabel: 'Explore All Communities',
    ctaHref: '/community/clubs',
    secondaryCtaLabel: 'Start a New Organization',
    secondaryCtaHref: '/community/clubs#register-org',
    imageUrl: '/images/union/culture-hero.jpg',
    imageAlt: 'Students gathering for cultural showcase',
  },

  // =========================================================================
  // ACTIVITIES & EVENTS (/activities)
  // =========================================================================
  {
    pageKey: 'activities',
    pageLabel: 'Activities & Events',
    publicHref: '/activities',
    sectionKey: 'hero',
    sectionLabel: 'Activities Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Activities',
    headline: 'Make every moment count.',
    subheadline:
      "Discover what's happening across our university. From inspiring conversations to unforgettable experiences, find your next reason to participate.",
    body: 'Browse upcoming conferences, workshops, tournaments, and seasonal cultural festivals.',
    ctaLabel: 'Explore Events',
    ctaHref: '#discover-activities',
    secondaryCtaLabel: 'View Calendar',
    secondaryCtaHref: '#event-calendar',
    imageUrl: '/images/union/activities-hero.jpg',
    imageAlt: 'Arba Minch University students gathered at an open-air campus festival',
  },
  {
    pageKey: 'activities',
    pageLabel: 'Activities & Events',
    publicHref: '/activities',
    sectionKey: 'directory',
    sectionLabel: 'Events Directory Header',
    aspectHint: 'No Photo Required',
    eyebrow: 'Discover Activities · /activities',
    headline: 'Find something happening.',
    subheadline:
      'Search by event name, filter by timeframe, or jump directly to the monthly calendar.',
    body: 'Live Student Union event feed and scheduled academic, cultural, and athletic programs.',
    ctaLabel: 'Calendar View',
    ctaHref: '#event-calendar',
    imageUrl: '/images/union/event-festival.jpg',
    imageAlt: 'Students attending a campus evening festival',
  },
  {
    pageKey: 'activities',
    pageLabel: 'Activities & Events',
    publicHref: '/activities',
    sectionKey: 'get-involved',
    sectionLabel: 'Participate Tracks & Closing CTA',
    aspectHint: 'No Photo Required',
    eyebrow: 'Participate',
    headline: "Don't just watch. Be part of it.",
    subheadline: 'Your next university experience starts here.',
    body: 'Explore opportunities, discover events and make your university journey more memorable.',
    ctaLabel: 'Explore Opportunities',
    ctaHref: '/#opportunities',
    secondaryCtaLabel: 'Explore Activities',
    secondaryCtaHref: '#discover-activities',
    imageUrl: '/images/union/activities-hero.jpg',
    imageAlt: 'Student volunteers and participants at campus festival',
    meta: {
      items: [
        {
          id: 'part-1',
          title: 'Volunteer for events',
          description: 'Support hospitality, stage logistics, and campus orientation crews.',
          tag: 'accent',
        },
        {
          id: 'part-2',
          title: 'Participate in competitions',
          description: 'Enter debate rounds, hackathons, and inter-faculty tournaments.',
          tag: 'accent',
        },
        {
          id: 'part-3',
          title: 'Attend workshops',
          description: 'Build practical skills through peer-led seminars and studio clinics.',
        },
        {
          id: 'part-4',
          title: 'Help organize university activities',
          description: 'Join planning committees with the Student Union Activities Office.',
        },
      ],
    },
  },

  // =========================================================================
  // PAST ACTIVITIES & ARCHIVE (/activities/past)
  // =========================================================================
  {
    pageKey: 'activities-past',
    pageLabel: 'Past Activities & Highlights',
    publicHref: '/activities/past',
    sectionKey: 'hero',
    sectionLabel: 'Past Highlights Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Activities / Past Activities',
    headline: 'Moments worth remembering.',
    subheadline:
      'Explore the experiences, achievements and memories that bring our university community together.',
    body: 'Browse archived conferences, cultural celebrations, and student milestones.',
    ctaLabel: 'View Archive',
    ctaHref: '#past-archive-heading',
    imageUrl: '/images/union/activities-past-hero.jpg',
    imageAlt: 'University students celebrating together outdoors on campus',
  },
  {
    pageKey: 'activities-past',
    pageLabel: 'Past Activities & Highlights',
    publicHref: '/activities/past',
    sectionKey: 'archive',
    sectionLabel: 'Archive Section Header',
    aspectHint: 'No Photo Required',
    eyebrow: 'Activity Archive · /activities/past',
    headline: 'Archive of campus life',
    subheadline: 'Search past university events by year or category.',
    body: 'Cultural showcases, innovation competitions, athletics finals, and volunteer drives.',
    ctaLabel: 'Upcoming Activities',
    ctaHref: '/activities',
    imageUrl: '/images/union/activities-past-orientation.jpg',
    imageAlt: 'AMU past student event orientation',
  },
  {
    pageKey: 'activities-past',
    pageLabel: 'Past Activities & Highlights',
    publicHref: '/activities/past',
    sectionKey: 'gallery',
    sectionLabel: 'Photo Gallery Cards & Featured Memory',
    aspectHint: '16:9 Memory + 4 Gallery Photos',
    eyebrow: 'Featured Memory',
    headline: 'Semester Opening Assembly & Community Fair',
    subheadline:
      'Welcoming incoming cohorts to Arba Minch University with student-led campus tours, club introductions, and an evening cultural program.',
    body: 'The next memory could be yours.',
    ctaLabel: 'Discover Upcoming Activities',
    ctaHref: '/activities',
    imageUrl: '/images/union/activities-hero.jpg',
    imageAlt: 'Students gathering at the Semester Opening Assembly and Community Fair',
    meta: {
      calloutTitle: 'Through the lens of campus life.',
      tag: 'Photo Highlights',
      items: [
        {
          id: 'photo-symposium',
          title: 'Evening symposium at the Main Campus Amphitheater.',
          imageUrl: '/images/union/activities-featured-festival.jpg',
          imageAlt: 'Evening symposium at the Main Campus Amphitheater',
        },
        {
          id: 'photo-studio',
          title: 'Fine arts open studio exhibition.',
          imageUrl: '/images/union/activities-studio-art.jpg',
          imageAlt: 'Fine arts open studio exhibition',
        },
        {
          id: 'photo-volunteers',
          title: 'Student volunteers during campus greening initiative.',
          imageUrl: '/images/union/activities-greening.jpg',
          imageAlt: 'Student volunteers during campus greening initiative',
        },
        {
          id: 'photo-orientation',
          title: 'Students walking together after orientation week.',
          imageUrl: '/images/union/activities-past-orientation.jpg',
          imageAlt: 'Students walking together after orientation week',
        },
      ],
    },
  },

  // =========================================================================
  // NEWS & OFFICIAL DISPATCHES (/news)
  // =========================================================================
  {
    pageKey: 'news',
    pageLabel: 'News & Official Dispatches',
    publicHref: '/news',
    sectionKey: 'hero',
    sectionLabel: 'Newsroom Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / News & Dispatches',
    headline: 'The AMU Student Dispatch.',
    subheadline:
      'Official union notices, welfare inspection summaries, campus operational bulletins, and student-led innovation stories across Arba Minch University.',
    body: 'Stay informed on senate resolutions, library extensions, club grant windows, and campus stories.',
    ctaLabel: 'Read Featured Notice',
    ctaHref: '#featured-dispatch',
    secondaryCtaLabel: 'Browse Full Archive',
    secondaryCtaHref: '#news-archive',
    imageUrl: '/images/union/news-library.jpg',
    imageAlt: 'Students collaborating at the Arba Minch University library plaza',
  },
  {
    pageKey: 'news',
    pageLabel: 'News & Official Dispatches',
    publicHref: '/news',
    sectionKey: 'archive',
    sectionLabel: 'News Archive & Briefing CTA',
    aspectHint: 'No Photo Required',
    eyebrow: 'The Dispatch Archive · /news',
    headline: 'All stories & official notices.',
    subheadline: 'Get campus updates before Monday lectures.',
    body: 'Receive verified council resolutions, grant deadlines, and campus facility alerts in one concise weekly summary.',
    ctaLabel: 'Explore Clubs Desk',
    ctaHref: '/community/clubs',
    imageUrl: '/images/union/about-stand-for.jpg',
    imageAlt: 'AMU Student Union bulletin board',
  },

  // =========================================================================
  // SERVICES: REPORT ISSUE (/services/report-issue)
  // =========================================================================
  {
    pageKey: 'services-report',
    pageLabel: 'Service: Report a Campus Issue',
    publicHref: '/services/report-issue',
    sectionKey: 'hero',
    sectionLabel: 'Report Issue Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Student Services / Report a Campus Issue',
    headline: 'Speak up when campus systems fall short.',
    subheadline:
      'AMU Student Union Campus Care routes facility, water, electrical, ICT, and welfare issues directly to responsible university teams with public accountability.',
    body: 'Select an issue category to preview routing SLA expectations or launch the official Student Issue Form.',
    ctaLabel: 'Open Student Issue Form',
    ctaHref: '/student/report-issue',
    secondaryCtaLabel: 'Review Categories & Advisories',
    secondaryCtaHref: '#triage-guide',
    imageUrl: '/images/union/about-courtyard.jpg',
    imageAlt: 'Students walking across the Arba Minch University campus courtyard',
  },
  {
    pageKey: 'services-report',
    pageLabel: 'Service: Report a Campus Issue',
    publicHref: '/services/report-issue',
    sectionKey: 'triage',
    sectionLabel: 'Triage Protocol & After-Hours Callout',
    aspectHint: 'No Photo Required',
    eyebrow: 'Campus Care Triage · /services/report-issue',
    headline: 'Route your concern to the right team.',
    subheadline: 'From student intake to verified fix.',
    body: 'Select your campus zone and maintenance track for direct SLA-tracked assignment and student-verified closure.',
    ctaLabel: 'Track Reported Concerns',
    ctaHref: '/services/track-concerns',
    secondaryCtaLabel: 'Report Now',
    secondaryCtaHref: '/student/report-issue',
    imageUrl: '/images/union/about-impact.jpg',
    imageAlt: 'AMU facility inspection overview',
    meta: {
      calloutTitle: 'After-Hours Urgent Dormitory & Campus Safety Escalation',
      calloutDescription:
        'For urgent electrical sparks, major pipe bursts, or security risks outside office hours, contact Main Gate Duty Desk directly or file an Urgent-priority report.',
      items: [
        {
          id: 'step-01',
          tag: '01',
          title: 'Select category & location',
          description:
            'Pinpoint your campus, dormitory block, lecture hall, or outdoor zone—or scan a building QR sticker.',
        },
        {
          id: 'step-02',
          tag: '02',
          title: 'Automatic department routing',
          description:
            'Campus Care routes your ticket directly to Water, Electrical, Estates, ICT, or Welfare units with SLA tracking.',
        },
        {
          id: 'step-03',
          tag: '03',
          title: 'Student-verified closure',
          description:
            'Maintenance teams upload completion notes and after-photos before your concern closes transparently.',
        },
      ],
    },
  },

  // =========================================================================
  // SERVICES: TRACK CONCERNS (/services/track-concerns)
  // =========================================================================
  {
    pageKey: 'services-track',
    pageLabel: 'Service: Track Reported Concerns',
    publicHref: '/services/track-concerns',
    sectionKey: 'hero',
    sectionLabel: 'Track Concerns Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Student Services / Track Reported Concerns',
    headline: 'Transparent follow-through on every concern.',
    subheadline:
      'Follow live Campus Care progress across water, electrical, ICT, and dormitory units—or sign in to check private updates on reports you submitted.',
    body: 'Monitor active cases, verified closures, median response times, and Student Union escalation timelines.',
    ctaLabel: 'Open My Submitted Reports',
    ctaHref: '/student/my-reports',
    secondaryCtaLabel: 'Report a New Issue',
    secondaryCtaHref: '/services/report-issue',
    imageUrl: '/images/union/representation-assembly.jpg',
    imageAlt: 'AMU Student Union council delegates reviewing campus concerns',
  },
  {
    pageKey: 'services-track',
    pageLabel: 'Service: Track Reported Concerns',
    publicHref: '/services/track-concerns',
    sectionKey: 'board',
    sectionLabel: 'Transparency Ledger & Escalation CTA',
    aspectHint: 'No Photo Required',
    eyebrow: 'Public Transparency Ledger · /services/track-concerns',
    headline: 'Active & resolved concern feed',
    subheadline: 'Need direct Student Union escalation?',
    body: 'Unresolved cases exceeding SLA thresholds are automatically flagged to the Student Welfare Committee cabinet review every Thursday.',
    ctaLabel: 'Submit a Concern',
    ctaHref: '/student/report-issue',
    secondaryCtaLabel: 'View Welfare Representatives',
    secondaryCtaHref: '/about#leadership',
    imageUrl: '/images/union/representation-assembly.jpg',
    imageAlt: 'Student Welfare Committee review session',
  },

  // =========================================================================
  // SERVICES: SCHOLARSHIPS & INTERNSHIPS (/services/scholarships-internships)
  // =========================================================================
  {
    pageKey: 'services-scholarships',
    pageLabel: 'Service: Scholarships & Internships',
    publicHref: '/services/scholarships-internships',
    sectionKey: 'hero',
    sectionLabel: 'Scholarships Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Student Services / Scholarships & Internships',
    headline: 'Fund your studies. Launch your career.',
    subheadline:
      'Curated scholarships, paid summer internships, student research grants, and union endorsement clinics built for Arba Minch University students.',
    body: 'Search verified funding pathways, bookmark opportunities, or request a union endorsement review.',
    ctaLabel: 'Browse Opportunities',
    ctaHref: '#opportunities-directory',
    secondaryCtaLabel: 'Union Career Advisory',
    secondaryCtaHref: '#application-support',
    imageUrl: '/images/union/news-library.jpg',
    imageAlt: 'Students collaborating on scholarship and research preparation in the university library',
  },
  {
    pageKey: 'services-scholarships',
    pageLabel: 'Service: Scholarships & Internships',
    publicHref: '/services/scholarships-internships',
    sectionKey: 'directory',
    sectionLabel: 'Pathways Directory Header',
    aspectHint: 'No Photo Required',
    eyebrow: 'Pathways Directory · /services/scholarships-internships',
    headline: 'Funded pathways for AMU students.',
    subheadline:
      'Filter scholarships, internships, and research stipends by field or student eligibility.',
    body: 'Save interesting calls or request an official Student Union endorsement note.',
    ctaLabel: 'Request Endorsement',
    ctaHref: '#opportunities-directory',
    imageUrl: '/images/union/news-library.jpg',
    imageAlt: 'AMU students researching fellowship calls',
  },
  {
    pageKey: 'services-scholarships',
    pageLabel: 'Service: Scholarships & Internships',
    publicHref: '/services/scholarships-internships',
    sectionKey: 'advisory',
    sectionLabel: 'Career Advisory & 4 Clinics',
    aspectHint: 'No Photo Required',
    eyebrow: 'Union Career Advisory',
    headline: 'Application support at every step.',
    subheadline:
      'Visit the Student Union Academic & Career Desk at Main Campus Student Center (Room 104) for document endorsements, placement verification, and fellowship essay reviews.',
    body: 'Prepare your next milestone with union support.',
    ctaLabel: 'Academic & Innovation Hub',
    ctaHref: '/community/academic-innovation',
    secondaryCtaLabel: 'Upcoming Career Workshops',
    secondaryCtaHref: '/activities',
    imageUrl: '/images/union/about-impact.jpg',
    imageAlt: 'AMU Student Union academic advisory desk',
    meta: {
      items: [
        {
          id: 'adv-1',
          subtitle: 'Mon–Fri · 09:00–12:00',
          title: 'Union Endorsement & Verification Letters',
          description:
            'Official student standing, volunteer service, and leadership verification letters processed within 48 hours for external scholarship boards.',
        },
        {
          id: 'adv-2',
          subtitle: 'Tue & Thu · 14:00–16:30',
          title: 'CV, Portfolio & Statement Clinics',
          description:
            'Structured peer and alumni feedback on engineering CVs, fellowship essays, and research motivation letters.',
        },
        {
          id: 'adv-3',
          subtitle: 'Wednesdays · 10:00–16:00',
          title: 'Verified Internship Placement Desk',
          description:
            'Direct university coordination letters for required academic summer placements across regional institutions and partner firms.',
        },
        {
          id: 'adv-4',
          subtitle: 'First Friday monthly · 15:00',
          title: 'Grant & Travel Award Briefings',
          description:
            'Monthly walkthroughs demystifying national and international exchange deadlines, rubric criteria, and interview preparation.',
        },
      ],
    },
  },
] as const;

/**
 * Sections managed in dedicated Union Studio workspaces rather than inside the
 * generic Pages & Photos editor so each feature has a single canonical editor.
 * - `community-clubs:clubs-president` is edited in `/union-studio/clubs?tab=president`.
 */
export const DEDICATED_STUDIO_SECTION_KEYS = new Set<string>([
  'community-clubs:clubs-president',
]);

export const STUDIO_EDITABLE_PAGE_SECTIONS: readonly PageSectionDefault[] =
  UNION_PAGE_SECTIONS.filter(
    (sec) => !DEDICATED_STUDIO_SECTION_KEYS.has(`${sec.pageKey}:${sec.sectionKey}`),
  );
