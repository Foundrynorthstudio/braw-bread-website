import { createHmac } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { adminCredentials, sessionSecret } from './env';
import { safeEqual } from './passwords';

const ADMIN_COOKIE = 'braw_admin';
const CUSTOMER_COOKIE = 'braw_customer';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14;

function sign(value: string) {
  const secret = sessionSecret();
  if (!secret) throw new Error('SESSION_SECRET is not set.');
  return createHmac('sha256', secret).update(value).digest('hex');
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: import.meta.env.PROD,
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  };
}

function readSigned(raw: string | undefined, prefix: string) {
  if (!raw) return null;
  const lastDot = raw.lastIndexOf('.');
  if (lastDot <= 0) return null;
  const payload = raw.slice(0, lastDot);
  const signature = raw.slice(lastDot + 1);
  if (!safeEqual(sign(payload), signature)) return null;
  const [kind, id, expires] = payload.split('.');
  if (kind !== prefix) return null;
  if (!Number.isFinite(Number(expires)) || Number(expires) <= Date.now()) return null;
  return id || null;
}

export function verifyAdminCredentials(username: string, password: string) {
  const expected = adminCredentials();
  if (!expected.username || !expected.password) return false;
  return (
    safeEqual(username.trim().toLowerCase(), expected.username.toLowerCase()) &&
    safeEqual(password, expected.password)
  );
}

export function createAdminSession(cookies: AstroCookies) {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = `admin.catherine.${expires}`;
  cookies.set(ADMIN_COOKIE, `${payload}.${sign(payload)}`, cookieOptions());
}

export function clearAdminSession(cookies: AstroCookies) {
  cookies.delete(ADMIN_COOKIE, { path: '/' });
}

export function readAdminSession(cookies: AstroCookies) {
  return Boolean(readSigned(cookies.get(ADMIN_COOKIE)?.value, 'admin'));
}

export function createCustomerSession(cookies: AstroCookies, customerId: string) {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = `cust.${customerId}.${expires}`;
  cookies.set(CUSTOMER_COOKIE, `${payload}.${sign(payload)}`, cookieOptions());
}

export function clearCustomerSession(cookies: AstroCookies) {
  cookies.delete(CUSTOMER_COOKIE, { path: '/' });
}

export function readCustomerSession(cookies: AstroCookies) {
  return readSigned(cookies.get(CUSTOMER_COOKIE)?.value, 'cust');
}
