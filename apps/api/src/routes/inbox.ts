import { draftSchema, loggedMessageSchema } from '@opact/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { completeChat } from '../ai/providers';
import { type AppVariables, recordActivity, requireUser } from '../auth';
import { decryptSecret, encryptSecret } from '../crypto';
import { type Db, id, now, type Row, str } from '../db';
import { HttpError } from '../http';
import { resolveProviders } from './ai';

export const inboxRoutes = new Hono<{ Variables: AppVariables }>();

const assistSchema = z.object({
  instruction: z.string().trim().min(1).max(2000),
  context: z.string().trim().max(8000).default(''),
});

inboxRoutes.get('/overview', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [threadsCount, draftsCount, connected, recentThreads] =
    await Promise.all([
      db.get<{ count: number }>(
        'select count(*) as count from inbox_threads where user_id = ?',
        [userId],
      ),
      db.get<{ count: number }>(
        'select count(*) as count from inbox_drafts where user_id = ?',
        [userId],
      ),
      db.all<Row>(
        "select id, provider, account_label, status from connected_accounts where user_id = ? and provider = 'google_mail'",
        [userId],
      ),
      db.all<Row>(
        'select * from inbox_threads where user_id = ? order by updated_at desc limit 6',
        [userId],
      ),
    ]);

  return c.json({
    data: {
      threadsCount: Number(threadsCount?.count ?? 0),
      draftsCount: Number(draftsCount?.count ?? 0),
      googleOAuthConfigured: Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      ),
      connectedMailboxes: connected.map((r) => ({
        id: str(r, 'id'),
        provider: str(r, 'provider'),
        accountLabel: str(r, 'account_label'),
        status: str(r, 'status'),
      })),
      recentThreads: recentThreads.map((t) => ({
        id: str(t, 'id'),
        subject: str(t, 'subject'),
        companyId: t.company_id ? str(t, 'company_id') : null,
        applicationId: t.application_id ? str(t, 'application_id') : null,
        contactId: t.contact_id ? str(t, 'contact_id') : null,
        updatedAt: str(t, 'updated_at'),
      })),
    },
  });
});

inboxRoutes.get('/threads', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const q = (c.req.query('q') || '').trim().toLowerCase();
  const threads = await db.all<Row>(
    'select * from inbox_threads where user_id = ? order by updated_at desc',
    [userId],
  );

  const enriched = await Promise.all(
    threads.map(async (t) => {
      const lastMsg = await db.get<Row>(
        'select body, direction, occurred_at from inbox_messages where thread_id = ? order by occurred_at desc limit 1',
        [str(t, 'id')],
      );
      const count = await db.get<{ count: number }>(
        'select count(*) as count from inbox_messages where thread_id = ?',
        [str(t, 'id')],
      );
      return {
        id: str(t, 'id'),
        subject: str(t, 'subject'),
        companyId: t.company_id ? str(t, 'company_id') : null,
        applicationId: t.application_id ? str(t, 'application_id') : null,
        contactId: t.contact_id ? str(t, 'contact_id') : null,
        messageCount: Number(count?.count ?? 0),
        lastSnippet: lastMsg ? str(lastMsg, 'body').slice(0, 140) : '',
        lastDirection: lastMsg ? str(lastMsg, 'direction') : '',
        updatedAt: str(t, 'updated_at'),
      };
    }),
  );

  const filtered = q
    ? enriched.filter((t) =>
        `${t.subject} ${t.lastSnippet}`.toLowerCase().includes(q),
      )
    : enriched;

  return c.json({ data: filtered });
});

inboxRoutes.get('/threads/:threadId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const threadId = c.req.param('threadId');
  const thread = await db.get<Row>(
    'select * from inbox_threads where id = ? and user_id = ?',
    [threadId, userId],
  );
  if (!thread)
    throw new HttpError(404, 'not_found', 'Conversation thread not found.');

  const messages = await db.all<Row>(
    'select * from inbox_messages where thread_id = ? and user_id = ? order by occurred_at asc',
    [threadId, userId],
  );
  return c.json({
    data: {
      id: str(thread, 'id'),
      subject: str(thread, 'subject'),
      companyId: thread.company_id ? str(thread, 'company_id') : null,
      applicationId: thread.application_id
        ? str(thread, 'application_id')
        : null,
      contactId: thread.contact_id ? str(thread, 'contact_id') : null,
      updatedAt: str(thread, 'updated_at'),
      messages: messages.map((m) => ({
        id: str(m, 'id'),
        direction: str(m, 'direction'),
        body: str(m, 'body'),
        occurredAt: str(m, 'occurred_at'),
        createdAt: str(m, 'created_at'),
      })),
    },
  });
});

inboxRoutes.post('/messages/log', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = loggedMessageSchema.parse(await c.req.json());
  const stamp = now();

  let threadId = input.threadId;
  if (threadId) {
    const existing = await db.get(
      'select id from inbox_threads where id = ? and user_id = ?',
      [threadId, userId],
    );
    if (!existing) throw new HttpError(404, 'not_found', 'Thread not found.');
    await db.run('update inbox_threads set updated_at = ? where id = ?', [
      stamp,
      threadId,
    ]);
  } else {
    threadId = id();
    await db.run(
      `insert into inbox_threads (id, user_id, subject, company_id, application_id, contact_id, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        threadId,
        userId,
        input.subject,
        input.companyId,
        input.applicationId,
        input.contactId,
        stamp,
        stamp,
      ],
    );
  }

  const msgId = id();
  await db.run(
    `insert into inbox_messages (id, thread_id, user_id, direction, body, occurred_at, created_at)
     values (?, ?, ?, ?, ?, ?, ?)`,
    [
      msgId,
      threadId,
      userId,
      input.direction,
      input.body,
      input.occurredAt,
      stamp,
    ],
  );
  await recordActivity(
    db,
    userId,
    'inbox',
    `Logged correspondence: ${input.subject}`,
    `/app/inbox/threads/${threadId}`,
  );
  return c.json({ data: { threadId, messageId: msgId } }, 201);
});

inboxRoutes.get('/drafts', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from inbox_drafts where user_id = ? order by updated_at desc',
      [userId],
    );
  return c.json({
    data: rows.map((r) => ({
      id: str(r, 'id'),
      threadId: r.thread_id ? str(r, 'thread_id') : null,
      toLabel: str(r, 'to_label'),
      subject: str(r, 'subject'),
      body: str(r, 'body'),
      createdAt: str(r, 'created_at'),
      updatedAt: str(r, 'updated_at'),
    })),
  });
});

inboxRoutes.post('/drafts', async (c) => {
  const userId = requireUser(c);
  const input = draftSchema.parse(await c.req.json());
  const draftId = id();
  const stamp = now();
  await c.get('db').run(
    `insert into inbox_drafts (id, user_id, thread_id, to_label, subject, body, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      draftId,
      userId,
      input.threadId,
      input.toLabel,
      input.subject,
      input.body,
      stamp,
      stamp,
    ],
  );
  return c.json({ data: { id: draftId } }, 201);
});

inboxRoutes.patch('/drafts/:draftId', async (c) => {
  const userId = requireUser(c);
  const input = draftSchema.parse(await c.req.json());
  const result = await c
    .get('db')
    .run(
      'update inbox_drafts set to_label = ?, subject = ?, body = ?, thread_id = ?, updated_at = ? where id = ? and user_id = ?',
      [
        input.toLabel,
        input.subject,
        input.body,
        input.threadId,
        now(),
        c.req.param('draftId'),
        userId,
      ],
    );
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Draft not found.');
  return c.json({ data: { ok: true } });
});

inboxRoutes.delete('/drafts/:draftId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from inbox_drafts where id = ? and user_id = ?', [
      c.req.param('draftId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Draft not found.');
  return c.json({ data: { ok: true } });
});

inboxRoutes.post('/sync', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const encKey = c.get('encryptionKey');
  if (!encKey) {
    throw new HttpError(
      503,
      'encryption_unavailable',
      'Encryption key unavailable.',
    );
  }
  const token = await getValidGoogleToken(db, userId, encKey);
  const listRes = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/threads?maxResults=10',
    { headers: { authorization: `Bearer ${token}` } },
  );
  if (!listRes.ok) {
    throw new HttpError(
      502,
      'gmail_sync_failed',
      `Gmail API returned ${listRes.status}. Reconnect your Google Mailbox if tokens expired.`,
    );
  }
  const listJson = (await listRes.json()) as { threads?: { id: string }[] };
  let synced = 0;
  for (const item of (listJson.threads || []).slice(0, 8)) {
    const tRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(item.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    if (!tRes.ok) continue;
    const tJson = (await tRes.json()) as {
      id: string;
      messages?: {
        id: string;
        snippet?: string;
        internalDate?: string;
        labelIds?: string[];
        payload?: { headers?: { name: string; value: string }[] };
      }[];
    };
    const firstMsg = tJson.messages?.[0];
    const headers = firstMsg?.payload?.headers || [];
    const subject =
      headers.find((h) => h.name.toLowerCase() === 'subject')?.value ||
      'Gmail thread';
    const threadId = `gmail_${tJson.id}`;
    const stamp = now();
    await db.run(
      `insert into inbox_threads (id, user_id, subject, company_id, application_id, contact_id, created_at, updated_at)
       values (?, ?, ?, null, null, null, ?, ?)
       on conflict (id) do update set subject = excluded.subject, updated_at = excluded.updated_at`,
      [threadId, userId, subject.slice(0, 200), stamp, stamp],
    );
    for (const msg of tJson.messages || []) {
      const msgId = `gmsg_${msg.id}`;
      const existing = await db.get(
        'select id from inbox_messages where id = ?',
        [msgId],
      );
      if (existing) continue;
      const isSent = (msg.labelIds || []).includes('SENT');
      const occurredAt = msg.internalDate
        ? new Date(Number(msg.internalDate)).toISOString()
        : stamp;
      await db.run(
        `insert into inbox_messages (id, thread_id, user_id, direction, body, occurred_at, created_at)
         values (?, ?, ?, ?, ?, ?, ?)`,
        [
          msgId,
          threadId,
          userId,
          isSent ? 'outbound_logged' : 'inbound_logged',
          msg.snippet || '(No snippet)',
          occurredAt,
          stamp,
        ],
      );
      synced += 1;
    }
  }
  return c.json({ data: { syncedMessages: synced } });
});

inboxRoutes.post('/drafts/:draftId/send', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const draft = await db.get<Row>(
    'select * from inbox_drafts where id = ? and user_id = ?',
    [c.req.param('draftId'), userId],
  );
  if (!draft) throw new HttpError(404, 'not_found', 'Draft not found.');

  const oauthConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
  const connected = await db.get<Row>(
    "select id from connected_accounts where user_id = ? and provider = 'google_mail' and status = 'connected'",
    [userId],
  );
  const encKey = c.get('encryptionKey');
  if (!oauthConfigured || !connected || !encKey) {
    throw new HttpError(
      503,
      'email_provider_not_connected',
      'Live email sending requires Google OAuth credentials and a connected mailbox. Copy the draft or log correspondence once sent from your mail client.',
    );
  }
  const toAddr = str(draft, 'to_label').trim();
  if (!toAddr.includes('@')) {
    throw new HttpError(
      422,
      'invalid_recipient',
      'Enter a valid recipient email address on the draft.',
    );
  }

  const token = await getValidGoogleToken(db, userId, encKey);
  const rawMime = [
    `To: ${toAddr}`,
    `Subject: ${str(draft, 'subject') || '(No subject)'}`,
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    str(draft, 'body'),
  ].join('\r\n');
  const encoded = Buffer.from(rawMime, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const sendRes = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ raw: encoded }),
    },
  );
  if (!sendRes.ok) {
    throw new HttpError(
      502,
      'gmail_send_failed',
      `Gmail API rejected send (${sendRes.status}). Check your gmail.send scope and reconnect if needed.`,
    );
  }

  const stamp = now();
  const threadId = draft.thread_id ? str(draft, 'thread_id') : id();
  if (!draft.thread_id) {
    await db.run(
      'insert into inbox_threads (id, user_id, subject, company_id, application_id, contact_id, created_at, updated_at) values (?, ?, ?, null, null, null, ?, ?)',
      [threadId, userId, str(draft, 'subject') || 'Sent message', stamp, stamp],
    );
  }
  await db.run(
    'insert into inbox_messages (id, thread_id, user_id, direction, body, occurred_at, created_at) values (?, ?, ?, ?, ?, ?, ?)',
    [
      id(),
      threadId,
      userId,
      'outbound_logged',
      str(draft, 'body'),
      stamp,
      stamp,
    ],
  );
  await db.run('delete from inbox_drafts where id = ? and user_id = ?', [
    str(draft, 'id'),
    userId,
  ]);
  return c.json({ data: { sent: true, threadId } });
});

async function getValidGoogleToken(
  db: Db,
  userId: string,
  encKey: string,
): Promise<string> {
  const row = await db.get<Row>(
    "select * from connected_accounts where user_id = ? and provider = 'google_mail' and status = 'connected'",
    [userId],
  );
  if (!row?.token_ciphertext) {
    throw new HttpError(
      503,
      'email_provider_not_connected',
      'Connect your Google Mailbox in Settings → Connected Accounts first.',
    );
  }
  const parsed = JSON.parse(
    decryptSecret(str(row, 'token_ciphertext'), encKey),
  ) as {
    accessToken: string;
    refreshToken?: string;
    expiresAt?: number;
  };
  if (parsed.expiresAt && parsed.expiresAt > Date.now() + 60_000) {
    return parsed.accessToken;
  }
  if (
    !parsed.refreshToken ||
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET
  ) {
    return parsed.accessToken;
  }
  const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: parsed.refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!refreshRes.ok) return parsed.accessToken;
  const rJson = (await refreshRes.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!rJson.access_token) return parsed.accessToken;
  const nextCipher = encryptSecret(
    JSON.stringify({
      accessToken: rJson.access_token,
      refreshToken: parsed.refreshToken,
      expiresAt: Date.now() + (rJson.expires_in || 3600) * 1000,
    }),
    encKey,
  );
  await db.run(
    'update connected_accounts set token_ciphertext = ? where id = ?',
    [nextCipher, str(row, 'id')],
  );
  return rJson.access_token;
}

inboxRoutes.post('/assist', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const encKey = c.get('encryptionKey');
  const input = assistSchema.parse(await c.req.json());

  if (!encKey) {
    throw new HttpError(
      503,
      'encryption_unavailable',
      'Server ENCRYPTION_KEY is required for BYOK AI.',
    );
  }
  const chain = await resolveProviders(db, userId, encKey);
  if (chain.length === 0) {
    throw new HttpError(
      400,
      'ai_not_configured',
      'Configure a Gemini, Groq, or OpenRouter key in AI Settings to use the AI writing assistant.',
    );
  }
  const target = chain[0];
  const res = await completeChat({
    provider: target.provider,
    apiKey: target.apiKey,
    model: target.model,
    temperature: 0.4,
    messages: [
      {
        role: 'system',
        content:
          'You help draft clear, respectful professional correspondence. Return a concise subject line and body ready for review.',
      },
      {
        role: 'user',
        content: `${input.instruction}${input.context ? `\n\nContext:\n${input.context}` : ''}`,
      },
    ],
  });
  await db.run(
    'insert into ai_usage (id, user_id, provider, model, prompt_chars, completion_chars, created_at) values (?, ?, ?, ?, ?, ?, ?)',
    [
      id(),
      userId,
      target.provider,
      res.model,
      input.instruction.length + input.context.length,
      res.text.length,
      now(),
    ],
  );
  return c.json({
    data: { draftText: res.text, provider: target.provider, model: res.model },
  });
});
