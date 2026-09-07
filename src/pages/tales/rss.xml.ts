import type { APIRoute } from 'astro';
import { absoluteUrl, business, journal } from '../../data/site';
import { publishedTales, talePath } from '../../lib/tales';

export const prerender = true;

function xmlEscape(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const GET: APIRoute = async () => {
  const posts = await publishedTales();
  const items = posts
    .map((post) => {
      const url = absoluteUrl(talePath(post.id));
      return `  <item>
    <title>${xmlEscape(post.data.title)}</title>
    <link>${xmlEscape(url)}</link>
    <guid>${xmlEscape(url)}</guid>
    <pubDate>${post.data.pubDate.toUTCString()}</pubDate>
    <description>${xmlEscape(post.data.description)}</description>
    <author>${xmlEscape(`${business.email} (${post.data.author})`)}</author>
  </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(`${journal.name} | ${business.name}`)}</title>
    <link>${xmlEscape(absoluteUrl(journal.path))}</link>
    <description>${xmlEscape(journal.description)}</description>
    <language>en-GB</language>
    <atom:link href="${xmlEscape(absoluteUrl(journal.rssPath))}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
