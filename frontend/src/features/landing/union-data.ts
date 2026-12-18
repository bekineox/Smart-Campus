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

import {
  EASE_FLUENT,
  MOTION_DISTANCE,
  MOTION_DURATION,
} from '@/lib/motion';

export { EASE_FLUENT, MOTION_DISTANCE, MOTION_DURATION };

/** Fluent 2 easing used by marketing reveals (matches `--ease-fluent`). */
export const EASE_OUT = EASE_FLUENT;

export const VIEWPORT_ONCE = { once: true, amount: 0.14 } as const;

export const fadeUp = {
  hidden: { opacity: 0, transform: `translateY(${MOTION_DISTANCE.md}px)` },
  visible: {
    opacity: 1,
    transform: 'translateY(0px)',
    transition: { duration: MOTION_DURATION.reveal, ease: EASE_OUT },
  },
};

export const editorialMedia = {
  hidden: {
    opacity: 0,
    transform: `translateY(${MOTION_DISTANCE.md}px) scale(0.975)`,
  },
  visible: {
    opacity: 1,
    transform: 'translateY(0px) scale(1)',
    transition: { duration: MOTION_DURATION.reveal, ease: EASE_OUT },
  },
};

export const cardReveal = {
  hidden: {
    opacity: 0,
    transform: `translateY(${MOTION_DISTANCE.md}px) scale(0.97)`,
  },
  visible: {
    opacity: 1,
    transform: 'translateY(0px) scale(1)',
    transition: { duration: MOTION_DURATION.reveal, ease: EASE_OUT },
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
