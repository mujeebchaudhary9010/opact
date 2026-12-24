import type { Context, Next } from 'hono';
import { randomToken, sha256 } from './crypto';
import type { Db } from './db';
import { id, now } from './db';
import { HttpError } from './http';

export type AppVariables = {
  userId: string | null;
  userRole: string | null;
  db: Db;
  encryptionKey: string | null;
  webOrigin: string;
  isProd: boolean;
};

export async function loadSession(
  c: Context<{ Variables: AppVariables }>,
  next: Next,
) {
  const db = c.get('db');
  const token = readCookie(c.req.header('cookie') || '', 'opact_session');
  if (!token) {
    c.set('userId', null);
    c.set('userRole', null);
    return next();
  }
  const row = await db.get<{
    user_id: string;
    expires_at: string;
    role: string;
    status: string;
  }>(
    `select s.user_id, s.expires_at, u.role, u.status
     from sessions s join users u on u.id = s.user_id
     where s.token_hash = ?`,
    [sha256(token)],
  );
  if (!row || row.expires_at < now() || row.status === 'suspended') {
    c.set('userId', null);
    c.set('userRole', null);
    return next();
  }
  c.set('userId', row.user_id);
  c.set('userRole', row.role || 'user');
  return next();
}

export function requireUser(c: Context<{ Variables: AppVariables }>): string {
  const userId = c.get('userId');
  if (!userId)
    throw new HttpError(401, 'unauthenticated', 'Sign in to continue.');
  return userId;
}

export function requireAdmin(c: Context<{ Variables: AppVariables }>): string {
  const userId = requireUser(c);
  if (c.get('userRole') !== 'admin') {
    throw new HttpError(403, 'forbidden', 'Administrator privileges required.');
  }
  return userId;
}

export async function createSession(
  c: Context<{ Variables: AppVariables }>,
  userId: string,
) {
  const db = c.get('db');
  const token = randomToken();
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString();
  await db.run(
    'insert into sessions (id, user_id, token_hash, expires_at, created_at) values (?, ?, ?, ?, ?)',
    [id(), userId, sha256(token), expires, now()],
  );
  setSessionCookie(c, token);
}

export function setSessionCookie(c: Context, token: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  c.header(
    'set-cookie',
    `opact_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${secure}`,
  );
}

export function clearSessionCookie(c: Context) {
  c.header(
    'set-cookie',
    'opact_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0',
  );
}

export function readCookie(header: string, name: string): string | null {
  const parts = header.split(';').map((part) => part.trim());
  const found = parts.find((part) => part.startsWith(`${name}=`));
  if (!found) return null;
  return decodeURIComponent(found.slice(name.length + 1));
}

export async function recordActivity(
  db: Db,
  userId: string,
  kind: string,
  summary: string,
  href = '',
) {
  await db.run(
    'insert into activity_events (id, user_id, kind, summary, href, created_at) values (?, ?, ?, ?, ?, ?)',
    [id(), userId, kind, summary, href, now()],
  );
}

export async function notify(
  db: Db,
  userId: string,
  category: string,
  title: string,
  body: string,
  href: string,
  dedupeKey?: string,
) {
  const prefs = await db.get<Record<string, number>>(
    'select * from notification_preferences where user_id = ?',
    [userId],
  );
  if (prefs && prefs[category] === 0) return;
  if (dedupeKey) {
    const existing = await db.get(
      'select id from notifications where user_id = ? and dedupe_key = ?',
      [userId, dedupeKey],
    );
    if (existing) return;
  }
  await db.run(
    `insert into notifications (id, user_id, category, title, body, href, read_at, dedupe_key, created_at) values (?, ?, ?, ?, ?, ?, null, ?, ?)`,
    [id(), userId, category, title, body, href, dedupeKey ?? null, now()],
  );
}
