import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createApp } from './app';
import { randomToken } from './crypto';
import { type Db, migrate, openPostgres, openSqlite } from './db';
import { seedSample } from './seed';

let envLoaded = false;

export function loadLocalEnv() {
  if (envLoaded) return;
  envLoaded = true;
  const candidates = [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../../.env'),
  ];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    const raw = readFileSync(file, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (!(key in process.env) && value) process.env[key] = value;
    }
    break;
  }
}

function resolveEncryptionKey(isProd: boolean): string | null {
  const configured = (process.env.ENCRYPTION_KEY || '').trim();
  if (/^[0-9a-fA-F]{64}$/.test(configured)) return configured;
  if (isProd || process.env.VERCEL === '1') return null;
  const keyFile = resolve(process.cwd(), 'data', 'encryption.key');
  if (existsSync(keyFile)) {
    const existing = readFileSync(keyFile, 'utf8').trim();
    if (/^[0-9a-fA-F]{64}$/.test(existing)) return existing;
  }
  mkdirSync(dirname(keyFile), { recursive: true });
  const generated = randomToken(32);
  writeFileSync(keyFile, generated, { encoding: 'utf8', mode: 0o600 });
  return generated;
}

export function resolveRuntimeConfig() {
  loadLocalEnv();
  const isProd = process.env.NODE_ENV === 'production';
  const rawUrl = (process.env.DATABASE_URL || '').trim();
  const hasRealPostgresUrl =
    (rawUrl.startsWith('postgres://') || rawUrl.startsWith('postgresql://')) &&
    !rawUrl.includes('[YOUR-DATABASE-PASSWORD]');
  const driver: 'postgres' | 'local' =
    process.env.DATABASE_DRIVER === 'local'
      ? 'local'
      : process.env.DATABASE_DRIVER === 'postgres' || hasRealPostgresUrl
        ? 'postgres'
        : 'local';

  if (rawUrl.includes('[YOUR-DATABASE-PASSWORD]') && !isProd) {
    console.warn(
      'DATABASE_URL still has [YOUR-DATABASE-PASSWORD] placeholder — running local SQLite fallback until replaced.',
    );
  }

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const webOrigin =
    process.env.PUBLIC_WEB_ORIGIN ||
    (vercelHost ? `https://${vercelHost}` : 'http://localhost:5173');

  return { isProd, rawUrl, driver, webOrigin };
}

let cachedAppPromise: Promise<{
  app: ReturnType<typeof createApp>;
  driver: 'postgres' | 'local';
}> | null = null;

export async function getServerApp() {
  if (cachedAppPromise) return cachedAppPromise;

  cachedAppPromise = (async () => {
    const { isProd, rawUrl, driver, webOrigin } = resolveRuntimeConfig();
    let db: Db;
    if (driver === 'postgres') {
      if (!rawUrl || rawUrl.includes('[YOUR-DATABASE-PASSWORD]')) {
        throw new Error(
          'DATABASE_URL (with your real Supabase database password) is required when using postgres.',
        );
      }
      db = await openPostgres(rawUrl);
    } else {
      const dbPath =
        process.env.VERCEL === '1'
          ? join('/tmp', 'opact.sqlite')
          : resolve(
              process.cwd(),
              process.env.OPACT_DB_PATH || join('data', 'opact.sqlite'),
            );
      mkdirSync(dirname(dbPath), { recursive: true });
      db = openSqlite(dbPath);
    }

    await migrate(db);
    await seedSample(db);

    const app = createApp({
      db,
      encryptionKey: resolveEncryptionKey(isProd),
      webOrigin,
      isProd,
      driver,
    });
    return { app, driver };
  })();

  try {
    return await cachedAppPromise;
  } catch (err) {
    cachedAppPromise = null;
    throw err;
  }
}
