import type { Context, Next } from 'hono';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export function ok(data: unknown, status = 200) {
  return Response.json({ data }, { status });
}

export function fail(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status },
    );
  }
  if (error instanceof ZodError) {
    return Response.json(
      {
        error: {
          code: 'invalid',
          message: 'Check the highlighted fields.',
          issues: error.issues,
        },
      },
      { status: 422 },
    );
  }
  console.error(error);
  return Response.json(
    {
      error: {
        code: 'internal',
        message:
          'Something went wrong. The details were kept off this response.',
      },
    },
    { status: 500 },
  );
}

const buckets = new Map<string, { tokens: number; updated: number }>();

export function rateLimit(limit: number, windowMs: number, key: string) {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { tokens: limit, updated: now };
  const elapsed = now - bucket.updated;
  const refill = (elapsed / windowMs) * limit;
  bucket.tokens = Math.min(limit, bucket.tokens + refill);
  bucket.updated = now;
  if (bucket.tokens < 1) {
    buckets.set(key, bucket);
    throw new HttpError(
      429,
      'rate_limited',
      'Too many requests. Wait a moment and try again.',
    );
  }
  bucket.tokens -= 1;
  buckets.set(key, bucket);
}

export async function requireClientHeader(c: Context, next: Next) {
  const method = c.req.method;
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS')
    return next();
  if (c.req.header('x-opact-client') !== 'web') {
    throw new HttpError(
      403,
      'forbidden',
      'This action must come from the OPACT client.',
    );
  }
  return next();
}

export function clientIp(c: Context): string {
  return c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
}

export function pageOf(url: URL) {
  const page = Math.max(1, Number(url.searchParams.get('page') || 1) || 1);
  const pageSize = Math.min(
    48,
    Math.max(1, Number(url.searchParams.get('pageSize') || 12) || 12),
  );
  return { page, pageSize, offset: (page - 1) * pageSize };
}
