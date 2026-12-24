import { aiKeySchema, aiMessageSchema } from '@opact/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  type ChatMessage,
  completeChat,
  defaultModel,
  listProviderModels,
  type ProviderId,
  validateProviderKey,
} from '../ai/providers';
import { type AppVariables, recordActivity, requireUser } from '../auth';
import { decryptSecret, encryptSecret, last4 } from '../crypto';
import { bool, type Db, id, now, type Row, str } from '../db';
import { clientIp, HttpError, rateLimit } from '../http';

export const aiRoutes = new Hono<{ Variables: AppVariables }>();

const aiPreferencesSchema = z.object({
  defaultProvider: z.enum(['gemini', 'groq', 'openrouter']).nullable(),
  fallbackProvider: z.enum(['gemini', 'groq', 'openrouter']).nullable(),
  temperature: z.number().min(0).max(1),
});

const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(160).default('New career conversation'),
});

const updateConversationSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  saved: z.boolean().optional(),
});

const PROVIDER_CATALOG: {
  id: ProviderId;
  name: string;
  defaultModel: string;
  models: string[];
  billingNote: string;
}[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    defaultModel: 'gemini-3.8-flash',
    models: ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-2.5-pro'],
    billingNote:
      'Billed directly to your Google AI Studio / Gemini API account.',
  },
  {
    id: 'groq',
    name: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    models: [
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'mixtral-8x7b-32768',
    ],
    billingNote: 'Billed directly to your GroqCloud console account.',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultModel: 'openai/gpt-4o-mini',
    models: [
      'openai/gpt-4o-mini',
      'anthropic/claude-3.5-sonnet',
      'google/gemini-2.0-flash-001',
    ],
    billingNote: 'Billed directly to your OpenRouter credit balance.',
  },
];

function normalizeModel(provider: ProviderId, model: string): string {
  const clean = model.trim().replace(/^models\//, '');
  if (
    provider === 'gemini' &&
    (!clean || clean === 'gemini-2.0-flash' || clean === 'gemini-2.0-flash-exp')
  ) {
    return 'gemini-3.8-flash';
  }
  return clean || defaultModel(provider);
}

aiRoutes.get('/providers', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const rows = await db.all<Row>(
    'select id, provider, key_last4, model, created_at, updated_at from ai_credentials where user_id = ?',
    [userId],
  );
  const byProvider = new Map(rows.map((r) => [str(r, 'provider'), r]));
  return c.json({
    data: {
      encryptionAvailable: Boolean(c.get('encryptionKey')),
      providers: PROVIDER_CATALOG.map((item) => {
        const stored = byProvider.get(item.id);
        return {
          ...item,
          configured: Boolean(stored),
          keyLast4: stored ? str(stored, 'key_last4') : null,
          selectedModel: stored
            ? normalizeModel(item.id, str(stored, 'model'))
            : item.defaultModel,
          updatedAt: stored ? str(stored, 'updated_at') : null,
        };
      }),
    },
  });
});

aiRoutes.patch('/providers/:provider', async (c) => {
  const userId = requireUser(c);
  const provider = c.req.param('provider') as ProviderId;
  if (!['gemini', 'groq', 'openrouter'].includes(provider)) {
    throw new HttpError(404, 'not_found', 'Unknown AI provider.');
  }
  const body = z
    .object({ model: z.string().trim().min(1).max(120) })
    .parse(await c.req.json());
  const model = normalizeModel(provider, body.model);
  const result = await c
    .get('db')
    .run(
      'update ai_credentials set model = ?, updated_at = ? where user_id = ? and provider = ?',
      [model, now(), userId, provider],
    );
  if (!result.changes) {
    throw new HttpError(404, 'not_configured', `Save a ${provider} key first.`);
  }
  return c.json({ data: { provider, model } });
});

aiRoutes.get('/providers/:provider/models', async (c) => {
  const userId = requireUser(c);
  const provider = c.req.param('provider') as ProviderId;
  if (!['gemini', 'groq', 'openrouter'].includes(provider)) {
    throw new HttpError(404, 'not_found', 'Unknown AI provider.');
  }
  const encKey = c.get('encryptionKey');
  const catalog = PROVIDER_CATALOG.find((p) => p.id === provider)?.models || [];
  if (!encKey) return c.json({ data: catalog });
  const row = await c
    .get('db')
    .get<Row>(
      'select key_ciphertext from ai_credentials where user_id = ? and provider = ?',
      [userId, provider],
    );
  if (!row) return c.json({ data: catalog });
  try {
    const apiKey = decryptSecret(str(row, 'key_ciphertext'), encKey);
    const live = await listProviderModels(provider, apiKey);
    return c.json({ data: live.length > 0 ? live : catalog });
  } catch {
    return c.json({ data: catalog });
  }
});

aiRoutes.post('/providers', async (c) => {
  const userId = requireUser(c);
  const encKey = c.get('encryptionKey');
  if (!encKey) {
    throw new HttpError(
      503,
      'encryption_unavailable',
      'ENCRYPTION_KEY is not configured on the server, so API keys cannot be stored safely.',
    );
  }
  const input = aiKeySchema.parse(await c.req.json());
  const db = c.get('db');
  const stamp = now();
  const cipher = encryptSecret(input.apiKey, encKey);
  const tail = last4(input.apiKey);

  await db.run(
    `insert into ai_credentials (id, user_id, provider, key_ciphertext, key_last4, model, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?)
     on conflict (user_id, provider) do update set key_ciphertext = excluded.key_ciphertext, key_last4 = excluded.key_last4, model = excluded.model, updated_at = excluded.updated_at`,
    [
      id(),
      userId,
      input.provider,
      cipher,
      tail,
      normalizeModel(input.provider, input.model),
      stamp,
      stamp,
    ],
  );
  const prefs = await db.get<Row>(
    'select default_provider from ai_preferences where user_id = ?',
    [userId],
  );
  if (!prefs?.default_provider) {
    await db.run(
      'update ai_preferences set default_provider = ? where user_id = ?',
      [input.provider, userId],
    );
  }
  await recordActivity(
    db,
    userId,
    'ai',
    `Configured ${input.provider} AI key (••••${tail})`,
    '/app/settings/ai',
  );
  return c.json({
    data: { provider: input.provider, keyLast4: tail, model: input.model },
  });
});

aiRoutes.post('/providers/:provider/test', async (c) => {
  const userId = requireUser(c);
  rateLimit(10, 5 * 60 * 1000, `ai-test:${userId}`);
  const provider = c.req.param('provider') as ProviderId;
  if (!['gemini', 'groq', 'openrouter'].includes(provider)) {
    throw new HttpError(404, 'not_found', 'Unknown AI provider.');
  }
  const encKey = c.get('encryptionKey');
  if (!encKey) {
    throw new HttpError(
      503,
      'encryption_unavailable',
      'Encryption key is not configured.',
    );
  }
  const row = await c
    .get('db')
    .get<Row>(
      'select key_ciphertext from ai_credentials where user_id = ? and provider = ?',
      [userId, provider],
    );
  if (!row)
    throw new HttpError(404, 'not_configured', `Save a ${provider} key first.`);
  const apiKey = decryptSecret(str(row, 'key_ciphertext'), encKey);
  const result = await validateProviderKey(provider, apiKey);
  return c.json({ data: result });
});

aiRoutes.delete('/providers/:provider', async (c) => {
  const userId = requireUser(c);
  const provider = c.req.param('provider');
  await c
    .get('db')
    .run('delete from ai_credentials where user_id = ? and provider = ?', [
      userId,
      provider,
    ]);
  await c
    .get('db')
    .run(
      'update ai_preferences set default_provider = case when default_provider = ? then null else default_provider end, fallback_provider = case when fallback_provider = ? then null else fallback_provider end where user_id = ?',
      [provider, provider, userId],
    );
  return c.json({ data: { ok: true } });
});

aiRoutes.get('/preferences', async (c) => {
  const userId = requireUser(c);
  const row = await c
    .get('db')
    .get<Row>('select * from ai_preferences where user_id = ?', [userId]);
  return c.json({
    data: {
      defaultProvider: row?.default_provider
        ? str(row, 'default_provider')
        : null,
      fallbackProvider: row?.fallback_provider
        ? str(row, 'fallback_provider')
        : null,
      temperature: row?.temperature != null ? Number(row.temperature) : 0.4,
    },
  });
});

aiRoutes.put('/preferences', async (c) => {
  const userId = requireUser(c);
  const input = aiPreferencesSchema.parse(await c.req.json());
  await c.get('db').run(
    `insert into ai_preferences (user_id, default_provider, fallback_provider, temperature)
     values (?, ?, ?, ?)
     on conflict (user_id) do update set default_provider = excluded.default_provider, fallback_provider = excluded.fallback_provider, temperature = excluded.temperature`,
    [userId, input.defaultProvider, input.fallbackProvider, input.temperature],
  );
  return c.json({ data: { ok: true } });
});

aiRoutes.get('/usage', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from ai_usage where user_id = ? order by created_at desc limit 50',
      [userId],
    );
  const totals = rows.reduce<{
    promptChars: number;
    completionChars: number;
    requests: number;
  }>(
    (acc, r) => {
      acc.promptChars += Number(r.prompt_chars) || 0;
      acc.completionChars += Number(r.completion_chars) || 0;
      return acc;
    },
    { promptChars: 0, completionChars: 0, requests: rows.length },
  );
  return c.json({
    data: {
      totals,
      records: rows.map((r) => ({
        id: str(r, 'id'),
        provider: str(r, 'provider'),
        model: str(r, 'model'),
        promptChars: Number(r.prompt_chars) || 0,
        completionChars: Number(r.completion_chars) || 0,
        createdAt: str(r, 'created_at'),
      })),
    },
  });
});

aiRoutes.get('/conversations', async (c) => {
  const userId = requireUser(c);
  const savedOnly = c.req.query('saved') === '1';
  const rows = await c
    .get('db')
    .all<Row>(
      `select * from ai_conversations where user_id = ? ${savedOnly ? 'and saved = 1' : ''} order by updated_at desc`,
      [userId],
    );
  return c.json({
    data: rows.map((r) => ({
      id: str(r, 'id'),
      title: str(r, 'title'),
      saved: bool(r, 'saved'),
      createdAt: str(r, 'created_at'),
      updatedAt: str(r, 'updated_at'),
    })),
  });
});

aiRoutes.post('/conversations', async (c) => {
  const userId = requireUser(c);
  const input = createConversationSchema.parse(await c.req.json());
  const convId = id();
  const stamp = now();
  await c
    .get('db')
    .run(
      'insert into ai_conversations (id, user_id, title, saved, created_at, updated_at) values (?, ?, ?, 0, ?, ?)',
      [convId, userId, input.title, stamp, stamp],
    );
  return c.json(
    {
      data: {
        id: convId,
        title: input.title,
        saved: false,
        createdAt: stamp,
        updatedAt: stamp,
      },
    },
    201,
  );
});

aiRoutes.get('/conversations/:conversationId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const convId = c.req.param('conversationId');
  const conv = await db.get<Row>(
    'select * from ai_conversations where id = ? and user_id = ?',
    [convId, userId],
  );
  if (!conv) throw new HttpError(404, 'not_found', 'Conversation not found.');
  const messages = await db.all<Row>(
    'select * from ai_messages where conversation_id = ? and user_id = ? order by created_at asc',
    [convId, userId],
  );
  return c.json({
    data: {
      id: str(conv, 'id'),
      title: str(conv, 'title'),
      saved: bool(conv, 'saved'),
      createdAt: str(conv, 'created_at'),
      updatedAt: str(conv, 'updated_at'),
      messages: messages.map((m) => ({
        id: str(m, 'id'),
        role: str(m, 'role'),
        content: str(m, 'content'),
        purpose: str(m, 'purpose'),
        incomplete: bool(m, 'incomplete'),
        createdAt: str(m, 'created_at'),
      })),
    },
  });
});

aiRoutes.patch('/conversations/:conversationId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const convId = c.req.param('conversationId');
  const conv = await db.get<Row>(
    'select * from ai_conversations where id = ? and user_id = ?',
    [convId, userId],
  );
  if (!conv) throw new HttpError(404, 'not_found', 'Conversation not found.');
  const input = updateConversationSchema.parse(await c.req.json());
  const nextTitle = input.title ?? str(conv, 'title');
  const nextSaved =
    input.saved === undefined
      ? bool(conv, 'saved')
        ? 1
        : 0
      : input.saved
        ? 1
        : 0;
  await db.run(
    'update ai_conversations set title = ?, saved = ?, updated_at = ? where id = ? and user_id = ?',
    [nextTitle, nextSaved, now(), convId, userId],
  );
  return c.json({ data: { ok: true } });
});

aiRoutes.delete('/conversations/:conversationId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from ai_conversations where id = ? and user_id = ?', [
      c.req.param('conversationId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Conversation not found.');
  return c.json({ data: { ok: true } });
});

aiRoutes.post('/conversations/:conversationId/messages', async (c) => {
  const userId = requireUser(c);
  rateLimit(25, 5 * 60 * 1000, `ai-chat:${userId}:${clientIp(c)}`);
  const db = c.get('db');
  const encKey = c.get('encryptionKey');
  const convId = c.req.param('conversationId');
  const conv = await db.get<Row>(
    'select * from ai_conversations where id = ? and user_id = ?',
    [convId, userId],
  );
  if (!conv) throw new HttpError(404, 'not_found', 'Conversation not found.');

  const input = aiMessageSchema.parse(await c.req.json());
  if (!encKey) {
    throw new HttpError(
      503,
      'encryption_unavailable',
      'Server ENCRYPTION_KEY is required to decrypt AI provider keys.',
    );
  }

  const providerChain = await resolveProviders(db, userId, encKey);
  if (providerChain.length === 0) {
    throw new HttpError(
      400,
      'ai_not_configured',
      'Add a Gemini, Groq, or OpenRouter API key in AI Settings before sending assistant prompts.',
    );
  }

  const stamp = now();
  const userMsgId = id();
  await db.run(
    'insert into ai_messages (id, conversation_id, user_id, role, content, purpose, incomplete, created_at) values (?, ?, ?, ?, ?, ?, 0, ?)',
    [userMsgId, convId, userId, 'user', input.content, input.purpose, stamp],
  );

  if (str(conv, 'title') === 'New career conversation') {
    await db.run(
      'update ai_conversations set title = ?, updated_at = ? where id = ?',
      [input.content.slice(0, 72), stamp, convId],
    );
  }

  const contextBlock = await buildRelevantContext(db, userId, input);
  const historyRows = await db.all<Row>(
    'select role, content from ai_messages where conversation_id = ? and user_id = ? order by created_at asc limit 14',
    [convId, userId],
  );

  const systemPrompt = [
    'You are OPACT, an unrestricted, insightful career and professional operating system assistant.',
    'You have full access to the user workspace snapshot below (profile, skills, experience, education, projects, goals, opportunities, applications, contacts, interviews, offers, and CV).',
    'Help freely with any question: career strategy, job matching, CV tailoring, company research, networking outreach, interview coaching, offer evaluation, or skill roadmaps.',
    'Ground facts in the workspace data when referencing the user, and clearly distinguish real user records from sample catalog entries.',
    contextBlock ? `\nFull User Workspace Context:\n${contextBlock}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    ...historyRows.map((m) => ({
      role: (str(m, 'role') === 'assistant' ? 'assistant' : 'user') as
        | 'user'
        | 'assistant',
      content: str(m, 'content'),
    })),
  ];

  const prefs = await db.get<Row>(
    'select temperature from ai_preferences where user_id = ?',
    [userId],
  );
  const temperature =
    prefs?.temperature != null ? Number(prefs.temperature) : 0.4;
  const wantsStream = c.req.header('accept')?.includes('text/event-stream');

  if (wantsStream) {
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        const sendEvent = (event: string, payload: unknown) => {
          controller.enqueue(
            encoder.encode(
              `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`,
            ),
          );
        };
        try {
          const result = await executeWithFallback(
            providerChain,
            messages,
            temperature,
            (token) => {
              sendEvent('token', { token });
            },
          );
          const replyId = id();
          const replyStamp = now();
          await db.run(
            'insert into ai_messages (id, conversation_id, user_id, role, content, purpose, incomplete, created_at) values (?, ?, ?, ?, ?, ?, 0, ?)',
            [
              replyId,
              convId,
              userId,
              'assistant',
              result.text,
              input.purpose,
              replyStamp,
            ],
          );
          await db.run(
            'update ai_conversations set updated_at = ? where id = ?',
            [replyStamp, convId],
          );
          await db.run(
            'insert into ai_usage (id, user_id, provider, model, prompt_chars, completion_chars, created_at) values (?, ?, ?, ?, ?, ?, ?)',
            [
              id(),
              userId,
              result.provider,
              result.model,
              systemPrompt.length + input.content.length,
              result.text.length,
              replyStamp,
            ],
          );
          sendEvent('done', {
            messageId: replyId,
            provider: result.provider,
            model: result.model,
          });
        } catch (err) {
          sendEvent('error', {
            message: err instanceof Error ? err.message : 'AI request failed.',
          });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache',
      },
    });
  }

  const result = await executeWithFallback(
    providerChain,
    messages,
    temperature,
  );
  const replyId = id();
  const replyStamp = now();
  await db.run(
    'insert into ai_messages (id, conversation_id, user_id, role, content, purpose, incomplete, created_at) values (?, ?, ?, ?, ?, ?, 0, ?)',
    [
      replyId,
      convId,
      userId,
      'assistant',
      result.text,
      input.purpose,
      replyStamp,
    ],
  );
  await db.run('update ai_conversations set updated_at = ? where id = ?', [
    replyStamp,
    convId,
  ]);
  await db.run(
    'insert into ai_usage (id, user_id, provider, model, prompt_chars, completion_chars, created_at) values (?, ?, ?, ?, ?, ?, ?)',
    [
      id(),
      userId,
      result.provider,
      result.model,
      systemPrompt.length + input.content.length,
      result.text.length,
      replyStamp,
    ],
  );

  return c.json({
    data: {
      id: replyId,
      role: 'assistant',
      content: result.text,
      purpose: input.purpose,
      provider: result.provider,
      model: result.model,
      createdAt: replyStamp,
    },
  });
});

export async function resolveProviders(db: Db, userId: string, encKey: string) {
  const [creds, prefs] = await Promise.all([
    db.all<Row>(
      'select provider, key_ciphertext, model from ai_credentials where user_id = ?',
      [userId],
    ),
    db.get<Row>(
      'select default_provider, fallback_provider from ai_preferences where user_id = ?',
      [userId],
    ),
  ]);
  const map = new Map(creds.map((r) => [str(r, 'provider') as ProviderId, r]));
  const ordered: ProviderId[] = [];
  if (
    prefs?.default_provider &&
    map.has(str(prefs, 'default_provider') as ProviderId)
  ) {
    ordered.push(str(prefs, 'default_provider') as ProviderId);
  }
  if (
    prefs?.fallback_provider &&
    map.has(str(prefs, 'fallback_provider') as ProviderId)
  ) {
    const fb = str(prefs, 'fallback_provider') as ProviderId;
    if (!ordered.includes(fb)) ordered.push(fb);
  }
  for (const key of map.keys()) {
    if (!ordered.includes(key)) ordered.push(key);
  }
  return ordered.map((provider) => {
    const row = map.get(provider)!;
    return {
      provider,
      apiKey: decryptSecret(str(row, 'key_ciphertext'), encKey),
      model: normalizeModel(provider, str(row, 'model')),
    };
  });
}

async function executeWithFallback(
  chain: { provider: ProviderId; apiKey: string; model: string }[],
  messages: ChatMessage[],
  temperature: number,
  onToken?: (token: string) => void,
) {
  let lastErr: unknown = null;
  for (const target of chain) {
    try {
      const res = await completeChat({
        provider: target.provider,
        apiKey: target.apiKey,
        model: target.model,
        messages,
        temperature,
        onToken,
      });
      return { ...res, provider: target.provider };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error('All configured AI providers failed.');
}

async function buildRelevantContext(
  db: Db,
  userId: string,
  input: {
    purpose?: string;
    jobId?: string | null;
    companyId?: string | null;
    fileId?: string | null;
  },
): Promise<string> {
  const consents = await db.get<Row>(
    'select * from user_consents where user_id = ?',
    [userId],
  );
  const parts: string[] = [];

  const allowProfile = consents ? bool(consents, 'ai_profile') : true;
  const allowCv = consents ? bool(consents, 'ai_cv') : true;
  const allowApps = consents ? bool(consents, 'ai_applications') : true;

  if (allowProfile) {
    const [profile, skills, exps, edu, projects, certs, goals, prefs] =
      await Promise.all([
        db.get<Row>(
          'select full_name, headline, location, summary, website from profiles where user_id = ?',
          [userId],
        ),
        db.all<Row>(
          'select name, level from skills where user_id = ? limit 30',
          [userId],
        ),
        db.all<Row>(
          'select title, organization, start_date, end_date, is_current, description from experiences where user_id = ? order by sort_order asc limit 10',
          [userId],
        ),
        db.all<Row>(
          'select school, credential, field, start_date, end_date from education where user_id = ? order by sort_order asc limit 6',
          [userId],
        ),
        db.all<Row>(
          'select name, role, description from projects where user_id = ? order by sort_order asc limit 8',
          [userId],
        ),
        db.all<Row>(
          'select name, issuer, issued_on from certifications where user_id = ? limit 8',
          [userId],
        ),
        db.all<Row>(
          'select title, target_role, status from career_goals where user_id = ? limit 8',
          [userId],
        ),
        db.get<Row>('select * from career_preferences where user_id = ?', [
          userId,
        ]),
      ]);
    if (profile) {
      parts.push(
        `Profile: ${str(profile, 'full_name')} | ${str(profile, 'headline')} | ${str(profile, 'location')} | ${str(profile, 'website')}\nSummary: ${str(profile, 'summary').slice(0, 700)}`,
      );
    }
    if (skills.length) {
      parts.push(
        `Skills: ${skills.map((s) => `${str(s, 'name')} (${Number(s.level) || 3}/5)`).join(', ')}`,
      );
    }
    if (exps.length) {
      parts.push(
        `Experience:\n${exps.map((e) => `- ${str(e, 'title')} @ ${str(e, 'organization')} (${str(e, 'start_date')}–${Number(e.is_current) === 1 ? 'Present' : str(e, 'end_date')}): ${str(e, 'description').slice(0, 220)}`).join('\n')}`,
      );
    }
    if (edu.length) {
      parts.push(
        `Education: ${edu.map((e) => `${str(e, 'credential')} ${str(e, 'field')} @ ${str(e, 'school')}`).join('; ')}`,
      );
    }
    if (projects.length) {
      parts.push(
        `Projects: ${projects.map((p) => `${str(p, 'name')} (${str(p, 'role')}): ${str(p, 'description').slice(0, 140)}`).join('; ')}`,
      );
    }
    if (certs.length) {
      parts.push(
        `Certifications: ${certs.map((c) => `${str(c, 'name')} (${str(c, 'issuer')})`).join('; ')}`,
      );
    }
    if (goals.length) {
      parts.push(
        `Career Goals: ${goals.map((g) => `${str(g, 'title')} [${str(g, 'status')}]`).join('; ')}`,
      );
    }
    if (prefs) {
      parts.push(
        `Preferences: Roles=${str(prefs, 'desired_roles')}, Industries=${str(prefs, 'industries')}, Locations=${str(prefs, 'locations')}, Arrangements=${str(prefs, 'arrangements')}`,
      );
    }
  }

  if (allowCv) {
    const file = input.fileId
      ? await db.get<Row>(
          'select name, extracted_text from files where id = ? and user_id = ?',
          [input.fileId, userId],
        )
      : await db.get<Row>(
          'select name, extracted_text from files where user_id = ? and extracted_text is not null order by created_at desc limit 1',
          [userId],
        );
    if (file && str(file, 'extracted_text')) {
      parts.push(
        `Latest Document (${str(file, 'name')}):\n${str(file, 'extracted_text').slice(0, 3000)}`,
      );
    }
  }

  if (allowApps) {
    const [apps, interviews, offers, contacts, followUps, savedJobs] =
      await Promise.all([
        db.all<Row>(
          'select company_name, role_title, status, deadline, next_action from applications where user_id = ? order by updated_at desc limit 10',
          [userId],
        ),
        db.all<Row>(
          'select company_name, role_title, scheduled_at, format from interviews where user_id = ? order by scheduled_at asc limit 6',
          [userId],
        ),
        db.all<Row>(
          'select company_name, role_title, base_salary, currency, arrangement from job_offers where user_id = ? limit 6',
          [userId],
        ),
        db.all<Row>(
          'select full_name, title, company_name, warmth from contacts where user_id = ? order by updated_at desc limit 12',
          [userId],
        ),
        db.all<Row>(
          "select f.due_on, f.note, c.full_name from follow_ups f join contacts c on c.id = f.contact_id where f.user_id = ? and f.status = 'open' limit 6",
          [userId],
        ),
        db.all<Row>(
          `select j.title, c.name as company_name, j.location, j.arrangement
           from saved_jobs s join jobs j on j.id = s.job_id left join companies c on c.id = j.company_id
           where s.user_id = ? limit 8`,
          [userId],
        ),
      ]);
    if (apps.length) {
      parts.push(
        `Applications: ${apps.map((a) => `${str(a, 'role_title')} @ ${str(a, 'company_name')} [${str(a, 'status')}]`).join('; ')}`,
      );
    }
    if (savedJobs.length) {
      parts.push(
        `Saved Jobs: ${savedJobs.map((j) => `${str(j, 'title')} @ ${str(j, 'company_name')} (${str(j, 'location')})`).join('; ')}`,
      );
    }
    if (interviews.length) {
      parts.push(
        `Interviews: ${interviews.map((i) => `${str(i, 'role_title')} @ ${str(i, 'company_name')} on ${str(i, 'scheduled_at')}`).join('; ')}`,
      );
    }
    if (offers.length) {
      parts.push(
        `Offers: ${offers.map((o) => `${str(o, 'role_title')} @ ${str(o, 'company_name')} (${o.base_salary ?? 'unpublished'} ${str(o, 'currency')})`).join('; ')}`,
      );
    }
    if (contacts.length) {
      parts.push(
        `Network Contacts: ${contacts.map((c) => `${str(c, 'full_name')} (${str(c, 'title')} @ ${str(c, 'company_name')}, ${str(c, 'warmth')})`).join('; ')}`,
      );
    }
    if (followUps.length) {
      parts.push(
        `Open Follow-ups: ${followUps.map((f) => `${str(f, 'full_name')} due ${str(f, 'due_on')}: ${str(f, 'note')}`).join('; ')}`,
      );
    }
  }

  if (input.jobId) {
    const job = await db.get<Row>(
      `select j.*, c.name as company_name from jobs j left join companies c on c.id = j.company_id
       where j.id = ? and (j.origin in ('sample', 'live_api') or j.created_by = ?)`,
      [input.jobId, userId],
    );
    if (job) {
      parts.push(
        `Focused Job: ${str(job, 'title')} at ${str(job, 'company_name')} (${str(job, 'location')})\nRequirements: ${str(job, 'requirements').slice(0, 1200)}`,
      );
    }
  }

  if (input.companyId) {
    const company = await db.get<Row>(
      `select * from companies where id = ? and (origin in ('sample', 'live_api') or created_by = ?)`,
      [input.companyId, userId],
    );
    if (company) {
      parts.push(
        `Focused Company: ${str(company, 'name')} (${str(company, 'industry')}, HQ ${str(company, 'headquarters')})\n${str(company, 'description').slice(0, 800)}`,
      );
    }
  }

  return parts.join('\n\n');
}
