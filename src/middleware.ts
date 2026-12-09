import { defineMiddleware } from 'astro:middleware';
import { readAdminSession, readCustomerSession } from './lib/auth';

const securityHeaders: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export const onRequest = defineMiddleware(async ({ url, cookies, redirect }, next) => {
  const path = url.pathname.replace(/\/$/, '') || '/';

  if (path.startsWith('/admin') && path !== '/admin/login') {
    if (!readAdminSession(cookies)) {
      const nextPath = `${path}${url.search}`;
      return redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);
    }
  }

  if (path.startsWith('/account')) {
    if (!readCustomerSession(cookies)) {
      return redirect(`/login?next=${encodeURIComponent(`${path}${url.search}`)}`);
    }
  }

  const response = await next();
  for (const [name, value] of Object.entries(securityHeaders)) {
    if (!response.headers.has(name)) response.headers.set(name, value);
  }
  return response;
});
