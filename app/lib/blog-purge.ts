import { revalidatePath, revalidateTag } from 'next/cache';

/** Every address whose page is built from the blog posts. `/blog` covers the posts, tags and share images under it. */
export const BLOG_PATHS = ['/blog', '/rss.xml', '/sitemap.xml', '/llms.txt', '/llms-full.txt', '/api/blog', '/api/projects'];

/** Drop them all, so each is built again on its next visit. */
export function purgeBlog(): void {
  revalidateTag('blog');
  // 'layout' reaches the pages prerendered at build too, which carry no 'blog' tag.
  for (const path of BLOG_PATHS) revalidatePath(path, 'layout');
}
