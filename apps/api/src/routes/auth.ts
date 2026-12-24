import {
  forgotSchema,
  loginSchema,
  passwordChangeSchema,
  registerSchema,
  resetSchema,
  tokenSchema,
} from '@opact/shared';
import { Hono } from 'hono';
import {
  type AppVariables,
  clearSessionCookie,
  createSession,
  readCookie,
  recordActivity,
  requireUser,
} from '../auth';
import { hashPassword, randomToken, sha256, verifyPassword } from '../crypto';
import { type Db, id, now } from '../db';
import { clientIp, HttpError, rateLimit } from '../http';
import { consentsOf, profileOf, settingsOf } from '../present';

export const authRoutes = new Hono<{ Variables: AppVariables }>();

authRoutes.post('/register', async (c) => {
  rateLimit(8, 15 * 60 * 1000, `register:${clientIp(c)}`);
  const input = registerSchema.parse(await c.req.json());
  const db = c.get('db');
  const existing = await db.get('select id from users where email = ?', [
    input.email.toLowerCase(),
  ]);
  if (existing)
    throw new HttpError(
      409,
      'email_taken',
      'An account with that email already exists.',
    );
  const userId = id();
  const stamp = now();
  await db.run(
    'insert into users (id, email, password_hash, email_verified, created_at, updated_at) values (?, ?, ?, 0, ?, ?)',
    [
      userId,
      input.email.toLowerCase(),
      hashPassword(input.password),
      stamp,
      stamp,
    ],
  );
  await db.run(
    'insert into profiles (user_id, full_name, updated_at) values (?, ?, ?)',
    [userId, input.fullName, stamp],
  );
  await db.run('insert into user_settings (user_id) values (?)', [userId]);
  await db.run(
    'insert into user_consents (user_id, ai_profile, ai_cv, ai_applications, updated_at) values (?, 1, 1, 1, ?)',
    [userId, stamp],
  );
  await db.run('insert into notification_preferences (user_id) values (?)', [
    userId,
  ]);
  await db.run('insert into career_preferences (user_id) values (?)', [userId]);
  await db.run('insert into ai_preferences (user_id) values (?)', [userId]);
  await db.run(
    'insert into subscriptions (user_id, plan_id, status, updated_at) values (?, ?, ?, ?)',
    [userId, 'free', 'active', stamp],
  );
  const token = await issueToken(db, userId, 'verify');
  const devUrl = c.get('isProd')
    ? null
    : `${c.get('webOrigin')}/verify-email?token=${token}`;
  return c.json({
    data: {
      delivery: devUrl ? 'development_link' : 'email_provider_required',
      devUrl,
      message: devUrl
        ? 'Email delivery is not configured. Use the verification link shown once on this screen.'
        : 'Confirm your email before signing in. Configure RESEND_API_KEY to send the message.',
    },
  });
});

authRoutes.post('/verify-email', async (c) => {
  const input = tokenSchema.parse(await c.req.json());
  const db = c.get('db');
  const userId = await consumeToken(db, input.token, 'verify');
  await db.run(
    'update users set email_verified = 1, updated_at = ? where id = ?',
    [now(), userId],
  );
  await createSession(c, userId);
  return c.json({ data: await accountPayload(db, userId) });
});

authRoutes.post('/resend-verification', async (c) => {
  rateLimit(5, 15 * 60 * 1000, `resend:${clientIp(c)}`);
  const input = forgotSchema.parse(await c.req.json());
  const db = c.get('db');
  const user = await db.get<{ id: string; email_verified: number }>(
    'select id, email_verified from users where email = ?',
    [input.email.toLowerCase()],
  );
  if (!user || user.email_verified === 1) {
    return c.json({
      data: {
        message: 'If that account still needs verification, a link is ready.',
      },
    });
  }
  const token = await issueToken(db, user.id, 'verify');
  const devUrl = c.get('isProd')
    ? null
    : `${c.get('webOrigin')}/verify-email?token=${token}`;
  if (!devUrl) {
    throw new HttpError(
      503,
      'email_not_configured',
      'Email delivery is not configured. Add RESEND_API_KEY before verification mail can be sent.',
    );
  }
  return c.json({ data: { devUrl, delivery: 'development_link' } });
});

authRoutes.post('/login', async (c) => {
  rateLimit(12, 15 * 60 * 1000, `login:${clientIp(c)}`);
  const input = loginSchema.parse(await c.req.json());
  const db = c.get('db');
  const user = await db.get<{
    id: string;
    password_hash: string;
    email_verified: number;
  }>('select id, password_hash, email_verified from users where email = ?', [
    input.email.toLowerCase(),
  ]);
  if (!user || !verifyPassword(input.password, user.password_hash)) {
    throw new HttpError(
      401,
      'invalid_login',
      'Email or password is incorrect.',
    );
  }
  if (user.email_verified !== 1) {
    const token = await issueToken(db, user.id, 'verify');
    const devUrl = c.get('isProd')
      ? null
      : `${c.get('webOrigin')}/verify-email?token=${token}`;
    throw new HttpError(
      403,
      'email_unverified',
      devUrl
        ? `Confirm your email first. Development link: ${devUrl}`
        : 'Confirm your email before signing in.',
    );
  }
  await createSession(c, user.id);
  await recordActivity(db, user.id, 'session', 'Signed in', '/app');
  return c.json({ data: await accountPayload(db, user.id) });
});

authRoutes.post('/logout', async (c) => {
  const db = c.get('db');
  const header = c.req.header('cookie') || '';
  const token = header
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('opact_session='));
  if (token) {
    const raw = decodeURIComponent(token.slice('opact_session='.length));
    await db.run('delete from sessions where token_hash = ?', [sha256(raw)]);
  }
  clearSessionCookie(c);
  return c.json({ data: { ok: true } });
});

authRoutes.get('/me', async (c) => {
  const userId = requireUser(c);
  const payload = await accountPayload(c.get('db'), userId);
  const impersonating = Boolean(
    readCookie(c.req.header('cookie') || '', 'opact_admin_origin'),
  );
  return c.json({ data: { ...payload, impersonating } });
});

authRoutes.post('/forgot-password', async (c) => {
  rateLimit(5, 15 * 60 * 1000, `forgot:${clientIp(c)}`);
  const input = forgotSchema.parse(await c.req.json());
  const db = c.get('db');
  const user = await db.get<{ id: string }>(
    'select id from users where email = ?',
    [input.email.toLowerCase()],
  );
  let devUrl: string | null = null;
  if (user && !c.get('isProd')) {
    const token = await issueToken(db, user.id, 'reset');
    devUrl = `${c.get('webOrigin')}/reset-password?token=${token}`;
  } else if (user && c.get('isProd')) {
    throw new HttpError(
      503,
      'email_not_configured',
      'Password reset email is not configured. Add RESEND_API_KEY to send reset links.',
    );
  }
  return c.json({
    data: {
      message:
        'If an account exists for that email, reset instructions are prepared.',
      devUrl,
    },
  });
});

authRoutes.post('/reset-password', async (c) => {
  const input = resetSchema.parse(await c.req.json());
  const db = c.get('db');
  const userId = await consumeToken(db, input.token, 'reset');
  await db.run(
    'update users set password_hash = ?, email_verified = 1, updated_at = ? where id = ?',
    [hashPassword(input.password), now(), userId],
  );
  await db.run('delete from sessions where user_id = ?', [userId]);
  return c.json({ data: { ok: true } });
});

authRoutes.post('/password', async (c) => {
  const userId = requireUser(c);
  const input = passwordChangeSchema.parse(await c.req.json());
  const db = c.get('db');
  const user = await db.get<{ password_hash: string }>(
    'select password_hash from users where id = ?',
    [userId],
  );
  if (!user || !verifyPassword(input.currentPassword, user.password_hash)) {
    throw new HttpError(
      401,
      'invalid_password',
      'Current password is incorrect.',
    );
  }
  await db.run(
    'update users set password_hash = ?, updated_at = ? where id = ?',
    [hashPassword(input.nextPassword), now(), userId],
  );
  return c.json({ data: { ok: true } });
});

authRoutes.delete('/account', async (c) => {
  const userId = requireUser(c);
  const body = (await c.req.json()) as { password?: string };
  const db = c.get('db');
  const user = await db.get<{ password_hash: string }>(
    'select password_hash from users where id = ?',
    [userId],
  );
  if (
    !user ||
    !body.password ||
    !verifyPassword(body.password, user.password_hash)
  ) {
    throw new HttpError(
      401,
      'invalid_password',
      'Password confirmation did not match.',
    );
  }
  await db.run('delete from users where id = ?', [userId]);
  clearSessionCookie(c);
  return c.json({ data: { ok: true } });
});

async function finishGoogleLogin(
  db: Db,
  email: string,
  name: string,
): Promise<{ userId: string; onboarded: boolean; suspended: boolean }> {
  let user = await db.get<{ id: string; status: string }>(
    'select id, status from users where email = ?',
    [email],
  );
  const stamp = now();
  let onboarded = false;
  if (!user) {
    const userId = id();
    await db.run(
      "insert into users (id, email, password_hash, email_verified, role, status, created_at, updated_at) values (?, ?, ?, 1, 'user', 'active', ?, ?)",
      [userId, email, hashPassword(randomToken(24)), stamp, stamp],
    );
    await db.run(
      'insert into profiles (user_id, full_name, updated_at) values (?, ?, ?)',
      [userId, name || email.split('@')[0], stamp],
    );
    await db.run('insert into user_settings (user_id) values (?)', [userId]);
    await db.run(
      'insert into user_consents (user_id, ai_profile, ai_cv, ai_applications, updated_at) values (?, 1, 1, 1, ?)',
      [userId, stamp],
    );
    await db.run('insert into notification_preferences (user_id) values (?)', [
      userId,
    ]);
    await db.run('insert into career_preferences (user_id) values (?)', [
      userId,
    ]);
    await db.run('insert into ai_preferences (user_id) values (?)', [userId]);
    await db.run(
      'insert into subscriptions (user_id, plan_id, status, updated_at) values (?, ?, ?, ?)',
      [userId, 'free', 'active', stamp],
    );
    user = { id: userId, status: 'active' };
  } else {
    if (user.status === 'suspended') {
      return { userId: user.id, onboarded: false, suspended: true };
    }
    await db.run('update users set email_verified = 1 where id = ?', [user.id]);
    const prof = await db.get<{ onboarding_completed: number }>(
      'select onboarding_completed from profiles where user_id = ?',
      [user.id],
    );
    onboarded = Number(prof?.onboarding_completed ?? 0) === 1;
  }
  return { userId: user.id, onboarded, suspended: false };
}

authRoutes.get('/google/status', (c) => {
  const configured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
  return c.json({
    data: {
      configured,
      clientId: configured ? process.env.GOOGLE_CLIENT_ID : null,
    },
  });
});

authRoutes.post('/google/onetap', async (c) => {
  const body = (await c.req.json()) as { credential?: string };
  const credential = String(body.credential || '').trim();
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!credential || !clientId) {
    throw new HttpError(400, 'unavailable', 'Google sign-in is unavailable.');
  }
  const verifyRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
  );
  if (!verifyRes.ok) {
    throw new HttpError(
      401,
      'invalid_token',
      'Could not verify Google account.',
    );
  }
  const info = (await verifyRes.json()) as {
    aud?: string;
    email?: string;
    email_verified?: string;
    name?: string;
  };
  if (info.aud !== clientId || info.email_verified !== 'true' || !info.email) {
    throw new HttpError(
      401,
      'invalid_token',
      'Google token validation failed.',
    );
  }
  const email = info.email.trim().toLowerCase();
  const db = c.get('db');
  const res = await finishGoogleLogin(db, email, info.name || '');
  if (res.suspended) {
    throw new HttpError(403, 'suspended', 'This account is suspended.');
  }
  await createSession(c, res.userId);
  await recordActivity(
    db,
    res.userId,
    'session',
    'Signed in with Google',
    '/app',
  );
  return c.json({
    data: {
      ...(await accountPayload(db, res.userId)),
      onboarded: res.onboarded,
    },
  });
});

authRoutes.get('/google/start', (c) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const defaultCallback =
    process.env.VERCEL === '1' || !c.get('webOrigin').includes('localhost:5173')
      ? `${c.get('webOrigin')}/api/auth/google/callback`
      : 'http://localhost:8787/api/auth/google/callback';
  const redirectUri = process.env.GOOGLE_AUTH_REDIRECT_URI || defaultCallback;
  if (!clientId || !clientSecret) {
    return c.redirect(
      `${c.get('webOrigin')}/login?oauth_error=${encodeURIComponent(
        'Google Sign-In is currently unavailable on this workspace.',
      )}`,
    );
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
  });
  return c.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  );
});

authRoutes.get('/google/callback', async (c) => {
  const webOrigin = c.get('webOrigin');
  const code = c.req.query('code');
  const errParam = c.req.query('error');
  if (errParam || !code) {
    return c.redirect(
      `${webOrigin}/login?oauth_error=${encodeURIComponent(errParam || 'Google authorization was cancelled.')}`,
    );
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const defaultCallback =
    process.env.VERCEL === '1' || !webOrigin.includes('localhost:5173')
      ? `${webOrigin}/api/auth/google/callback`
      : 'http://localhost:8787/api/auth/google/callback';
  const redirectUri = process.env.GOOGLE_AUTH_REDIRECT_URI || defaultCallback;
  if (!clientId || !clientSecret) {
    return c.redirect(
      `${webOrigin}/login?oauth_error=${encodeURIComponent('Google Sign-In is currently unavailable.')}`,
    );
  }
  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) {
      return c.redirect(
        `${webOrigin}/login?oauth_error=${encodeURIComponent('Google token exchange failed.')}`,
      );
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return c.redirect(
        `${webOrigin}/login?oauth_error=${encodeURIComponent('Missing Google access token.')}`,
      );
    }
    const userRes = await fetch(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: { authorization: `Bearer ${tokenJson.access_token}` },
      },
    );
    if (!userRes.ok) {
      return c.redirect(
        `${webOrigin}/login?oauth_error=${encodeURIComponent('Could not read Google profile.')}`,
      );
    }
    const gUser = (await userRes.json()) as { email?: string; name?: string };
    const email = (gUser.email || '').trim().toLowerCase();
    if (!email) {
      return c.redirect(
        `${webOrigin}/login?oauth_error=${encodeURIComponent('Google account did not return an email.')}`,
      );
    }
    const db = c.get('db');
    const res = await finishGoogleLogin(db, email, gUser.name || '');
    if (res.suspended) {
      return c.redirect(
        `${webOrigin}/login?oauth_error=${encodeURIComponent('This account is suspended. Contact an administrator.')}`,
      );
    }
    await createSession(c, res.userId);
    await recordActivity(
      db,
      res.userId,
      'session',
      'Signed in with Google',
      '/app',
    );
    return c.redirect(`${webOrigin}${res.onboarded ? '/app' : '/onboarding'}`);
  } catch {
    return c.redirect(
      `${webOrigin}/login?oauth_error=${encodeURIComponent('Google sign-in failed unexpectedly.')}`,
    );
  }
});

export async function accountPayload(db: Db, userId: string) {
  const user = await db.get(
    'select id, email, email_verified, role, status, created_at from users where id = ?',
    [userId],
  );
  const profile = await db.get('select * from profiles where user_id = ?', [
    userId,
  ]);
  const settings = await db.get(
    'select * from user_settings where user_id = ?',
    [userId],
  );
  const consents = await db.get(
    'select * from user_consents where user_id = ?',
    [userId],
  );
  const subscription = await db.get<{
    plan_id: string;
    status: string;
    name: string;
    price_cents: number;
  }>(
    `select s.plan_id, s.status, p.name, p.price_cents from subscriptions s join plans p on p.id = s.plan_id where s.user_id = ?`,
    [userId],
  );
  return {
    user: user
      ? {
          id: String(user.id),
          email: String(user.email),
          emailVerified: Number(user.email_verified) === 1,
          role: String(user.role || 'user'),
          status: String(user.status || 'active'),
          createdAt: String(user.created_at),
        }
      : null,
    profile: profile ? profileOf(profile) : null,
    settings: settings ? settingsOf(settings) : null,
    consents: consents ? consentsOf(consents) : null,
    subscription: subscription
      ? {
          planId: subscription.plan_id,
          name: subscription.name,
          status: subscription.status,
          priceCents: subscription.price_cents,
        }
      : null,
  };
}

async function issueToken(db: Db, userId: string, purpose: string) {
  const token = randomToken();
  const expires = new Date(Date.now() + 1000 * 60 * 60).toISOString();
  await db.run(
    'insert into email_tokens (id, user_id, purpose, token_hash, expires_at, used_at, created_at) values (?, ?, ?, ?, ?, null, ?)',
    [id(), userId, purpose, sha256(token), expires, now()],
  );
  return token;
}

async function consumeToken(db: Db, token: string, purpose: string) {
  const row = await db.get<{
    id: string;
    user_id: string;
    expires_at: string;
    used_at: string | null;
  }>(
    'select id, user_id, expires_at, used_at from email_tokens where token_hash = ? and purpose = ?',
    [sha256(token), purpose],
  );
  if (!row || row.used_at || row.expires_at < now()) {
    throw new HttpError(
      400,
      'invalid_token',
      'That link is invalid or expired.',
    );
  }
  await db.run('update email_tokens set used_at = ? where id = ?', [
    now(),
    row.id,
  ]);
  return row.user_id;
}
