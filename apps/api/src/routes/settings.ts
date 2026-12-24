import { privacySchema, settingsSchema } from '@opact/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { type AppVariables, requireUser } from '../auth';
import { encryptSecret } from '../crypto';
import { id, now, parseJson, type Row, str } from '../db';
import { HttpError } from '../http';
import { consentsOf, settingsOf } from '../present';

export const settingsRoutes = new Hono<{ Variables: AppVariables }>();

const notifPrefsSchema = z.object({
  opportunities: z.boolean(),
  applications: z.boolean(),
  networking: z.boolean(),
  relationships: z.boolean(),
  interviews: z.boolean(),
  ai: z.boolean(),
  system: z.boolean(),
});

const subscriptionIntentSchema = z.object({
  planId: z.enum(['free', 'plus', 'pro']),
});

settingsRoutes.get('/general', async (c) => {
  const userId = requireUser(c);
  const row = await c
    .get('db')
    .get<Row>('select * from user_settings where user_id = ?', [userId]);
  return c.json({
    data: row
      ? settingsOf(row)
      : { theme: 'ivory', density: 'comfortable', timezone: 'UTC' },
  });
});

settingsRoutes.put('/general', async (c) => {
  const userId = requireUser(c);
  const input = settingsSchema.parse(await c.req.json());
  await c.get('db').run(
    `insert into user_settings (user_id, theme, density, timezone) values (?, ?, ?, ?)
     on conflict (user_id) do update set theme = excluded.theme, density = excluded.density, timezone = excluded.timezone`,
    [userId, input.theme, input.density, input.timezone],
  );
  return c.json({ data: input });
});

settingsRoutes.get('/privacy', async (c) => {
  const userId = requireUser(c);
  const row = await c
    .get('db')
    .get<Row>('select * from user_consents where user_id = ?', [userId]);
  return c.json({
    data: row
      ? consentsOf(row)
      : {
          aiProfile: false,
          aiCv: false,
          aiApplications: false,
          productUpdates: false,
        },
  });
});

settingsRoutes.put('/privacy', async (c) => {
  const userId = requireUser(c);
  const input = privacySchema.parse(await c.req.json());
  await c.get('db').run(
    `insert into user_consents (user_id, ai_profile, ai_cv, ai_applications, product_updates, updated_at)
     values (?, ?, ?, ?, ?, ?)
     on conflict (user_id) do update set ai_profile = excluded.ai_profile, ai_cv = excluded.ai_cv, ai_applications = excluded.ai_applications, product_updates = excluded.product_updates, updated_at = excluded.updated_at`,
    [
      userId,
      input.aiProfile ? 1 : 0,
      input.aiCv ? 1 : 0,
      input.aiApplications ? 1 : 0,
      input.productUpdates ? 1 : 0,
      now(),
    ],
  );
  return c.json({ data: input });
});

settingsRoutes.get('/notifications', async (c) => {
  const userId = requireUser(c);
  const row = await c
    .get('db')
    .get<Row>('select * from notification_preferences where user_id = ?', [
      userId,
    ]);
  return c.json({
    data: {
      opportunities: Number(row?.opportunities ?? 1) === 1,
      applications: Number(row?.applications ?? 1) === 1,
      networking: Number(row?.networking ?? 1) === 1,
      relationships: Number(row?.relationships ?? 1) === 1,
      interviews: Number(row?.interviews ?? 1) === 1,
      ai: Number(row?.ai ?? 1) === 1,
      system: Number(row?.system ?? 1) === 1,
    },
  });
});

settingsRoutes.put('/notifications', async (c) => {
  const userId = requireUser(c);
  const input = notifPrefsSchema.parse(await c.req.json());
  await c.get('db').run(
    `insert into notification_preferences (user_id, opportunities, applications, networking, relationships, interviews, ai, system)
     values (?, ?, ?, ?, ?, ?, ?, ?)
     on conflict (user_id) do update set opportunities = excluded.opportunities, applications = excluded.applications, networking = excluded.networking, relationships = excluded.relationships, interviews = excluded.interviews, ai = excluded.ai, system = excluded.system`,
    [
      userId,
      input.opportunities ? 1 : 0,
      input.applications ? 1 : 0,
      input.networking ? 1 : 0,
      input.relationships ? 1 : 0,
      input.interviews ? 1 : 0,
      input.ai ? 1 : 0,
      input.system ? 1 : 0,
    ],
  );
  return c.json({ data: input });
});

settingsRoutes.get('/connections', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from connected_accounts where user_id = ? order by created_at desc',
      [userId],
    );
  const googleConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
  return c.json({
    data: {
      availableProviders: [
        {
          id: 'google_mail',
          name: 'Google Mailbox (OAuth)',
          configured: googleConfigured,
          note: googleConfigured
            ? 'OAuth credentials detected on backend.'
            : 'Requires GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI in environment.',
        },
      ],
      accounts: rows.map((r) => ({
        id: str(r, 'id'),
        provider: str(r, 'provider'),
        accountLabel: str(r, 'account_label'),
        scopes: str(r, 'scopes'),
        status: str(r, 'status'),
        createdAt: str(r, 'created_at'),
      })),
    },
  });
});

settingsRoutes.post('/connections/google/start', async (c) => {
  requireUser(c);
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const defaultCallback =
    process.env.VERCEL === '1' || !c.get('webOrigin').includes('localhost:5173')
      ? `${c.get('webOrigin')}/api/settings/connections/google/callback`
      : 'http://localhost:8787/api/settings/connections/google/callback';
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || defaultCallback;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new HttpError(
      503,
      'oauth_not_configured',
      'Google OAuth is not configured on this server. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI in .env.',
    );
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope:
      'openid email https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send',
    access_type: 'offline',
    prompt: 'consent',
  });
  return c.json({
    data: {
      authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    },
  });
});

settingsRoutes.get('/connections/google/callback', async (c) => {
  const userId = requireUser(c);
  const webOrigin = c.get('webOrigin');
  const code = c.req.query('code');
  const errParam = c.req.query('error');
  if (errParam || !code) {
    return c.redirect(
      `${webOrigin}/app/settings/connections?error=${encodeURIComponent(errParam || 'Google authorization cancelled.')}`,
    );
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const defaultCallback =
    process.env.VERCEL === '1' || !webOrigin.includes('localhost:5173')
      ? `${webOrigin}/api/settings/connections/google/callback`
      : 'http://localhost:8787/api/settings/connections/google/callback';
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || defaultCallback;
  const encKey = c.get('encryptionKey');
  if (!clientId || !clientSecret || !encKey) {
    return c.redirect(
      `${webOrigin}/app/settings/connections?error=${encodeURIComponent('Google OAuth or ENCRYPTION_KEY not configured.')}`,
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
        `${webOrigin}/app/settings/connections?error=${encodeURIComponent('Failed to exchange Google OAuth code.')}`,
      );
    }
    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };
    if (!tokenJson.access_token) {
      return c.redirect(
        `${webOrigin}/app/settings/connections?error=${encodeURIComponent('Google did not return an access token.')}`,
      );
    }

    let emailLabel = 'Google Mailbox';
    try {
      const uRes = await fetch(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        {
          headers: { authorization: `Bearer ${tokenJson.access_token}` },
        },
      );
      if (uRes.ok) {
        const uJson = (await uRes.json()) as { email?: string };
        if (uJson.email) emailLabel = uJson.email;
      }
    } catch {
      // keep fallback label
    }

    const db = c.get('db');
    const tokenPayload = JSON.stringify({
      accessToken: tokenJson.access_token,
      refreshToken: tokenJson.refresh_token || '',
      expiresAt: Date.now() + (tokenJson.expires_in || 3600) * 1000,
    });
    const cipher = encryptSecret(tokenPayload, encKey);
    await db.run(
      "delete from connected_accounts where user_id = ? and provider = 'google_mail'",
      [userId],
    );
    await db.run(
      `insert into connected_accounts (id, user_id, provider, account_label, scopes, token_ciphertext, status, created_at)
       values (?, ?, 'google_mail', ?, ?, ?, 'connected', ?)`,
      [
        id(),
        userId,
        emailLabel,
        tokenJson.scope || 'gmail.readonly gmail.send',
        cipher,
        now(),
      ],
    );
    return c.redirect(`${webOrigin}/app/inbox?connected=google_mail`);
  } catch {
    return c.redirect(
      `${webOrigin}/app/settings/connections?error=${encodeURIComponent('Mailbox connection failed.')}`,
    );
  }
});

settingsRoutes.delete('/connections/:connectionId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from connected_accounts where id = ? and user_id = ?', [
      c.req.param('connectionId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Connected account not found.');
  return c.json({ data: { ok: true } });
});

settingsRoutes.get('/subscription', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [plans, current, intents] = await Promise.all([
    db.all<Row>('select * from plans order by price_cents asc'),
    db.get<Row>('select * from subscriptions where user_id = ?', [userId]),
    db.all<Row>(
      'select * from subscription_intents where user_id = ? order by created_at desc limit 5',
      [userId],
    ),
  ]);
  return c.json({
    data: {
      currentPlanId: current ? str(current, 'plan_id') : 'free',
      status: current ? str(current, 'status') : 'active',
      plans: plans.map((p) => ({
        id: str(p, 'id'),
        name: str(p, 'name'),
        priceCents: Number(p.price_cents) || 0,
        summary: str(p, 'summary'),
        features: parseJson<string[]>(p.features_json, []),
      })),
      intents: intents.map((i) => ({
        id: str(i, 'id'),
        planId: str(i, 'plan_id'),
        createdAt: str(i, 'created_at'),
      })),
    },
  });
});

settingsRoutes.post('/subscription/intent', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = subscriptionIntentSchema.parse(await c.req.json());
  if (input.planId === 'free') {
    await db.run(
      'update subscriptions set plan_id = ?, status = ?, updated_at = ? where user_id = ?',
      ['free', 'active', now(), userId],
    );
    return c.json({
      data: { planId: 'free', status: 'active', billingConfigured: false },
    });
  }
  const intentId = id();
  await db.run(
    'insert into subscription_intents (id, user_id, plan_id, created_at) values (?, ?, ?, ?)',
    [intentId, userId, input.planId, now()],
  );
  return c.json({
    data: {
      intentId,
      planId: input.planId,
      billingConfigured: false,
      message:
        'Upgrade interest recorded. Live checkout is not active until a billing provider is connected.',
    },
  });
});
