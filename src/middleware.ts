import { defineMiddleware } from 'astro:middleware';
import { readAdminSession, readCustomerSession } from './lib/auth';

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

  return next();
});
