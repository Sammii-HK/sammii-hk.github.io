import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import readingTime from 'reading-time';
import { unstable_cache } from 'next/cache';

/**
 * Blog posts come from two places:
 *  - at build time, and as a fallback, the markdown in content/blog (bundled);
 *  - at request time on Vercel, the same folder on GitHub's master branch.
 * So a new post is a commit to content/blog: no deploy. The Vercel ignore
 * step (scripts/vercel-ignore-build.sh) skips builds for content-only commits.
 *
 * Freshness: pages are kept for a day, and /api/blog-refresh (a cron, every ten
 * minutes) drops them when there is a new commit or a scheduled post falls due.
 * Everything read from GitHub is read at one commit, so it never goes stale and
 * is fetched once per commit, not once per page view.
 */
const CONTENT_DIR = path.join(process.cwd(), 'content/blog');
const REPO = 'Sammii-HK/sammii-hk.github.io';
const BRANCH = 'master';
/** How long a page is kept when nothing changes. Pages repeat the number: Next reads it statically. */
export const REVALIDATE = 86400;
/** How soon a page that had to use the bundled posts tries GitHub again. */
const RETRY = 600;
const GH_HEADERS: Record<string, string> = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  draft: boolean;
  readingTime: string;
  content: string;
}

export interface BlogPostMeta extends Omit<BlogPost, 'content'> {}

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Some posts open with their title as a markdown H1. Everything that reads a
 * post already shows the title on its own (the page renders it as the one
 * H1; the feed, the API and llms-full.txt carry it as a field or heading), so
 * a leading `# Title` that matches the frontmatter title is dropped, with a
 * thematic break (`---`) straight after it. Any other opening is left exactly
 * as written.
 */
export function stripTitleHeading(content: string, title: string): string {
  const h1 = content.match(/^(?:[ \t]*\r?\n)*#[ \t]+([^\r\n]+?)[ \t#]*(?:\r?\n|$)/);
  if (!h1 || !words(title) || words(h1[1]) !== words(title)) return content;
  return content
    .slice(h1[0].length)
    .replace(/^(?:[ \t]*\r?\n)*[ \t]*(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})(?:\r?\n|$)/, '')
    .replace(/^(?:[ \t]*\r?\n)+/, '');
}

function parse(slug: string, raw: string): BlogPost {
  const { data, content: body } = matter(raw);
  const content = stripTitleHeading(body, String(data.title ?? ''));
  const stats = readingTime(content);
  return {
    slug,
    title: data.title ?? slug,
    description: data.description ?? '',
    date: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
    tags: data.tags ?? [],
    draft: data.draft ?? false,
    readingTime: stats.text,
    content,
  };
}

// ── local (bundled) ──────────────────────────────────────────────────────────
function localSlugs(): string[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''));
}
function localRaw(slug: string): string | null {
  const p = path.join(CONTENT_DIR, `${slug}.md`);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf-8') : null;
}

// ── GitHub (live) ────────────────────────────────────────────────────────────
const live = () => !!process.env.VERCEL && process.env.NEXT_PHASE !== 'phase-production-build';

/** The commit master points at. Read from git's own endpoint, which has no hourly API limit. */
export async function readHead(init: RequestInit): Promise<string | null> {
  try {
    const res = await fetch(`https://github.com/${REPO}.git/info/refs?service=git-upload-pack`, init);
    if (!res.ok) return null;
    return (await res.text()).match(new RegExp(`([0-9a-f]{40}) refs/heads/${BRANCH}\\n`))?.[1] ?? null;
  } catch {
    return null;
  }
}
const currentHead = () => readHead({ next: { revalidate: REVALIDATE, tags: ['blog'] } });

/** Content at a commit cannot change, so it is cached for good. */
const FOREVER = { headers: GH_HEADERS, next: { revalidate: false as const } };

interface Tree {
  slugs: string[];
  banners: string[];
}

/** The post and banner names at a commit: one API call, instead of a listing and a HEAD request per banner. */
async function githubTree(sha: string): Promise<Tree> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/git/trees/${sha}:content/blog?recursive=1`, {
    ...FOREVER,
    headers: { Accept: 'application/vnd.github+json', ...GH_HEADERS },
  });
  if (!res.ok) throw new Error(`GitHub tree: ${res.status}`);
  const { tree } = (await res.json()) as { tree: { path: string }[] };
  const names = (pattern: RegExp) => tree.flatMap(({ path: p }) => p.match(pattern)?.[1] ?? []);
  return { slugs: names(/^([a-z0-9-]+)\.md$/), banners: names(/^banners\/([a-z0-9-]+)\.png$/) };
}

/** A post's markdown at a commit; null when it is not there. Throws when GitHub cannot say. */
async function githubRaw(sha: string, slug: string): Promise<string | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const res = await fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/content/blog/${slug}.md`, FOREVER);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub post ${slug}: ${res.status}`);
  return res.text();
}

/**
 * Read from GitHub at the current commit, or say null so the caller uses the
 * bundled posts. A page built that way is kept for RETRY seconds, not a day:
 * reading a short-lived cache entry is what shortens the page's own life.
 */
async function fromGithub<T>(read: (sha: string) => Promise<T>): Promise<T | null> {
  if (!live()) return null;
  try {
    const sha = await currentHead();
    if (!sha) throw new Error('GitHub head: not found');
    return await read(sha);
  } catch (error) {
    console.error('blog: using the bundled posts', error);
    await unstable_cache(async () => true, ['blog-github-retry'], { revalidate: RETRY })();
    return null;
  }
}

// ── banners ──────────────────────────────────────────────────────────────────
// A post's banner is a picture of the real work (its chart, page or code), at
// content/blog/banners/<slug>.png on GitHub: a content-only commit, no build.
// When it exists it is the post's share image and its image in the feed, so
// readers like Hacker Noon show the work instead of picking something at random.
export function bannerUrl(slug: string): string {
  return `https://raw.githubusercontent.com/${REPO}/${BRANCH}/content/blog/banners/${slug}.png`;
}

/** Slugs that have a banner. */
export async function getBannerSlugs(): Promise<Set<string>> {
  const tree = await fromGithub(githubTree);
  if (tree) return new Set(tree.banners);
  const dir = path.join(CONTENT_DIR, 'banners');
  return new Set(fs.existsSync(dir) ? fs.readdirSync(dir).flatMap((f) => f.match(/^(.+)\.png$/)?.[1] ?? []) : []);
}

export async function getBanner(slug: string): Promise<ArrayBuffer | null> {
  return fromGithub(async (sha) => {
    if (!(await githubTree(sha)).banners.includes(slug)) return null;
    const res = await fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/content/blog/banners/${slug}.png`, FOREVER);
    if (!res.ok) throw new Error(`GitHub banner ${slug}: ${res.status}`);
    return res.arrayBuffer();
  });
}

// ── public API ───────────────────────────────────────────────────────────────
export async function getAllSlugs(): Promise<string[]> {
  const tree = await fromGithub(githubTree);
  // union so a post that exists in either place is served
  return Array.from(new Set([...(tree?.slugs ?? []), ...localSlugs()])).sort();
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const raw = (await fromGithub((sha) => githubRaw(sha, slug))) ?? localRaw(slug);
  return raw ? parse(slug, raw) : null;
}

const meta = ({ content: _content, ...rest }: BlogPost): BlogPostMeta => rest;

/** Every post, scheduled ones and drafts included. */
async function readEveryPost(): Promise<BlogPost[]> {
  const posts = await Promise.all((await getAllSlugs()).map((s) => getPostBySlug(s)));
  return posts.filter((p): p is BlogPost => !!p);
}

/** The bundled posts differ per deployment, so cache entries that depend on them carry its name. */
export const deployment = () => process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_URL ?? '';

/** The same without bodies, kept as one cache entry per commit: a page's related posts cost one read, not one per post. */
const postMetaAt = (sha: string): Promise<BlogPostMeta[]> =>
  unstable_cache(
    async () => {
      const { slugs } = await githubTree(sha);
      const all = Array.from(new Set([...slugs, ...localSlugs()]));
      const raws = await Promise.all(all.map(async (slug) => [slug, (await githubRaw(sha, slug)) ?? localRaw(slug)] as const));
      return raws.flatMap(([slug, raw]) => (raw ? [meta(parse(slug, raw))] : []));
    },
    ['blog-meta', deployment(), sha],
    { revalidate: false },
  )();

const everyPostMeta = async (): Promise<BlogPostMeta[]> =>
  (await fromGithub(postMetaAt)) ?? (await readEveryPost()).map(meta);

const published = <T extends BlogPostMeta>(posts: T[], includeDrafts: boolean): T[] =>
  posts
    .filter((p) => includeDrafts || !p.draft)
    .filter((p) => new Date(p.date) <= new Date())
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

/** Every published post WITH its body, newest first: the feed, the API and llms-full.txt read this. */
export async function getAllPostsFull(includeDrafts = false): Promise<BlogPost[]> {
  return published(await readEveryPost(), includeDrafts);
}

export async function getAllPosts(includeDrafts = false): Promise<BlogPostMeta[]> {
  return published(await everyPostMeta(), includeDrafts);
}

/** Changes when what the blog shows should change: a new commit, or a scheduled post reaching its time. */
export async function contentState(): Promise<string | null> {
  const sha = await readHead({ cache: 'no-store' });
  if (!sha) return null;
  const showing = published(await postMetaAt(sha), false);
  return `${sha}:${showing.length}`;
}
