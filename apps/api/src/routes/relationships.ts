import {
  contactSchema,
  followUpSchema,
  interactionSchema,
  noteSchema,
} from '@opact/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  type AppVariables,
  notify,
  recordActivity,
  requireUser,
} from '../auth';
import { type Db, id, now, type Row, str } from '../db';
import { HttpError } from '../http';

export const relationshipsRoutes = new Hono<{ Variables: AppVariables }>();

const categorySchema = z.object({
  name: z.string().trim().min(1).max(60),
  color: z.string().trim().max(24).default('#26745C'),
});

const contactFromPersonSchema = z.object({
  personId: z.string().min(1),
});

relationshipsRoutes.get('/overview', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [contacts, openFollowUps, recentInteractions, categories] =
    await Promise.all([
      db.all<Row>(
        'select warmth, count(*) as count from contacts where user_id = ? group by warmth',
        [userId],
      ),
      db.all<Row>(
        `select f.*, c.full_name as contact_name, c.company_name
       from follow_ups f join contacts c on c.id = f.contact_id
       where f.user_id = ? and f.status = 'open'
       order by f.due_on asc limit 8`,
        [userId],
      ),
      db.all<Row>(
        `select i.*, c.full_name as contact_name, c.company_name
       from interactions i join contacts c on c.id = i.contact_id
       where i.user_id = ?
       order by i.occurred_at desc limit 8`,
        [userId],
      ),
      db.all<Row>(
        'select * from contact_categories where user_id = ? order by name asc',
        [userId],
      ),
    ]);

  const byWarmth: Record<string, number> = { new: 0, warm: 0, close: 0 };
  let totalContacts = 0;
  for (const row of contacts) {
    const warmth = str(row, 'warmth') || 'new';
    const count = Number(row.count) || 0;
    byWarmth[warmth] = count;
    totalContacts += count;
  }

  return c.json({
    data: {
      totalContacts,
      byWarmth,
      openFollowUps: openFollowUps.map(followUpOf),
      recentInteractions: recentInteractions.map(interactionOf),
      categories: categories.map((cat) => ({
        id: str(cat, 'id'),
        name: str(cat, 'name'),
        color: str(cat, 'color'),
      })),
    },
  });
});

relationshipsRoutes.get('/contacts', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const url = new URL(c.req.url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const warmth = (url.searchParams.get('warmth') || '').trim().toLowerCase();
  const categoryId = (url.searchParams.get('categoryId') || '').trim();

  const rows = await db.all<Row>(
    'select * from contacts where user_id = ? order by updated_at desc',
    [userId],
  );
  const links = await db.all<Row>(
    `select l.contact_id, cat.id as category_id, cat.name, cat.color
     from contact_category_links l
     join contact_categories cat on cat.id = l.category_id
     where cat.user_id = ?`,
    [userId],
  );
  const catMap = new Map<
    string,
    { id: string; name: string; color: string }[]
  >();
  for (const link of links) {
    const cid = str(link, 'contact_id');
    const arr = catMap.get(cid) ?? [];
    arr.push({
      id: str(link, 'category_id'),
      name: str(link, 'name'),
      color: str(link, 'color'),
    });
    catMap.set(cid, arr);
  }

  let items = rows.map((r) => ({
    ...contactOf(r),
    categories: catMap.get(str(r, 'id')) ?? [],
  }));
  if (q) {
    items = items.filter((item) =>
      [item.fullName, item.companyName, item.title, item.email, item.location]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }
  if (warmth)
    items = items.filter((item) => item.warmth.toLowerCase() === warmth);
  if (categoryId)
    items = items.filter((item) =>
      item.categories.some((cat) => cat.id === categoryId),
    );

  return c.json({ data: items });
});

relationshipsRoutes.post('/contacts', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = contactSchema.parse(await c.req.json());
  const contactId = id();
  const stamp = now();
  await db.run(
    `insert into contacts (id, user_id, full_name, headline, email, phone, company_name, title, location, warmth, source_person_id, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, null, ?, ?)`,
    [
      contactId,
      userId,
      input.fullName,
      input.headline,
      input.email,
      input.phone,
      input.companyName,
      input.title,
      input.location,
      input.warmth,
      stamp,
      stamp,
    ],
  );
  await syncCategories(db, userId, contactId, input.categoryIds);
  await recordActivity(
    db,
    userId,
    'contact',
    `Saved contact: ${input.fullName}`,
    `/app/relationships/contacts/${contactId}`,
  );
  return c.json({ data: { id: contactId } }, 201);
});

relationshipsRoutes.post('/contacts/from-person', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = contactFromPersonSchema.parse(await c.req.json());
  const existing = await db.get<Row>(
    'select id from contacts where user_id = ? and source_person_id = ?',
    [userId, input.personId],
  );
  if (existing)
    return c.json({ data: { id: str(existing, 'id'), alreadySaved: true } });

  const person = await db.get<Row>(
    `select p.*, co.name as company_name
     from people p join companies co on co.id = p.company_id
     where p.id = ?`,
    [input.personId],
  );
  if (!person) throw new HttpError(404, 'not_found', 'Person not found.');

  const contactId = id();
  const stamp = now();
  await db.run(
    `insert into contacts (id, user_id, full_name, headline, email, phone, company_name, title, location, warmth, source_person_id, created_at, updated_at)
     values (?, ?, ?, ?, '', '', ?, ?, ?, 'new', ?, ?, ?)`,
    [
      contactId,
      userId,
      str(person, 'full_name'),
      str(person, 'headline'),
      str(person, 'company_name'),
      str(person, 'title'),
      str(person, 'location'),
      input.personId,
      stamp,
      stamp,
    ],
  );
  await recordActivity(
    db,
    userId,
    'contact',
    `Saved ${str(person, 'full_name')} to contacts`,
    `/app/relationships/contacts/${contactId}`,
  );
  return c.json({ data: { id: contactId } }, 201);
});

relationshipsRoutes.get('/contacts/:contactId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const contactId = c.req.param('contactId');
  const row = await db.get<Row>(
    'select * from contacts where id = ? and user_id = ?',
    [contactId, userId],
  );
  if (!row) throw new HttpError(404, 'not_found', 'Contact not found.');

  const [categories, notes, interactions, followUps] = await Promise.all([
    db.all<Row>(
      `select cat.* from contact_category_links l
       join contact_categories cat on cat.id = l.category_id
       where l.contact_id = ? and cat.user_id = ?`,
      [contactId, userId],
    ),
    db.all<Row>(
      'select * from contact_notes where contact_id = ? and user_id = ? order by created_at desc',
      [contactId, userId],
    ),
    db.all<Row>(
      `select i.*, c.full_name as contact_name, c.company_name
       from interactions i join contacts c on c.id = i.contact_id
       where i.contact_id = ? and i.user_id = ?
       order by i.occurred_at desc`,
      [contactId, userId],
    ),
    db.all<Row>(
      `select f.*, c.full_name as contact_name, c.company_name
       from follow_ups f join contacts c on c.id = f.contact_id
       where f.contact_id = ? and f.user_id = ?
       order by f.due_on asc`,
      [contactId, userId],
    ),
  ]);

  return c.json({
    data: {
      ...contactOf(row),
      categories: categories.map((cat) => ({
        id: str(cat, 'id'),
        name: str(cat, 'name'),
        color: str(cat, 'color'),
      })),
      notes: notes.map((n) => ({
        id: str(n, 'id'),
        contactId: str(n, 'contact_id'),
        body: str(n, 'body'),
        createdAt: str(n, 'created_at'),
      })),
      interactions: interactions.map(interactionOf),
      followUps: followUps.map(followUpOf),
    },
  });
});

relationshipsRoutes.patch('/contacts/:contactId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const contactId = c.req.param('contactId');
  const input = contactSchema.parse(await c.req.json());
  const result = await db.run(
    `update contacts set full_name = ?, headline = ?, email = ?, phone = ?, company_name = ?, title = ?, location = ?, warmth = ?, updated_at = ?
     where id = ? and user_id = ?`,
    [
      input.fullName,
      input.headline,
      input.email,
      input.phone,
      input.companyName,
      input.title,
      input.location,
      input.warmth,
      now(),
      contactId,
      userId,
    ],
  );
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Contact not found.');
  await syncCategories(db, userId, contactId, input.categoryIds);
  return c.json({ data: { ok: true } });
});

relationshipsRoutes.delete('/contacts/:contactId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from contacts where id = ? and user_id = ?', [
      c.req.param('contactId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Contact not found.');
  return c.json({ data: { ok: true } });
});

relationshipsRoutes.post('/contacts/:contactId/notes', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const contactId = c.req.param('contactId');
  const contact = await db.get(
    'select id from contacts where id = ? and user_id = ?',
    [contactId, userId],
  );
  if (!contact) throw new HttpError(404, 'not_found', 'Contact not found.');
  const input = noteSchema.parse(await c.req.json());
  const noteId = id();
  await db.run(
    'insert into contact_notes (id, user_id, contact_id, person_id, body, created_at) values (?, ?, ?, null, ?, ?)',
    [noteId, userId, contactId, input.body, now()],
  );
  return c.json({ data: { id: noteId } }, 201);
});

relationshipsRoutes.get('/notes', async (c) => {
  const userId = requireUser(c);
  const rows = await c.get('db').all<Row>(
    `select n.*, c.full_name as contact_name, p.full_name as person_name
     from contact_notes n
     left join contacts c on c.id = n.contact_id
     left join people p on p.id = n.person_id
     where n.user_id = ?
     order by n.created_at desc`,
    [userId],
  );
  return c.json({
    data: rows.map((r) => ({
      id: str(r, 'id'),
      contactId: r.contact_id ? str(r, 'contact_id') : null,
      personId: r.person_id ? str(r, 'person_id') : null,
      targetName:
        str(r, 'contact_name') || str(r, 'person_name') || 'General note',
      body: str(r, 'body'),
      createdAt: str(r, 'created_at'),
    })),
  });
});

relationshipsRoutes.delete('/notes/:noteId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from contact_notes where id = ? and user_id = ?', [
      c.req.param('noteId'),
      userId,
    ]);
  if (!result.changes) throw new HttpError(404, 'not_found', 'Note not found.');
  return c.json({ data: { ok: true } });
});

relationshipsRoutes.get('/categories', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const rows = await db.all<Row>(
    'select * from contact_categories where user_id = ? order by name asc',
    [userId],
  );
  const counts = await db.all<Row>(
    `select l.category_id, count(*) as count
     from contact_category_links l
     join contact_categories cat on cat.id = l.category_id
     where cat.user_id = ? group by l.category_id`,
    [userId],
  );
  const countMap = new Map(
    counts.map((r) => [str(r, 'category_id'), Number(r.count) || 0]),
  );
  return c.json({
    data: rows.map((r) => ({
      id: str(r, 'id'),
      name: str(r, 'name'),
      color: str(r, 'color'),
      contactCount: countMap.get(str(r, 'id')) ?? 0,
    })),
  });
});

relationshipsRoutes.post('/categories', async (c) => {
  const userId = requireUser(c);
  const input = categorySchema.parse(await c.req.json());
  const categoryId = id();
  await c
    .get('db')
    .run(
      'insert into contact_categories (id, user_id, name, color) values (?, ?, ?, ?)',
      [categoryId, userId, input.name, input.color],
    );
  return c.json({ data: { id: categoryId } }, 201);
});

relationshipsRoutes.delete('/categories/:categoryId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from contact_categories where id = ? and user_id = ?', [
      c.req.param('categoryId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Category not found.');
  return c.json({ data: { ok: true } });
});

relationshipsRoutes.get('/interactions', async (c) => {
  const userId = requireUser(c);
  const rows = await c.get('db').all<Row>(
    `select i.*, c.full_name as contact_name, c.company_name
     from interactions i join contacts c on c.id = i.contact_id
     where i.user_id = ?
     order by i.occurred_at desc`,
    [userId],
  );
  return c.json({ data: rows.map(interactionOf) });
});

relationshipsRoutes.post('/contacts/:contactId/interactions', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const contactId = c.req.param('contactId');
  const contact = await db.get<Row>(
    'select id, full_name from contacts where id = ? and user_id = ?',
    [contactId, userId],
  );
  if (!contact) throw new HttpError(404, 'not_found', 'Contact not found.');
  const input = interactionSchema.parse(await c.req.json());
  const interactionId = id();
  await db.run(
    'insert into interactions (id, user_id, contact_id, channel, summary, occurred_at, created_at) values (?, ?, ?, ?, ?, ?, ?)',
    [
      interactionId,
      userId,
      contactId,
      input.channel,
      input.summary,
      input.occurredAt,
      now(),
    ],
  );
  await db.run('update contacts set updated_at = ? where id = ?', [
    now(),
    contactId,
  ]);
  await recordActivity(
    db,
    userId,
    'interaction',
    `Logged ${input.channel} with ${str(contact, 'full_name')}`,
    `/app/relationships/contacts/${contactId}`,
  );
  return c.json({ data: { id: interactionId } }, 201);
});

relationshipsRoutes.delete('/interactions/:interactionId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from interactions where id = ? and user_id = ?', [
      c.req.param('interactionId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Interaction not found.');
  return c.json({ data: { ok: true } });
});

relationshipsRoutes.get('/follow-ups', async (c) => {
  const userId = requireUser(c);
  const status = (c.req.query('status') || '').trim();
  const rows = await c.get('db').all<Row>(
    `select f.*, c.full_name as contact_name, c.company_name
     from follow_ups f join contacts c on c.id = f.contact_id
     where f.user_id = ? ${status ? 'and f.status = ?' : ''}
     order by f.due_on asc`,
    status ? [userId, status] : [userId],
  );
  return c.json({ data: rows.map(followUpOf) });
});

relationshipsRoutes.post('/follow-ups', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = followUpSchema.parse(await c.req.json());
  const contact = await db.get<Row>(
    'select id, full_name from contacts where id = ? and user_id = ?',
    [input.contactId, userId],
  );
  if (!contact) throw new HttpError(404, 'not_found', 'Contact not found.');
  const followUpId = id();
  await db.run(
    `insert into follow_ups (id, user_id, contact_id, due_on, note, status, created_at) values (?, ?, ?, ?, ?, 'open', ?)`,
    [followUpId, userId, input.contactId, input.dueOn, input.note, now()],
  );
  await notify(
    db,
    userId,
    'relationships',
    `Follow-up scheduled with ${str(contact, 'full_name')}`,
    `Due ${input.dueOn}${input.note ? ` — ${input.note}` : ''}`,
    `/app/relationships/contacts/${input.contactId}`,
    `followup:${followUpId}`,
  );
  return c.json({ data: { id: followUpId } }, 201);
});

relationshipsRoutes.patch('/follow-ups/:followUpId', async (c) => {
  const userId = requireUser(c);
  const body = (await c.req.json()) as {
    status?: 'open' | 'done';
    dueOn?: string;
    note?: string;
  };
  const row = await c
    .get('db')
    .get<Row>('select * from follow_ups where id = ? and user_id = ?', [
      c.req.param('followUpId'),
      userId,
    ]);
  if (!row) throw new HttpError(404, 'not_found', 'Follow-up not found.');
  const status =
    body.status === 'done' || body.status === 'open'
      ? body.status
      : str(row, 'status');
  const dueOn =
    typeof body.dueOn === 'string' && body.dueOn.trim()
      ? body.dueOn.trim()
      : str(row, 'due_on');
  const note =
    typeof body.note === 'string' ? body.note.trim() : str(row, 'note');
  await c
    .get('db')
    .run(
      'update follow_ups set status = ?, due_on = ?, note = ? where id = ? and user_id = ?',
      [status, dueOn, note, c.req.param('followUpId'), userId],
    );
  return c.json({ data: { ok: true } });
});

relationshipsRoutes.delete('/follow-ups/:followUpId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from follow_ups where id = ? and user_id = ?', [
      c.req.param('followUpId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Follow-up not found.');
  return c.json({ data: { ok: true } });
});

async function syncCategories(
  db: Db,
  userId: string,
  contactId: string,
  categoryIds: string[],
) {
  await db.run('delete from contact_category_links where contact_id = ?', [
    contactId,
  ]);
  if (categoryIds.length === 0) return;
  const owned = await db.all<Row>(
    'select id from contact_categories where user_id = ?',
    [userId],
  );
  const ownedSet = new Set(owned.map((r) => str(r, 'id')));
  for (const catId of categoryIds) {
    if (!ownedSet.has(catId)) continue;
    await db.run(
      'insert into contact_category_links (contact_id, category_id) values (?, ?) on conflict do nothing',
      [contactId, catId],
    );
  }
}

function contactOf(row: Row) {
  return {
    id: str(row, 'id'),
    fullName: str(row, 'full_name'),
    headline: str(row, 'headline'),
    email: str(row, 'email'),
    phone: str(row, 'phone'),
    companyName: str(row, 'company_name'),
    title: str(row, 'title'),
    location: str(row, 'location'),
    warmth: str(row, 'warmth') || 'new',
    sourcePersonId: row.source_person_id ? str(row, 'source_person_id') : null,
    createdAt: str(row, 'created_at'),
    updatedAt: str(row, 'updated_at'),
  };
}

function interactionOf(row: Row) {
  return {
    id: str(row, 'id'),
    contactId: str(row, 'contact_id'),
    contactName: str(row, 'contact_name'),
    companyName: str(row, 'company_name'),
    channel: str(row, 'channel'),
    summary: str(row, 'summary'),
    occurredAt: str(row, 'occurred_at'),
    createdAt: str(row, 'created_at'),
  };
}

function followUpOf(row: Row) {
  return {
    id: str(row, 'id'),
    contactId: str(row, 'contact_id'),
    contactName: str(row, 'contact_name'),
    companyName: str(row, 'company_name'),
    dueOn: str(row, 'due_on'),
    note: str(row, 'note'),
    status: str(row, 'status'),
    createdAt: str(row, 'created_at'),
  };
}
