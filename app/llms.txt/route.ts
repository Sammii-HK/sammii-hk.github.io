// Preserve the public read-only route caching used before Next 15.
export const dynamic = 'force-static';

import { llmsIndex } from '../lib/llms';

export const revalidate = 86400; // REVALIDATE in app/lib/blog.ts

export async function GET() {
  return new Response(await llmsIndex(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
