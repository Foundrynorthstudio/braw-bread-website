import type { APIRoute } from 'astro';

export const prerender = true;

const body = (sitemapUrl: string) => `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/
Disallow: /account
Disallow: /account/
Disallow: /login

User-agent: GPTBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${sitemapUrl}
`;

export const GET: APIRoute = ({ site }) => {
  const sitemapUrl = new URL('sitemap.xml', site ?? 'https://brawbread.co.uk').href;
  return new Response(body(sitemapUrl), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
