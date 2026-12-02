import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { MDXRemote } from 'next-mdx-remote/rsc';
import rehypePrettyCode from 'rehype-pretty-code';
import { getAllSlugs, getPostBySlug } from '../../lib/blog';
import { InteractiveExploration } from '../../src/components/blog/InteractiveExploration';

export const revalidate = 600;
export const dynamicParams = true;
import { SiteShell } from '../../src/components/site/SiteShell';
import { ArticleJsonLd } from '../../src/components/ArticleJsonLd';

const mdxOptions = {
  mdxOptions: {
    rehypePlugins: [
      [rehypePrettyCode, { theme: 'github-dark' }],
    ] as never,
  },
};

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getAllSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  if (post.draft || new Date(post.date) > new Date()) {
    return { title: post.title, robots: { index: false, follow: false } };
  }

  const url = `https://sammii.dev/blog/${slug}/`;

  return {
    title: `${post.title} · sammii.dev`,
    description: post.description,
    // canonical here replaces the layout's alternates, so the feed link is restated (feed readers find it per post)
    alternates: { canonical: url, types: { 'application/rss+xml': [{ url: '/rss.xml', title: 'Sammii Kellow: blog' }] } },
    openGraph: {
      title: `${post.title} · sammii.dev`,
      description: post.description,
      type: 'article',
      publishedTime: post.date,
      authors: ['Sammii'],
      url,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${post.title} · sammii.dev`,
      description: post.description,
      images: [`/blog/${slug}/opengraph-image`],
    },
  };
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || post.draft) notFound();
  const isFuture = new Date(post.date) > new Date();
  if (isFuture) notFound();

  const url = `https://sammii.dev/blog/${slug}/`;

  return (
    <SiteShell current="blog" breadcrumbs={[{label:"Home",href:"/"},{label:"Writing",href:"/blog/"},{label:post.title}]}><main id="main" className="max-w-2xl mx-auto px-6 py-12">
      <ArticleJsonLd
        title={post.title}
        description={post.description}
        date={post.date}
        url={url}
        tags={post.tags}
      />

      <header className="mb-10">
        <time className="text-sm text-neutral-500">
          {new Date(post.date).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </time>
        <h1 className="text-3xl font-bold mt-2">{post.title}</h1>
        {post.description && (
          <p className="text-neutral-600 dark:text-neutral-400 mt-2">{post.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <span className="text-xs text-neutral-500">{post.readingTime}</span>
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="text-xs px-2 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
            >
              {tag}
            </span>
          ))}
        </div>
      </header>

      <article className="prose dark:prose-invert prose-neutral max-w-none">
        <MDXRemote source={post.content} options={mdxOptions} components={{ InteractiveExploration }} />
      </article>
    </main></SiteShell>
  );
}
