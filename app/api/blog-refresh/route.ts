import { unstable_cache } from 'next/cache';
import { NextResponse } from 'next/server';
import { contentState, deployment } from '../../lib/blog';
import { purgeBlog } from '../../lib/blog-purge';

export const dynamic = 'force-dynamic';

/**
 * GET /api/blog-refresh/: called by the cron in vercel.json every ten minutes.
 * Drops the cached blog pages when there is a new commit or a scheduled post
 * has fallen due, and does nothing otherwise, so it is safe for anyone to call.
 */
export async function GET() {
  const state = await contentState().catch((error) => {
    console.error('blog-refresh', error);
    return null;
  });
  if (!state) return NextResponse.json({ ok: false }, { status: 503 });

  // A cache entry named after the state: it has to be made only the first time the state is seen.
  let changed = false;
  await unstable_cache(
    async () => (changed = true),
    ['blog-state', deployment(), state],
    { revalidate: false },
  )();
  if (changed) purgeBlog();
  return NextResponse.json({ ok: true, changed });
}
