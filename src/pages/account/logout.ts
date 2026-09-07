export const prerender = false;

import type { APIRoute } from 'astro';
import { clearCustomerSession } from '../../lib/auth';

export const POST: APIRoute = ({ cookies, redirect }) => {
  clearCustomerSession(cookies);
  return redirect('/');
};
