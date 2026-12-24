import { interviewSchema, offerSchema } from '@opact/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { completeChat } from '../ai/providers';
import {
  type AppVariables,
  notify,
  recordActivity,
  requireUser,
} from '../auth';
import { id, now, num, type Row, str } from '../db';
import { HttpError } from '../http';
import { resolveProviders } from './ai';

export const interviewsRoutes = new Hono<{ Variables: AppVariables }>();
export const offersRoutes = new Hono<{ Variables: AppVariables }>();

const questionSchema = z.object({
  prompt: z.string().trim().min(1).max(1000),
  category: z
    .enum([
      'general',
      'behavioral',
      'technical',
      'role_specific',
      'questions_for_them',
    ])
    .default('general'),
  notes: z.string().trim().max(4000).default(''),
});

const practiceSchema = z.object({
  interviewId: z.string().nullable().default(null),
  question: z.string().trim().min(1).max(1000),
  answer: z.string().trim().min(1).max(8000),
  requestAiFeedback: z.boolean().default(false),
});

interviewsRoutes.get('/overview', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const nowIso = new Date().toISOString();
  const [upcoming, past, practiceCount, offersCount] = await Promise.all([
    db.all<Row>(
      'select * from interviews where user_id = ? and scheduled_at >= ? order by scheduled_at asc',
      [userId, nowIso],
    ),
    db.all<Row>(
      'select * from interviews where user_id = ? and scheduled_at < ? order by scheduled_at desc limit 5',
      [userId, nowIso],
    ),
    db.get<{ count: number }>(
      'select count(*) as count from interview_practice where user_id = ?',
      [userId],
    ),
    db.get<{ count: number }>(
      'select count(*) as count from job_offers where user_id = ?',
      [userId],
    ),
  ]);

  return c.json({
    data: {
      upcoming: upcoming.map(interviewOf),
      past: past.map(interviewOf),
      practiceCount: Number(practiceCount?.count ?? 0),
      offersCount: Number(offersCount?.count ?? 0),
    },
  });
});

interviewsRoutes.get('/', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from interviews where user_id = ? order by scheduled_at asc',
      [userId],
    );
  return c.json({ data: rows.map(interviewOf) });
});

interviewsRoutes.post('/', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = interviewSchema.parse(await c.req.json());
  const interviewId = id();
  await db.run(
    `insert into interviews (id, user_id, application_id, company_name, role_title, scheduled_at, duration_min, format, location, notes, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      interviewId,
      userId,
      input.applicationId,
      input.companyName,
      input.roleTitle,
      input.scheduledAt,
      input.durationMin,
      input.format,
      input.location,
      input.notes,
      now(),
    ],
  );
  await notify(
    db,
    userId,
    'interviews',
    `Interview scheduled: ${input.companyName}`,
    `${input.roleTitle} on ${input.scheduledAt.slice(0, 16).replace('T', ' ')}`,
    `/app/interviews/${interviewId}`,
    `interview:${interviewId}`,
  );
  await recordActivity(
    db,
    userId,
    'interview',
    `Scheduled ${input.format} interview with ${input.companyName}`,
    `/app/interviews/${interviewId}`,
  );
  return c.json({ data: { id: interviewId } }, 201);
});

interviewsRoutes.get('/practice', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from interview_practice where user_id = ? order by created_at desc',
      [userId],
    );
  return c.json({
    data: rows.map((r) => ({
      id: str(r, 'id'),
      interviewId: r.interview_id ? str(r, 'interview_id') : null,
      question: str(r, 'question'),
      answer: str(r, 'answer'),
      feedback: r.feedback ? str(r, 'feedback') : null,
      createdAt: str(r, 'created_at'),
    })),
  });
});

interviewsRoutes.post('/practice', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = practiceSchema.parse(await c.req.json());
  let feedback: string | null = null;

  if (input.requestAiFeedback) {
    const encKey = c.get('encryptionKey');
    if (!encKey) {
      throw new HttpError(
        503,
        'encryption_unavailable',
        'Encryption key unavailable for BYOK AI.',
      );
    }
    const chain = await resolveProviders(db, userId, encKey);
    if (chain.length === 0) {
      throw new HttpError(
        400,
        'ai_not_configured',
        'Configure a Gemini, Groq, or OpenRouter API key in AI Settings to request AI answer feedback.',
      );
    }
    const target = chain[0];
    const res = await completeChat({
      provider: target.provider,
      apiKey: target.apiKey,
      model: target.model,
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content:
            'You are a practical interview coach. Give concise, constructive feedback on structure (situation, action, measurable result), clarity, and one concrete way to strengthen the answer.',
        },
        {
          role: 'user',
          content: `Question: ${input.question}\n\nCandidate answer:\n${input.answer}`,
        },
      ],
    });
    feedback = res.text;
    await db.run(
      'insert into ai_usage (id, user_id, provider, model, prompt_chars, completion_chars, created_at) values (?, ?, ?, ?, ?, ?, ?)',
      [
        id(),
        userId,
        target.provider,
        res.model,
        input.question.length + input.answer.length,
        res.text.length,
        now(),
      ],
    );
  }

  const practiceId = id();
  await db.run(
    'insert into interview_practice (id, user_id, interview_id, question, answer, feedback, created_at) values (?, ?, ?, ?, ?, ?, ?)',
    [
      practiceId,
      userId,
      input.interviewId,
      input.question,
      input.answer,
      feedback,
      now(),
    ],
  );
  return c.json({ data: { id: practiceId, feedback } }, 201);
});

interviewsRoutes.get('/:interviewId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const ivId = c.req.param('interviewId');
  const row = await db.get<Row>(
    'select * from interviews where id = ? and user_id = ?',
    [ivId, userId],
  );
  if (!row) throw new HttpError(404, 'not_found', 'Interview not found.');
  const questions = await db.all<Row>(
    'select * from interview_questions where interview_id = ? and user_id = ? order by created_at asc',
    [ivId, userId],
  );
  return c.json({
    data: {
      ...interviewOf(row),
      questions: questions.map((q) => ({
        id: str(q, 'id'),
        prompt: str(q, 'prompt'),
        category: str(q, 'category'),
        notes: str(q, 'notes'),
        createdAt: str(q, 'created_at'),
      })),
    },
  });
});

interviewsRoutes.patch('/:interviewId', async (c) => {
  const userId = requireUser(c);
  const input = interviewSchema.parse(await c.req.json());
  const result = await c.get('db').run(
    `update interviews set application_id = ?, company_name = ?, role_title = ?, scheduled_at = ?, duration_min = ?, format = ?, location = ?, notes = ?
     where id = ? and user_id = ?`,
    [
      input.applicationId,
      input.companyName,
      input.roleTitle,
      input.scheduledAt,
      input.durationMin,
      input.format,
      input.location,
      input.notes,
      c.req.param('interviewId'),
      userId,
    ],
  );
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Interview not found.');
  return c.json({ data: { ok: true } });
});

interviewsRoutes.delete('/:interviewId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from interviews where id = ? and user_id = ?', [
      c.req.param('interviewId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Interview not found.');
  return c.json({ data: { ok: true } });
});

interviewsRoutes.post('/:interviewId/questions', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const ivId = c.req.param('interviewId');
  const iv = await db.get(
    'select id from interviews where id = ? and user_id = ?',
    [ivId, userId],
  );
  if (!iv) throw new HttpError(404, 'not_found', 'Interview not found.');
  const input = questionSchema.parse(await c.req.json());
  const qId = id();
  await db.run(
    'insert into interview_questions (id, interview_id, user_id, prompt, category, notes, created_at) values (?, ?, ?, ?, ?, ?, ?)',
    [qId, ivId, userId, input.prompt, input.category, input.notes, now()],
  );
  return c.json({ data: { id: qId } }, 201);
});

interviewsRoutes.delete('/:interviewId/questions/:questionId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run(
      'delete from interview_questions where id = ? and interview_id = ? and user_id = ?',
      [c.req.param('questionId'), c.req.param('interviewId'), userId],
    );
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Question not found.');
  return c.json({ data: { ok: true } });
});

offersRoutes.get('/', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from job_offers where user_id = ? order by created_at desc',
      [userId],
    );
  return c.json({ data: rows.map(offerOf) });
});

offersRoutes.get('/compare', async (c) => {
  const userId = requireUser(c);
  const ids = (c.req.query('ids') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from job_offers where user_id = ? order by created_at desc',
      [userId],
    );
  const items = rows.map(offerOf);
  return c.json({
    data:
      ids.length > 0 ? items.filter((item) => ids.includes(item.id)) : items,
  });
});

offersRoutes.post('/', async (c) => {
  const userId = requireUser(c);
  const input = offerSchema.parse(await c.req.json());
  const offerId = id();
  await c.get('db').run(
    `insert into job_offers (id, user_id, application_id, company_name, role_title, base_salary, currency, bonus, equity, benefits, location, arrangement, growth_notes, priorities_note, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      offerId,
      userId,
      input.applicationId,
      input.companyName,
      input.roleTitle,
      input.baseSalary,
      input.currency || 'USD',
      input.bonus,
      input.equity,
      input.benefits,
      input.location,
      input.arrangement,
      input.growthNotes,
      input.prioritiesNote,
      now(),
    ],
  );
  return c.json({ data: { id: offerId } }, 201);
});

offersRoutes.patch('/:offerId', async (c) => {
  const userId = requireUser(c);
  const input = offerSchema.parse(await c.req.json());
  const result = await c.get('db').run(
    `update job_offers set application_id = ?, company_name = ?, role_title = ?, base_salary = ?, currency = ?, bonus = ?, equity = ?, benefits = ?, location = ?, arrangement = ?, growth_notes = ?, priorities_note = ?
     where id = ? and user_id = ?`,
    [
      input.applicationId,
      input.companyName,
      input.roleTitle,
      input.baseSalary,
      input.currency || 'USD',
      input.bonus,
      input.equity,
      input.benefits,
      input.location,
      input.arrangement,
      input.growthNotes,
      input.prioritiesNote,
      c.req.param('offerId'),
      userId,
    ],
  );
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Offer not found.');
  return c.json({ data: { ok: true } });
});

offersRoutes.delete('/:offerId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from job_offers where id = ? and user_id = ?', [
      c.req.param('offerId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Offer not found.');
  return c.json({ data: { ok: true } });
});

function interviewOf(row: Row) {
  return {
    id: str(row, 'id'),
    applicationId: row.application_id ? str(row, 'application_id') : null,
    companyName: str(row, 'company_name'),
    roleTitle: str(row, 'role_title'),
    scheduledAt: str(row, 'scheduled_at'),
    durationMin: Number(row.duration_min) || 45,
    format: str(row, 'format'),
    location: str(row, 'location'),
    notes: str(row, 'notes'),
    createdAt: str(row, 'created_at'),
  };
}

function offerOf(row: Row) {
  return {
    id: str(row, 'id'),
    applicationId: row.application_id ? str(row, 'application_id') : null,
    companyName: str(row, 'company_name'),
    roleTitle: str(row, 'role_title'),
    baseSalary: num(row, 'base_salary'),
    currency: str(row, 'currency') || 'USD',
    bonus: str(row, 'bonus'),
    equity: str(row, 'equity'),
    benefits: str(row, 'benefits'),
    location: str(row, 'location'),
    arrangement: str(row, 'arrangement'),
    growthNotes: str(row, 'growth_notes'),
    prioritiesNote: str(row, 'priorities_note'),
    createdAt: str(row, 'created_at'),
  };
}
