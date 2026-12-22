import { redirect } from 'next/navigation';

const PAGE_ROUTE_MAP: Record<string, string> = {
  home: '/union-studio/pages/home',
  site: '/union-studio/pages/home',
  about: '/union-studio/leadership?tab=page',
  activities: '/union-studio/activities?tab=page',
  'activities-past': '/union-studio/activities?tab=page',
  news: '/union-studio/news?tab=page',
  'community-clubs': '/union-studio/clubs?tab=page',
  'community-academic': '/union-studio/pages/community/academic',
  'community-culture': '/union-studio/pages/community/culture',
  'services-report': '/union-studio/pages/services/report-issue',
  'services-track': '/union-studio/pages/services/track-concerns',
  'services-scholarships': '/union-studio/opportunities?tab=page',
};

export default async function UnionStudioPagesPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const requestedPage = typeof params.page === 'string' ? params.page : '';
  redirect(PAGE_ROUTE_MAP[requestedPage] ?? '/union-studio/pages/home');
}
