import type { Metadata } from 'next';
import { NewsArticlePage } from '@/features/landing/NewsArticlePage';
import { getNewsArticleBySlug, NEWS_ARTICLES } from '@/features/landing/news-data';

export function generateStaticParams() {
  return NEWS_ARTICLES.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getNewsArticleBySlug(slug);
  return {
    title: `${article.title} — AMU Student Union`,
    description: article.summary,
  };
}

export default async function NewsArticleRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <NewsArticlePage slug={slug} />;
}
