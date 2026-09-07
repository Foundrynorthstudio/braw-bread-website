export function env(name: string, fallback = '') {
  const fromProcess = process.env[name];
  const fromMeta = (import.meta.env as Record<string, string | undefined>)[name];
  return (fromProcess || fromMeta || fallback).trim();
}

export function adminCredentials() {
  return {
    username: env('ADMIN_USERNAME', '1'),
    password: env('ADMIN_PASSWORD', '1234'),
  };
}

export function sessionSecret() {
  return env('SESSION_SECRET', env('ADMIN_PASSWORD', 'braw-dev-session-secret'));
}
