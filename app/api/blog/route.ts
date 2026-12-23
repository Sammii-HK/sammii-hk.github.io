// Preserve the public read-only route caching used before Next 15.
export const dynamic = 'force-static';

import { NextResponse } from 'next/server';
import { getAllPosts } from '../../lib/blog';

export const revalidate = 86400; // REVALIDATE in app/lib/blog.ts

/** GET /api/blog/: every published post, newest first, without bodies. Fetch one by slug for the full text. */
export async function GET() {
  const posts = (await getAllPosts()).map((p) => ({
    slug: p.slug, title: p.title, description: p.description, date: p.date, tags: p.tags,
    readingTime: p.readingTime, url: `https://sammii.dev/blog/${p.slug}/`, api: `https://sammii.dev/api/blog/${p.slug}/`,
  }));
  return NextResponse.json({ count: posts.length, posts });
}
