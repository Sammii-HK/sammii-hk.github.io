import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllPosts } from '../../../lib/blog';
import { hubTags, tagSlug } from '../../../lib/related';
import { SiteShell } from '../../../src/components/site/SiteShell';

export const revalidate = 86400; // REVALIDATE in app/lib/blog.ts
export const dynamicParams = true;

type Props = { params: Promise<{ tag: string }> };

export async function generateStaticParams() {
  return hubTags(await getAllPosts()).map((t) => ({ tag: t.slug }));
}

async function load(tag: string) {
  const all = await getAllPosts();
  const hub = hubTags(all).find((t) => t.slug === tag);
  if (!hub) return null;
  return { hub, posts: all.filter((p) => p.tags.some((t) => tagSlug(t) === tag)) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  const data = await load(tag);
  if (!data) return {};
  const url = `https://sammii.dev/blog/tags/${tag}/`;
  const title = `${data.hub.label}: ${data.hub.count} posts · sammii.dev`;
  const description = `Sammii Kellow's writing on ${data.hub.label}: ${data.posts.slice(0, 3).map((p) => p.title).join('; ')}.`;
  return {
    title,
    description,
    alternates: { canonical: url, types: { 'application/rss+xml': [{ url: '/rss.xml', title: 'Sammii Kellow: blog' }] } },
    openGraph: { title, description, url, type: 'website' },
  };
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  const data = await load(tag);
  if (!data) notFound();
  const url = `https://sammii.dev/blog/tags/${tag}/`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: data.hub.label,
    url,
    hasPart: data.posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `https://sammii.dev/blog/${p.slug}/`, datePublished: p.date })),
  };
  return (
    <SiteShell current="blog" breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Writing', href: '/blog/' }, { label: data.hub.label }]}>
      <main id="main" className="max-w-2xl mx-auto px-6 py-12">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
        <h1 className="text-3xl font-bold">{data.hub.label}</h1>
        <p className="text-neutral-600 dark:text-neutral-400 mt-2">{data.hub.count} posts</p>
        <ul className="mt-8 space-y-6">
          {data.posts.map((p) => (
            <li key={p.slug}>
              <Link href={`/blog/${p.slug}/`} className="font-semibold hover:underline">{p.title}</Link>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">{p.description}</p>
            </li>
          ))}
        </ul>
      </main>
    </SiteShell>
  );
}
