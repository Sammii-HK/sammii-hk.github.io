import fs from 'fs';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cache = vi.hoisted(() => ({ entries: new Map<string, unknown>(), purged: [] as string[] }));
vi.mock('next/cache', () => ({
  unstable_cache: (make: () => Promise<unknown>, key: string[]) => async () => {
    const k = key.join('|');
    if (!cache.entries.has(k)) cache.entries.set(k, await make());
    return cache.entries.get(k);
  },
  revalidateTag: (tag: string) => cache.purged.push(`tag:${tag}`),
  revalidatePath: (p: string, type?: string) => cache.purged.push(`${p}:${type}`),
}));

import { GET as refresh } from '../../api/blog-refresh/route';
import { getAllPosts, REVALIDATE } from '../blog';
import { BLOG_PATHS } from '../blog-purge';

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const github = { head: A, treeStatus: 200, calls: [] as string[] };
const post = (date: string) => `---\ntitle: Fixture\ndate: '${date}'\n---\nWords.`;
const files: Record<string, string> = {
  'zz-fixture-live': post('2026-12-01T09:00:00+00:00'),
  'zz-fixture-scheduled': post('2030-01-07T09:00:00+00:00'),
};

beforeEach(() => {
  cache.entries.clear();
  cache.purged.length = 0;
  Object.assign(github, { head: A, treeStatus: 200, calls: [] });
  vi.stubEnv('VERCEL', '1');
  vi.useFakeTimers({ now: new Date('2030-01-07T08:59:00Z') });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', async (url: string) => {
    github.calls.push(url);
    if (url.includes('/info/refs')) return new Response(`003f${github.head} refs/heads/master\n`);
    if (url.includes('/git/trees/')) return Response.json({ tree: Object.keys(files).map((s) => ({ path: `${s}.md` })) }, { status: github.treeStatus });
    const body = files[url.match(/([^/]+)\.md$/)?.[1] ?? ''];
    return new Response(body ?? 'none', { status: body ? 200 : 404 });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const changed = async () => (await (await refresh()).json()).changed;
const slugs = async () => (await getAllPosts()).map((p) => p.slug);

describe('blog caching', () => {
  it('reads each post from GitHub once per commit, not once per page', async () => {
    await getAllPosts();
    github.calls.length = 0;
    await getAllPosts();
    expect(github.calls.filter((u) => !u.includes('/info/refs'))).toEqual([]);
  });

  it('reads posts at the commit, never at the branch, whose copies GitHub keeps for minutes', async () => {
    await getAllPosts();
    expect(github.calls.filter((u) => u.includes('raw.githubusercontent.com') && !u.includes(A))).toEqual([]);
  });

  it('drops the pages on a new commit, and only then', async () => {
    expect(await changed()).toBe(true);
    cache.purged.length = 0;
    expect(await changed()).toBe(false);
    expect(cache.purged).toEqual([]);
    github.head = B;
    expect(await changed()).toBe(true);
    expect(cache.purged).toContain('/rss.xml:layout');
    expect(cache.purged).toContain('/blog:layout');
  });

  it('drops the pages when a scheduled post falls due, with no commit', async () => {
    await refresh();
    expect(await slugs()).not.toContain('zz-fixture-scheduled');
    vi.setSystemTime(new Date('2030-01-07T09:00:30Z'));
    expect(await changed()).toBe(true);
    expect(await slugs()).toContain('zz-fixture-scheduled');
    expect(await changed()).toBe(false);
  });

  it('falls back to the bundled posts for ten minutes, not a day, when GitHub refuses', async () => {
    github.treeStatus = 403;
    expect((await slugs()).length).toBeGreaterThan(100);
    expect(cache.entries.has('blog-github-retry')).toBe(true);
    expect((await refresh()).status).toBe(503);
  });

  it('keeps every blog page for a day and drops every one of them', () => {
    const app = path.join(process.cwd(), 'app');
    const files = (fs.readdirSync(app, { recursive: true }) as string[]).filter((f) => /(page|route|sitemap)\.tsx?$/.test(f));
    const cached = files.filter((f) => {
      const src = fs.readFileSync(path.join(app, f), 'utf-8');
      return /getAllPosts|lib\/llms'/.test(src);
    });
    expect(cached.length).toBeGreaterThanOrEqual(9);
    for (const f of cached) {
      const src = fs.readFileSync(path.join(app, f), 'utf-8');
      expect(src, f).toMatch(new RegExp(`export const revalidate = ${REVALIDATE};`));
      // a hand-written header would override the page's own lifetime
      expect(src, f).not.toContain('s-maxage');
      const url = `/${f.replace(/^sitemap\.ts$/, 'sitemap.xml').replace(/\/(page|route)\.tsx?$/, '')}`;
      expect(BLOG_PATHS.some((p) => url === p || url.startsWith(`${p}/`)), `${url} is never dropped`).toBe(true);
    }
  });

  it('schedules the check at an address that does not redirect', () => {
    const { crons } = JSON.parse(fs.readFileSync('vercel.json', 'utf-8'));
    expect(crons).toEqual([{ path: '/api/blog-refresh/', schedule: '*/10 * * * *' }]);
  });
});
