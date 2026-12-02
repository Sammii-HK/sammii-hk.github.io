import type { BlogPostMeta } from './blog';

/** URL-safe tag: "the browser and the machine" -> "the-browser-and-the-machine". */
export const tagSlug = (tag: string) =>
  tag.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Tags that group nothing on their own ("series" marks that a post is in one; the series name is its own tag). */
const NOISE = new Set(['series']);
const keep = (t: string) => !!tagSlug(t) && !NOISE.has(tagSlug(t));

/**
 * Posts that share the most tags with this one (a series name is a tag too), newest first on a tie.
 * Every post links to its neighbours, so readers and crawlers move through the writing instead of
 * landing on one page and leaving.
 */
export function relatedPosts(post: { slug: string; tags: string[] }, all: BlogPostMeta[], n = 3): BlogPostMeta[] {
  const mine = new Set(post.tags.filter(keep).map(tagSlug));
  return all
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({ p, score: p.tags.filter((t) => keep(t) && mine.has(tagSlug(t))).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || new Date(b.p.date).getTime() - new Date(a.p.date).getTime())
    .slice(0, n)
    .map((x) => x.p);
}

/** Tags with at least `min` published posts: the ones worth a hub page. */
export function hubTags(all: BlogPostMeta[], min = 2): { slug: string; label: string; count: number }[] {
  const seen = new Map<string, { label: string; count: number }>();
  for (const p of all) {
    for (const t of p.tags) {
      if (!keep(t)) continue;
      const s = tagSlug(t);
      const cur = seen.get(s);
      seen.set(s, { label: cur?.label ?? t, count: (cur?.count ?? 0) + 1 });
    }
  }
  return [...seen.entries()]
    .filter(([, v]) => v.count >= min)
    .map(([slug, v]) => ({ slug, ...v }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
