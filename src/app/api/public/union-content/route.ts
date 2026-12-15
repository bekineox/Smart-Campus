import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pageKey = searchParams.get('pageKey')?.trim();

  try {
    // Run in two small batches (<= 3 queries) so Neon connection pool stays healthy
    const [blocks, news, leaders] = await Promise.all([
      prisma.unionPageBlock.findMany({
        where: pageKey ? { pageKey } : undefined,
        orderBy: [{ pageKey: 'asc' }, { sectionKey: 'asc' }],
      }),
      prisma.unionNewsPost.findMany({
        where: { published: true },
        orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
        take: 30,
      }),
      prisma.unionLeader.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        take: 24,
      }),
    ]);

    const [activities, clubs, opportunities] = await Promise.all([
      prisma.unionActivity.findMany({
        where: { published: true },
        orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
        take: 30,
      }),
      prisma.unionClub.findMany({
        where: { published: true },
        orderBy: [{ featured: 'desc' }, { name: 'asc' }],
        take: 40,
      }),
      prisma.unionOpportunity.findMany({
        where: { published: true },
        orderBy: [{ createdAt: 'desc' }],
        take: 30,
      }),
    ]);

    return NextResponse.json({
      hasLiveData: true,
      blocks,
      news,
      activities,
      clubs,
      leaders,
      opportunities,
    });
  } catch (error) {
    console.warn('Public union-content fallback:', error);
    return NextResponse.json({
      hasLiveData: false,
      blocks: [],
      news: [],
      activities: [],
      clubs: [],
      leaders: [],
      opportunities: [],
    });
  }
}
