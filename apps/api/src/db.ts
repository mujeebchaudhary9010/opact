import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

export type Row = Record<string, unknown>;

export interface Db {
  all<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Row>(sql: string, params?: unknown[]): Promise<T | undefined>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  exec(sql: string): Promise<void>;
}

export function loadSchemaSql(): string {
  const candidates = [
    join(dirname(fileURLToPath(import.meta.url)), '../db/schema.sql'),
    resolve(process.cwd(), 'apps/api/db/schema.sql'),
    resolve(process.cwd(), 'db/schema.sql'),
  ];
  for (const path of candidates) {
    if (existsSync(path)) return readFileSync(path, 'utf8');
  }
  return readFileSync(candidates[0], 'utf8');
}

export function openSqlite(file: string): Db {
  const SqliteDb = require('better-sqlite3') as typeof import('better-sqlite3');
  const sqlite = new SqliteDb(file);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  return {
    async all<T = Row>(sql: string, params: unknown[] = []) {
      return sqlite.prepare(sql).all(...params) as T[];
    },
    async get<T = Row>(sql: string, params: unknown[] = []) {
      return sqlite.prepare(sql).get(...params) as T | undefined;
    },
    async run(sql: string, params: unknown[] = []) {
      const result = sqlite.prepare(sql).run(...params);
      return { changes: Number(result.changes) };
    },
    async exec(sql: string) {
      sqlite.exec(sql);
    },
  };
}

type PostgresClient = {
  unsafe: (
    query: string,
    params: unknown[],
  ) => Promise<Record<string, unknown>[]>;
  begin: <T>(fn: (sql: PostgresClient) => Promise<T>) => Promise<T>;
  end: () => Promise<void>;
};

export async function openPostgres(url: string): Promise<Db> {
  const postgres = (await import('postgres')).default;
  const isTransactionPooler = url.includes(':6543');
  const needsSsl =
    !url.includes('localhost') &&
    !url.includes('127.0.0.1') &&
    !url.includes('sslmode=disable');
  const sql = postgres(url, {
    max: process.env.VERCEL === '1' ? 3 : 8,
    idle_timeout: 20,
    prepare: !isTransactionPooler,
    ...(needsSsl ? { ssl: 'require' } : {}),
  }) as unknown as PostgresClient & {
    unsafe: (
      query: string,
      params: unknown[],
    ) => Promise<Record<string, unknown>[]>;
  };
  const convert = (query: string) => {
    let index = 0;
    return query.replace(/\?/g, () => `$${++index}`);
  };
  return {
    async all<T = Row>(query: string, params: unknown[] = []) {
      const rows = await sql.unsafe(convert(query), params);
      return rows.map(normalizePgRow) as T[];
    },
    async get<T = Row>(query: string, params: unknown[] = []) {
      const rows = await sql.unsafe(convert(query), params);
      return rows[0] ? (normalizePgRow(rows[0]) as T) : undefined;
    },
    async run(query: string, params: unknown[] = []) {
      const rows = (await sql.unsafe(convert(query), params)) as unknown as {
        length: number;
        count?: number;
      };
      const changes = typeof rows.count === 'number' ? rows.count : rows.length;
      return { changes };
    },
    async exec(query: string) {
      await sql.unsafe(query, []);
    },
  };
}

function normalizePgRow(row: Record<string, unknown>): Row {
  const next: Row = {};
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Date) next[key] = value.toISOString();
    else next[key] = value;
  }
  return next;
}

export async function migrate(db: Db): Promise<void> {
  try {
    await db.get('select role, status from users limit 1');
    await db.get('select discoverable from profiles limit 1');
    await db.get('select slug from site_documents limit 1');
    await db.get('select id from admin_audit_logs limit 1');
    return;
  } catch {
    // Run full idempotent schema migration when tables or V2 columns are missing.
  }
  await db.exec(loadSchemaSql());
  const safeAlters = [
    "alter table users add column role text not null default 'user'",
    "alter table users add column status text not null default 'active'",
    'alter table profiles add column discoverable integer not null default 1',
  ];
  for (const stmt of safeAlters) {
    try {
      await db.run(stmt);
    } catch {
      // Column already exists on migrated databases.
    }
  }
}

export function id(): string {
  return crypto.randomUUID();
}

export function now(): string {
  return new Date().toISOString();
}

export async function json<T>(
  db: Db,
  sql: string,
  params: unknown[],
  fallback: T,
): Promise<T> {
  const row = await db.get<{ value: string }>(sql, params);
  if (!row?.value) return fallback;
  try {
    return JSON.parse(String(row.value)) as T;
  } catch {
    return fallback;
  }
}

export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value.length === 0) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function str(row: Row | undefined, key: string): string {
  if (!row) return '';
  const value = row[key];
  return value == null ? '' : String(value);
}

export function num(row: Row | undefined, key: string): number | null {
  if (!row || row[key] == null || row[key] === '') return null;
  const value = Number(row[key]);
  return Number.isFinite(value) ? value : null;
}

export function bool(row: Row | undefined, key: string): boolean {
  return num(row, key) === 1;
}
