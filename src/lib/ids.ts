import { randomBytes } from 'node:crypto';

export function nextId(prefix: string) {
  return `${prefix}_${randomBytes(6).toString('hex')}`;
}

export function nowIso() {
  return new Date().toISOString();
}
