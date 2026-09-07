import type { APIRoute } from 'astro';
import { absoluteUrl } from '../data/site';
import { indexablePages } from '../lib/seo';
import { publishedTales, tagPath, talePath } from '../lib/tales';

export const prerender = true;

function xmlEscape(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function urlEntry(path: string, lastmod: string, changefreq: string, priority: string) {
  return `  <url>
    <loc>${xmlEscape(absoluteUrl(path))}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

export const GET: APIRoute = async () => {
  const posts = await publishedTales();
  const tags = [...new Set(posts.flatMap((post) => post.data.tags))];
  const staticUrls = indexablePages.map((page) => urlEntry(page.path, '2026-09-07', page.changefreq, page.priority));
  const postUrls = posts.map((post) =>
    urlEntry(talePath(post.id), (post.data.updatedDate ?? post.data.pubDate).toISOString().slice(0, 10), 'monthly', '0.7'),
  );
  const tagUrls = tags.map((tag) => urlEntry(tagPath(tag), '2026-09-07', 'weekly', '0.5'));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticUrls, ...postUrls, ...tagUrls].join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
