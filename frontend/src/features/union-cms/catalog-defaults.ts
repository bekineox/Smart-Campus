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
}

export const UNION_PAGE_SECTIONS: readonly PageSectionDefault[] = [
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
    imageUrl: '/images/union/hero-campus.jpg',
    imageAlt: 'Arba Minch University students walking across campus courtyard',
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'about',
    sectionLabel: 'About Section',
    aspectHint: '4:3 Editorial Photo',
    eyebrow: 'About the Union',
    headline: 'A union built around students.',
    subheadline: 'Elected student leadership advancing welfare, dialogue, and campus opportunity.',
    body: 'From first-year orientation to university senate committees, the AMU Student Union ensures student priorities shape every decision.',
    ctaLabel: 'Explore Our Story',
    ctaHref: '/about',
    imageUrl: '/images/union/about-courtyard.jpg',
    imageAlt: 'Students collaborating outdoors on the Arba Minch University campus',
  },
  {
    pageKey: 'home',
    pageLabel: 'Home Page',
    publicHref: '/',
    sectionKey: 'cta',
    sectionLabel: 'Closing Invitation',
    aspectHint: 'No Photo Required',
    eyebrow: 'Join the Movement',
    headline: 'The university is ours to shape.',
    subheadline: 'Connect, participate and make your voice count.',
    body: 'Join an existing society, nominate yourself as a hall representative, or propose a new student initiative.',
    ctaLabel: 'Join the Union',
    ctaHref: '/register',
    secondaryCtaLabel: 'Sign in to Portal',
    secondaryCtaHref: '/login',
    imageUrl: '/images/union/about-impact.jpg',
    imageAlt: 'Students smiling together after a Student Union assembly',
  },
  {
    pageKey: 'about',
    pageLabel: 'About Us',
    publicHref: '/about',
    sectionKey: 'hero',
    sectionLabel: 'About Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / About',
    headline: 'Leadership grounded in student trust.',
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
    sectionLabel: 'Our Story Feature',
    aspectHint: '4:3 Editorial Photo',
    eyebrow: 'Our Heritage',
    headline: 'Decades of student advocacy and fellowship.',
    subheadline: 'Built by generations of Arba Minch University delegates.',
    body: 'Our Student Union connects academic life, residence welfare, civic leadership, and rich cultural heritage into one cohesive representative body.',
    ctaLabel: 'Read Charter',
    ctaHref: '#mandate',
    imageUrl: '/images/union/about-story.jpg',
    imageAlt: 'Arba Minch University academic grounds and student walkways',
  },
  {
    pageKey: 'community-academic',
    pageLabel: 'Community: Academic & Innovation',
    publicHref: '/community/academic-innovation',
    sectionKey: 'hero',
    sectionLabel: 'Academic Hub Hero',
    aspectHint: '16:9 Hero Banner',
    eyebrow: 'Home / Community / Academic & Innovation',
    headline: 'Where ideas turn into research and enterprise.',
    subheadline:
      'Interdisciplinary guilds, engineering makerspaces, peer study circles, and hackathon teams across AMU.',
    body: 'Explore student-run labs in software, water engineering, entrepreneurship, and applied sciences.',
    ctaLabel: 'Explore Disciplines',
    ctaHref: '#academic-directory',
    imageUrl: '/images/union/acad-hero.jpg',
    imageAlt: 'Students collaborating inside the engineering innovation hub',
  },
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
      'Chartered academic societies, civic forums, volunteer networks, and creative collectives open to every student.',
    body: 'Browse active organizations by campus interest, join upcoming meetings, or propose a new student club.',
    ctaLabel: 'Browse Clubs',
    ctaHref: '#clubs-directory',
    imageUrl: '/images/union/clubs-hero.jpg',
    imageAlt: 'Student society members hosting a welcome fair on campus',
  },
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
    imageUrl: '/images/union/culture-hero.jpg',
    imageAlt: 'Students celebrating culture and music on stage at AMU',
  },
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
    imageUrl: '/images/union/activities-hero.jpg',
    imageAlt: 'Arba Minch University students gathered at an open-air campus festival',
  },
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
    imageUrl: '/images/union/news-library.jpg',
    imageAlt: 'Students collaborating at the Arba Minch University library plaza',
  },
] as const;
