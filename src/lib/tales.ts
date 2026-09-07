import { getCollection, type CollectionEntry } from 'astro:content';
import { journal } from '../data/site';

export type Tale = CollectionEntry<'tales'>;

export function talePath(id: string) {
  return `${journal.path}/${id}`;
}

export function tagPath(tag: string) {
  return `${journal.path}/tag/${slugifyTag(tag)}`;
}

export function slugifyTag(tag: string) {
  return tag
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function publishedTales() {
  const posts = await getCollection('tales', ({ data }) => (import.meta.env.PROD ? data.draft !== true : true));
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export function readingMinutes(body: string) {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function formatTaleDate(value: Date) {
  return value.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function relatedTales(current: Tale, all: Tale[], limit = 2) {
  const currentTags = new Set(current.data.tags.map((tag) => slugifyTag(tag)));
  return all
    .filter((post) => post.id !== current.id)
    .sort((a, b) => {
      const aScore = a.data.tags.filter((tag) => currentTags.has(slugifyTag(tag))).length;
      const bScore = b.data.tags.filter((tag) => currentTags.has(slugifyTag(tag))).length;
      if (bScore !== aScore) return bScore - aScore;
      return b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
    })
    .slice(0, limit);
}

export function allTags(posts: Tale[]) {
  const counts = new Map<string, { tag: string; count: number }>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      const slug = slugifyTag(tag);
      const existing = counts.get(slug);
      counts.set(slug, { tag, count: (existing?.count ?? 0) + 1 });
    }
  }
  return [...counts.entries()]
    .map(([slug, value]) => ({ slug, ...value }))
    .sort((a, b) => a.tag.localeCompare(b.tag));
}
