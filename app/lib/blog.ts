import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import readingTime from 'reading-time';

/**
 * Blog posts come from two places:
 *  - at build time, and as a fallback, the markdown in content/blog (bundled);
 *  - at request time on Vercel, the same folder on GitHub's master branch,
 *    cached for REVALIDATE seconds.
 * So a new post is a commit to content/blog: no deploy. The Vercel ignore
 * step (scripts/vercel-ignore-build.sh) skips builds for content-only
 * commits, and /api/revalidate refreshes the pages on demand.
 */
const CONTENT_DIR = path.join(process.cwd(), 'content/blog');
const REPO = 'Sammii-HK/sammii-hk.github.io';
const BRANCH = 'master';
export const REVALIDATE = 600;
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

async function githubSlugs(): Promise<string[] | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/contents/content/blog?ref=${BRANCH}`, {
      headers: { Accept: 'application/vnd.github+json', ...GH_HEADERS },
      next: { revalidate: REVALIDATE, tags: ['blog'] },
    });
    if (!res.ok) return null;
    const list = (await res.json()) as { name: string; type: string }[];
    return list.filter((f) => f.type === 'file' && f.name.endsWith('.md')).map((f) => f.name.replace(/\.md$/, ''));
  } catch {
    return null;
  }
}
async function githubRaw(slug: string): Promise<string | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const res = await fetch(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/content/blog/${slug}.md`, {
      headers: GH_HEADERS,
      next: { revalidate: REVALIDATE, tags: ['blog', `blog:${slug}`] },
    });
    return res.ok ? await res.text() : null;
  } catch {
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

export async function getBanner(slug: string): Promise<ArrayBuffer | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const res = await fetch(bannerUrl(slug), { headers: GH_HEADERS, next: { revalidate: REVALIDATE, tags: ['blog', `blog:${slug}`] } });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function hasBanner(slug: string): Promise<boolean> {
  if (!/^[a-z0-9-]+$/.test(slug)) return false;
  try {
    const res = await fetch(bannerUrl(slug), { method: 'HEAD', next: { revalidate: REVALIDATE, tags: ['blog', `blog:${slug}`] } });
    return res.ok;
  } catch {
    return false;
  }
}

// ── public API ───────────────────────────────────────────────────────────────
export async function getAllSlugs(): Promise<string[]> {
  const gh = live() ? await githubSlugs() : null;
  // union so a post that exists in either place is served
  return Array.from(new Set([...(gh ?? []), ...localSlugs()])).sort();
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const raw = (live() ? await githubRaw(slug) : null) ?? localRaw(slug);
  return raw ? parse(slug, raw) : null;
}

/** Every published post WITH its body, newest first: the feed, the API and llms-full.txt read this. */
export async function getAllPostsFull(includeDrafts = false): Promise<BlogPost[]> {
  const slugs = await getAllSlugs();
  const posts = await Promise.all(slugs.map((s) => getPostBySlug(s)));
  return posts
    .filter((p): p is BlogPost => !!p)
    .filter((p) => includeDrafts || !p.draft)
    .filter((p) => new Date(p.date) <= new Date())
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export async function getAllPosts(includeDrafts = false): Promise<BlogPostMeta[]> {
  return (await getAllPostsFull(includeDrafts)).map(({ content: _content, ...meta }) => meta);
}
