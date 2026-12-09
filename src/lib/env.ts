import { env as cfEnv } from 'cloudflare:workers';

export function env(name: string, fallback = '') {
  const fromWorker = (cfEnv as unknown as Record<string, unknown>)[name];
  const fromMeta = (import.meta.env as Record<string, string | undefined>)[name];
  return String((typeof fromWorker === 'string' && fromWorker) || fromMeta || fallback).trim();
}

const dev = import.meta.env.DEV;

export function adminCredentials() {
  return {
    username: env('ADMIN_USERNAME', dev ? '1' : ''),
    password: env('ADMIN_PASSWORD', dev ? '1234' : ''),
  };
}

export function sessionSecret() {
  return env('SESSION_SECRET', env('ADMIN_PASSWORD', dev ? 'braw-dev-session-secret' : ''));
}
