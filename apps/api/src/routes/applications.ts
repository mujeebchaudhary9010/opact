import {
  applicationSchema,
  applicationStatuses,
  applicationStatusSchema,
} from '@opact/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  type AppVariables,
  notify,
  recordActivity,
  requireUser,
} from '../auth';
import { bool, id, now, type Row, str } from '../db';
import { HttpError } from '../http';

export const applicationsRoutes = new Hono<{ Variables: AppVariables }>();

const prepSchema = z.object({
  resumeReady: z.boolean().default(false),
  stories: z.string().trim().max(8000).default(''),
  questions: z.string().trim().max(8000).default(''),
});

const attachDocSchema = z.object({
  fileId: z.string().min(1),
  label: z.string().trim().max(120).default(''),
});

applicationsRoutes.get('/', async (c) => {
  const userId = requireUser(c);
  const status = (c.req.query('status') || '').trim();
  const q = (c.req.query('q') || '').trim().toLowerCase();
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from applications where user_id = ? order by updated_at desc',
      [userId],
    );
  let items = rows.map(applicationOf);
  if (status) items = items.filter((item) => item.status === status);
  if (q) {
    items = items.filter((item) =>
      [item.companyName, item.roleTitle, item.location, item.notes]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }
  return c.json({ data: items });
});

applicationsRoutes.get('/analytics', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [apps, events] = await Promise.all([
    db.all<Row>('select * from applications where user_id = ?', [userId]),
    db.all<Row>(
      'select * from application_events where user_id = ? order by created_at desc limit 50',
      [userId],
    ),
  ]);

  const byStatus: Record<string, number> = {};
  for (const s of applicationStatuses) byStatus[s] = 0;
  for (const row of apps) {
    const status = str(row, 'status');
    byStatus[status] = (byStatus[status] ?? 0) + 1;
  }

  const total = apps.length;
  const interviewsOrOffer = (byStatus.interview ?? 0) + (byStatus.offer ?? 0);
  const submitted =
    total - (byStatus.interested ?? 0) - (byStatus.preparing ?? 0);

  return c.json({
    data: {
      total,
      submitted,
      activeCount: total - (byStatus.rejected ?? 0),
      interviewRate:
        submitted > 0 ? Math.round((interviewsOrOffer / submitted) * 100) : 0,
      byStatus: applicationStatuses.map((stage) => ({
        stage,
        count: byStatus[stage] ?? 0,
      })),
      recentEvents: events.map(eventOf),
    },
  });
});

applicationsRoutes.get('/calendar', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [apps, interviews] = await Promise.all([
    db.all<Row>(
      "select * from applications where user_id = ? and deadline != '' order by deadline asc",
      [userId],
    ),
    db.all<Row>(
      'select * from interviews where user_id = ? order by scheduled_at asc',
      [userId],
    ),
  ]);
  const events = [
    ...apps.map((a) => ({
      id: `app:${str(a, 'id')}`,
      kind: 'deadline',
      date: str(a, 'deadline'),
      title: `Deadline: ${str(a, 'role_title')} — ${str(a, 'company_name')}`,
      status: str(a, 'status'),
      href: `/app/applications/${str(a, 'id')}`,
    })),
    ...interviews.map((iv) => ({
      id: `iv:${str(iv, 'id')}`,
      kind: 'interview',
      date: str(iv, 'scheduled_at'),
      title: `Interview: ${str(iv, 'role_title')} — ${str(iv, 'company_name')}`,
      status: str(iv, 'format'),
      href: `/app/interviews/${str(iv, 'id')}`,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  return c.json({ data: events });
});

applicationsRoutes.post('/', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = applicationSchema.parse(await c.req.json());
  const appId = id();
  const stamp = now();
  await db.run(
    `insert into applications (id, user_id, job_id, company_name, role_title, location, status, notes, deadline, next_action, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      appId,
      userId,
      input.jobId,
      input.companyName,
      input.roleTitle,
      input.location,
      input.status,
      input.notes,
      input.deadline,
      input.nextAction,
      stamp,
      stamp,
    ],
  );
  await db.run(
    `insert into application_events (id, application_id, user_id, kind, from_status, to_status, note, created_at)
     values (?, ?, ?, 'created', null, ?, ?, ?)`,
    [id(), appId, userId, input.status, 'Application created', stamp],
  );
  await recordActivity(
    db,
    userId,
    'application',
    `Created application for ${input.roleTitle} at ${input.companyName}`,
    `/app/applications/${appId}`,
  );
  return c.json({ data: { id: appId } }, 201);
});

applicationsRoutes.get('/:applicationId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const appId = c.req.param('applicationId');
  const row = await db.get<Row>(
    'select * from applications where id = ? and user_id = ?',
    [appId, userId],
  );
  if (!row) throw new HttpError(404, 'not_found', 'Application not found.');

  const [events, docs, prep, interviews] = await Promise.all([
    db.all<Row>(
      'select * from application_events where application_id = ? and user_id = ? order by created_at desc',
      [appId, userId],
    ),
    db.all<Row>(
      `select d.*, f.name as file_name, f.mime as file_mime, f.size as file_size
       from application_documents d join files f on f.id = d.file_id
       where d.application_id = ? and d.user_id = ?
       order by d.created_at desc`,
      [appId, userId],
    ),
    db.get<Row>('select * from application_prep where application_id = ?', [
      appId,
    ]),
    db.all<Row>(
      'select * from interviews where application_id = ? and user_id = ? order by scheduled_at asc',
      [appId, userId],
    ),
  ]);

  return c.json({
    data: {
      ...applicationOf(row),
      events: events.map(eventOf),
      documents: docs.map((d) => ({
        id: str(d, 'id'),
        fileId: str(d, 'file_id'),
        label: str(d, 'label'),
        fileName: str(d, 'file_name'),
        mime: str(d, 'file_mime'),
        size: Number(d.file_size) || 0,
        createdAt: str(d, 'created_at'),
      })),
      prep: prep
        ? {
            resumeReady: bool(prep, 'resume_ready'),
            stories: str(prep, 'stories'),
            questions: str(prep, 'questions'),
            updatedAt: str(prep, 'updated_at'),
          }
        : { resumeReady: false, stories: '', questions: '', updatedAt: '' },
      interviews: interviews.map((iv) => ({
        id: str(iv, 'id'),
        scheduledAt: str(iv, 'scheduled_at'),
        format: str(iv, 'format'),
        location: str(iv, 'location'),
      })),
    },
  });
});

applicationsRoutes.patch('/:applicationId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const appId = c.req.param('applicationId');
  const existing = await db.get<Row>(
    'select * from applications where id = ? and user_id = ?',
    [appId, userId],
  );
  if (!existing)
    throw new HttpError(404, 'not_found', 'Application not found.');
  const input = applicationSchema.parse(await c.req.json());
  const stamp = now();
  const prevStatus = str(existing, 'status');

  await db.run(
    `update applications set job_id = ?, company_name = ?, role_title = ?, location = ?, status = ?, notes = ?, deadline = ?, next_action = ?, updated_at = ?
     where id = ? and user_id = ?`,
    [
      input.jobId,
      input.companyName,
      input.roleTitle,
      input.location,
      input.status,
      input.notes,
      input.deadline,
      input.nextAction,
      stamp,
      appId,
      userId,
    ],
  );
  if (prevStatus !== input.status) {
    await db.run(
      `insert into application_events (id, application_id, user_id, kind, from_status, to_status, note, created_at)
       values (?, ?, ?, 'status_changed', ?, ?, ?, ?)`,
      [id(), appId, userId, prevStatus, input.status, '', stamp],
    );
  }
  return c.json({ data: { ok: true } });
});

applicationsRoutes.patch('/:applicationId/status', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const appId = c.req.param('applicationId');
  const existing = await db.get<Row>(
    'select * from applications where id = ? and user_id = ?',
    [appId, userId],
  );
  if (!existing)
    throw new HttpError(404, 'not_found', 'Application not found.');

  const input = applicationStatusSchema.parse(await c.req.json());
  const prevStatus = str(existing, 'status');
  const stamp = now();
  await db.run(
    'update applications set status = ?, updated_at = ? where id = ? and user_id = ?',
    [input.status, stamp, appId, userId],
  );
  await db.run(
    `insert into application_events (id, application_id, user_id, kind, from_status, to_status, note, created_at)
     values (?, ?, ?, 'status_changed', ?, ?, ?, ?)`,
    [id(), appId, userId, prevStatus, input.status, input.note, stamp],
  );
  await recordActivity(
    db,
    userId,
    'application',
    `Moved ${str(existing, 'role_title')} (${str(existing, 'company_name')}) to ${input.status}`,
    `/app/applications/${appId}`,
  );
  if (input.status === 'interview' || input.status === 'offer') {
    await notify(
      db,
      userId,
      'applications',
      `Application moved to ${input.status}`,
      `${str(existing, 'role_title')} at ${str(existing, 'company_name')}`,
      `/app/applications/${appId}`,
    );
  }
  return c.json({ data: { status: input.status } });
});

applicationsRoutes.delete('/:applicationId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from applications where id = ? and user_id = ?', [
      c.req.param('applicationId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Application not found.');
  return c.json({ data: { ok: true } });
});

applicationsRoutes.post('/:applicationId/documents', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const appId = c.req.param('applicationId');
  const app = await db.get(
    'select id from applications where id = ? and user_id = ?',
    [appId, userId],
  );
  if (!app) throw new HttpError(404, 'not_found', 'Application not found.');
  const input = attachDocSchema.parse(await c.req.json());
  const file = await db.get(
    'select id from files where id = ? and user_id = ?',
    [input.fileId, userId],
  );
  if (!file) throw new HttpError(404, 'not_found', 'File not found.');
  const docId = id();
  await db.run(
    'insert into application_documents (id, application_id, user_id, file_id, label, created_at) values (?, ?, ?, ?, ?, ?)',
    [docId, appId, userId, input.fileId, input.label, now()],
  );
  return c.json({ data: { id: docId } }, 201);
});

applicationsRoutes.delete('/:applicationId/documents/:docId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run(
      'delete from application_documents where id = ? and application_id = ? and user_id = ?',
      [c.req.param('docId'), c.req.param('applicationId'), userId],
    );
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Document link not found.');
  return c.json({ data: { ok: true } });
});

applicationsRoutes.put('/:applicationId/prep', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const appId = c.req.param('applicationId');
  const app = await db.get(
    'select id from applications where id = ? and user_id = ?',
    [appId, userId],
  );
  if (!app) throw new HttpError(404, 'not_found', 'Application not found.');
  const input = prepSchema.parse(await c.req.json());
  await db.run(
    `insert into application_prep (application_id, resume_ready, stories, questions, updated_at)
     values (?, ?, ?, ?, ?)
     on conflict (application_id) do update set resume_ready = excluded.resume_ready, stories = excluded.stories, questions = excluded.questions, updated_at = excluded.updated_at`,
    [appId, input.resumeReady ? 1 : 0, input.stories, input.questions, now()],
  );
  return c.json({ data: { ok: true } });
});

function applicationOf(row: Row) {
  return {
    id: str(row, 'id'),
    jobId: row.job_id ? str(row, 'job_id') : null,
    companyName: str(row, 'company_name'),
    roleTitle: str(row, 'role_title'),
    location: str(row, 'location'),
    status: str(row, 'status'),
    notes: str(row, 'notes'),
    deadline: str(row, 'deadline'),
    nextAction: str(row, 'next_action'),
    createdAt: str(row, 'created_at'),
    updatedAt: str(row, 'updated_at'),
  };
}

function eventOf(row: Row) {
  return {
    id: str(row, 'id'),
    applicationId: str(row, 'application_id'),
    kind: str(row, 'kind'),
    fromStatus: row.from_status ? str(row, 'from_status') : null,
    toStatus: row.to_status ? str(row, 'to_status') : null,
    note: str(row, 'note'),
    createdAt: str(row, 'created_at'),
  };
}
