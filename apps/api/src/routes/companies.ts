import { noteSchema } from '@opact/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { type AppVariables, recordActivity, requireUser } from '../auth';
import { type Db, id, now, type Row, str } from '../db';
import { HttpError, pageOf } from '../http';
import { companyOf, jobOf, personOf } from '../present';

export const companiesRoutes = new Hono<{ Variables: AppVariables }>();
export const peopleRoutes = new Hono<{ Variables: AppVariables }>();

const createCompanySchema = z.object({
  name: z.string().trim().min(1).max(160),
  industry: z.string().trim().max(100).default(''),
  description: z.string().trim().max(4000).default(''),
  website: z.string().trim().max(300).default(''),
  headquarters: z.string().trim().max(120).default(''),
  locations: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  size: z.string().trim().max(60).default(''),
  founded: z.string().trim().max(20).default(''),
});

companiesRoutes.get('/', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const url = new URL(c.req.url);
  const { page, pageSize, offset } = pageOf(url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const industry = (url.searchParams.get('industry') || '')
    .trim()
    .toLowerCase();
  const location = (url.searchParams.get('location') || '')
    .trim()
    .toLowerCase();
  const size = (url.searchParams.get('size') || '').trim().toLowerCase();
  const sort = url.searchParams.get('sort') || 'name_asc';

  const rows = await db.all<Row>(
    `select * from companies where origin in ('sample', 'live_api') or created_by = ? order by name asc`,
    [userId],
  );
  const savedSet = await getSavedCompanyIds(db, userId);

  let items = rows.map((row) => companyOf(row, savedSet.has(str(row, 'id'))));
  if (q) {
    items = items.filter((item) =>
      [
        item.name,
        item.industry,
        item.description,
        item.headquarters,
        ...item.locations,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }
  if (industry)
    items = items.filter((item) => item.industry.toLowerCase() === industry);
  if (location) {
    items = items.filter(
      (item) =>
        item.headquarters.toLowerCase().includes(location) ||
        item.locations.some((loc) => loc.toLowerCase().includes(location)),
    );
  }
  if (size) items = items.filter((item) => item.size.toLowerCase() === size);

  if (sort === 'name_desc') items.sort((a, b) => b.name.localeCompare(a.name));
  else if (sort === 'founded_desc')
    items.sort((a, b) => b.founded.localeCompare(a.founded));
  else items.sort((a, b) => a.name.localeCompare(b.name));

  const total = items.length;
  const paged = items.slice(offset, offset + pageSize);

  const counts = await Promise.all(
    paged.map(async (comp) => {
      const [pCount, dCount, jCount] = await Promise.all([
        db.get<{ count: number }>(
          'select count(*) as count from people where company_id = ?',
          [comp.id],
        ),
        db.get<{ count: number }>(
          'select count(*) as count from company_departments where company_id = ?',
          [comp.id],
        ),
        db.get<{ count: number }>(
          'select count(*) as count from jobs where company_id = ?',
          [comp.id],
        ),
      ]);
      return {
        ...comp,
        peopleCount: Number(pCount?.count ?? 0),
        departmentsCount: Number(dCount?.count ?? 0),
        jobsCount: Number(jCount?.count ?? 0),
      };
    }),
  );

  return c.json({
    data: {
      items: counts,
      total,
      page,
      pageSize,
      facets: {
        industries: Array.from(
          new Set(rows.map((r) => str(r, 'industry')).filter(Boolean)),
        ).sort(),
        sizes: Array.from(
          new Set(rows.map((r) => str(r, 'size')).filter(Boolean)),
        ).sort(),
      },
    },
  });
});

companiesRoutes.get('/saved', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const rows = await db.all<Row>(
    `select c.* from saved_companies s
     join companies c on c.id = s.company_id
     where s.user_id = ?
     order by s.created_at desc`,
    [userId],
  );
  return c.json({ data: rows.map((row) => companyOf(row, true)) });
});

companiesRoutes.post('/', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = createCompanySchema.parse(await c.req.json());
  const companyId = id();
  await db.run(
    `insert into companies (id, name, industry, description, website, headquarters, locations_json, size, logo_color, founded, origin, created_by, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, '#183F35', ?, 'user', ?, ?)`,
    [
      companyId,
      input.name,
      input.industry,
      input.description,
      input.website,
      input.headquarters,
      JSON.stringify(input.locations),
      input.size,
      input.founded,
      userId,
      now(),
    ],
  );
  await recordActivity(
    db,
    userId,
    'company',
    `Added company: ${input.name}`,
    `/app/companies/${companyId}`,
  );
  return c.json({ data: { id: companyId } }, 201);
});

companiesRoutes.get('/:companyId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const company = await requireCompany(db, userId, c.req.param('companyId'));
  const saved = Boolean(
    await db.get(
      'select company_id from saved_companies where user_id = ? and company_id = ?',
      [userId, str(company, 'id')],
    ),
  );
  const [pCount, dCount, jCount] = await Promise.all([
    db.get<{ count: number }>(
      'select count(*) as count from people where company_id = ?',
      [str(company, 'id')],
    ),
    db.get<{ count: number }>(
      'select count(*) as count from company_departments where company_id = ?',
      [str(company, 'id')],
    ),
    db.get<{ count: number }>(
      'select count(*) as count from jobs where company_id = ?',
      [str(company, 'id')],
    ),
  ]);
  return c.json({
    data: {
      ...companyOf(company, saved),
      peopleCount: Number(pCount?.count ?? 0),
      departmentsCount: Number(dCount?.count ?? 0),
      jobsCount: Number(jCount?.count ?? 0),
    },
  });
});

companiesRoutes.post('/:companyId/save', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const company = await requireCompany(db, userId, c.req.param('companyId'));
  await db.run(
    'insert into saved_companies (user_id, company_id, created_at) values (?, ?, ?) on conflict do nothing',
    [userId, str(company, 'id'), now()],
  );
  return c.json({ data: { saved: true } });
});

companiesRoutes.delete('/:companyId/save', async (c) => {
  const userId = requireUser(c);
  await c
    .get('db')
    .run('delete from saved_companies where user_id = ? and company_id = ?', [
      userId,
      c.req.param('companyId'),
    ]);
  return c.json({ data: { saved: false } });
});

companiesRoutes.get('/:companyId/people', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const company = await requireCompany(db, userId, c.req.param('companyId'));
  const url = new URL(c.req.url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const departmentId = (url.searchParams.get('departmentId') || '').trim();
  const title = (url.searchParams.get('title') || '').trim().toLowerCase();
  const location = (url.searchParams.get('location') || '')
    .trim()
    .toLowerCase();
  const sort = url.searchParams.get('sort') || 'name_asc';

  const rows = await db.all<Row>(
    `select p.*, c.name as company_name, d.name as department_name
     from people p
     join companies c on c.id = p.company_id
     left join company_departments d on d.id = p.department_id
     where p.company_id = ?`,
    [str(company, 'id')],
  );
  let items = rows.map(personOf);
  if (q) {
    items = items.filter((p) =>
      [p.fullName, p.title, p.headline, p.departmentName, ...p.skills]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }
  if (departmentId)
    items = items.filter((p) => p.departmentId === departmentId);
  if (title) items = items.filter((p) => p.title.toLowerCase().includes(title));
  if (location)
    items = items.filter((p) => p.location.toLowerCase().includes(location));
  if (sort === 'name_desc')
    items.sort((a, b) => b.fullName.localeCompare(a.fullName));
  else items.sort((a, b) => a.fullName.localeCompare(b.fullName));

  return c.json({ data: items });
});

companiesRoutes.get('/:companyId/departments', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const company = await requireCompany(db, userId, c.req.param('companyId'));
  const depts = await db.all<Row>(
    'select * from company_departments where company_id = ? order by name asc',
    [str(company, 'id')],
  );
  const enriched = await Promise.all(
    depts.map(async (dept) => {
      const pCount = await db.get<{ count: number }>(
        'select count(*) as count from people where company_id = ? and department_id = ?',
        [str(company, 'id'), str(dept, 'id')],
      );
      return {
        id: str(dept, 'id'),
        companyId: str(dept, 'company_id'),
        name: str(dept, 'name'),
        summary: str(dept, 'summary'),
        parentId: dept.parent_id ? str(dept, 'parent_id') : null,
        peopleCount: Number(pCount?.count ?? 0),
      };
    }),
  );
  return c.json({ data: enriched });
});

companiesRoutes.get('/:companyId/departments/:departmentId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const company = await requireCompany(db, userId, c.req.param('companyId'));
  const dept = await db.get<Row>(
    'select * from company_departments where id = ? and company_id = ?',
    [c.req.param('departmentId'), str(company, 'id')],
  );
  if (!dept) throw new HttpError(404, 'not_found', 'Department not found.');
  const people = await db.all<Row>(
    `select p.*, c.name as company_name, d.name as department_name
     from people p
     join companies c on c.id = p.company_id
     left join company_departments d on d.id = p.department_id
     where p.company_id = ? and p.department_id = ?
     order by p.full_name asc`,
    [str(company, 'id'), str(dept, 'id')],
  );
  return c.json({
    data: {
      id: str(dept, 'id'),
      companyId: str(dept, 'company_id'),
      companyName: str(company, 'name'),
      name: str(dept, 'name'),
      summary: str(dept, 'summary'),
      parentId: dept.parent_id ? str(dept, 'parent_id') : null,
      people: people.map(personOf),
    },
  });
});

companiesRoutes.get('/:companyId/org', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const company = await requireCompany(db, userId, c.req.param('companyId'));
  const cid = str(company, 'id');
  const [departments, people, relationships] = await Promise.all([
    db.all<Row>(
      'select * from company_departments where company_id = ? order by name asc',
      [cid],
    ),
    db.all<Row>(
      `select p.*, c.name as company_name, d.name as department_name
       from people p
       join companies c on c.id = p.company_id
       left join company_departments d on d.id = p.department_id
       where p.company_id = ? order by p.full_name asc`,
      [cid],
    ),
    db.all<Row>('select * from org_relationships where company_id = ?', [cid]),
  ]);

  return c.json({
    data: {
      company: companyOf(company, false),
      departments: departments.map((d) => ({
        id: str(d, 'id'),
        name: str(d, 'name'),
        summary: str(d, 'summary'),
        parentId: d.parent_id ? str(d, 'parent_id') : null,
      })),
      people: people.map(personOf),
      relationships: relationships.map((r) => ({
        id: str(r, 'id'),
        personId: str(r, 'person_id'),
        managerId: r.manager_id ? str(r, 'manager_id') : null,
        verification: str(r, 'verification'),
        note: str(r, 'note'),
      })),
    },
  });
});

companiesRoutes.get('/:companyId/jobs', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const company = await requireCompany(db, userId, c.req.param('companyId'));
  const rows = await db.all<Row>(
    `select j.*, c.name as company_name, c.industry as industry
     from jobs j
     left join companies c on c.id = j.company_id
     where j.company_id = ? and (j.origin = 'sample' or j.created_by = ?)
     order by j.posted_at desc`,
    [str(company, 'id'), userId],
  );
  const savedSet = new Set(
    (
      await db.all<Row>('select job_id from saved_jobs where user_id = ?', [
        userId,
      ])
    ).map((r) => str(r, 'job_id')),
  );
  return c.json({
    data: rows.map((row) =>
      jobOf(row, { saved: savedSet.has(str(row, 'id')) }),
    ),
  });
});

peopleRoutes.get('/', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const url = new URL(c.req.url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const companyId = (url.searchParams.get('companyId') || '').trim();
  const location = (url.searchParams.get('location') || '')
    .trim()
    .toLowerCase();

  const [catalogRows, memberRows] = await Promise.all([
    db.all<Row>(
      `select p.*, c.name as company_name, d.name as department_name
       from people p
       join companies c on c.id = p.company_id
       left join company_departments d on d.id = p.department_id
       where c.origin in ('sample', 'live_api') or c.created_by = ?
       order by p.full_name asc`,
      [userId],
    ),
    db.all<Row>(
      `select u.id as user_id, p.full_name, p.headline, p.location, p.summary, p.website, p.identity_type
       from users u
       join profiles p on p.user_id = u.id
       where u.id != ? and u.status = 'active' and p.discoverable = 1
       order by p.full_name asc`,
      [userId],
    ),
  ]);

  const memberItems = await Promise.all(
    memberRows.map(async (m) => {
      const uid = str(m, 'user_id');
      const [skRows, expRow] = await Promise.all([
        db.all<Row>('select name from skills where user_id = ? limit 12', [
          uid,
        ]),
        db.get<Row>(
          'select title, organization from experiences where user_id = ? order by sort_order asc limit 1',
          [uid],
        ),
      ]);
      return {
        id: `user:${uid}`,
        userId: uid,
        companyId: '',
        companyName: expRow ? str(expRow, 'organization') : 'OPACT Member',
        departmentId: null,
        departmentName: str(m, 'identity_type') || 'Member',
        fullName: str(m, 'full_name') || 'OPACT Member',
        headline: str(m, 'headline'),
        title: expRow ? str(expRow, 'title') : str(m, 'headline') || 'Member',
        location: str(m, 'location'),
        summary: str(m, 'summary'),
        skills: skRows.map((s) => str(s, 'name')),
        experience: [],
        education: [],
        links: str(m, 'website')
          ? [{ label: 'Website', url: str(m, 'website') }]
          : [],
        origin: 'member',
      };
    }),
  );

  let items = [
    ...memberItems,
    ...catalogRows.map((r) => ({
      ...personOf(r),
      userId: null as string | null,
    })),
  ];
  if (q) {
    items = items.filter((p) =>
      [
        p.fullName,
        p.title,
        p.headline,
        p.companyName,
        p.departmentName,
        ...p.skills,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }
  if (companyId) items = items.filter((p) => p.companyId === companyId);
  if (location)
    items = items.filter((p) => p.location.toLowerCase().includes(location));
  return c.json({ data: items });
});

peopleRoutes.get('/:personId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const paramId = c.req.param('personId');

  if (paramId.startsWith('user:')) {
    const peerId = paramId.slice(5);
    const prof = await db.get<Row>(
      `select u.id as user_id, p.*
       from users u join profiles p on p.user_id = u.id
       where u.id = ? and u.status = 'active'`,
      [peerId],
    );
    if (!prof)
      throw new HttpError(404, 'not_found', 'Member profile not found.');
    const [skRows, exps, edus, inNet, pendingReq, notes] = await Promise.all([
      db.all<Row>('select name from skills where user_id = ?', [peerId]),
      db.all<Row>(
        'select title, organization, description from experiences where user_id = ? order by sort_order asc',
        [peerId],
      ),
      db.all<Row>(
        'select school, credential from education where user_id = ? order by sort_order asc',
        [peerId],
      ),
      db.get<Row>(
        'select id from connections where user_id = ? and peer_user_id = ?',
        [userId, peerId],
      ),
      db.get<Row>(
        "select id, status from connection_requests where from_user_id = ? and to_user_id = ? and status = 'pending'",
        [userId, peerId],
      ),
      db.all<Row>(
        'select * from contact_notes where user_id = ? and person_id = ? order by created_at desc',
        [userId, paramId],
      ),
    ]);
    return c.json({
      data: {
        id: paramId,
        userId: peerId,
        companyId: '',
        companyName: exps[0] ? str(exps[0], 'organization') : 'OPACT Network',
        departmentId: null,
        departmentName: str(prof, 'identity_type') || 'Member',
        fullName: str(prof, 'full_name') || 'OPACT Member',
        headline: str(prof, 'headline'),
        title: exps[0]
          ? str(exps[0], 'title')
          : str(prof, 'headline') || 'Member',
        location: str(prof, 'location'),
        summary: str(prof, 'summary'),
        skills: skRows.map((s) => str(s, 'name')),
        experience: exps.map((e) => ({
          title: str(e, 'title'),
          organization: str(e, 'organization'),
          note: str(e, 'description').slice(0, 160),
        })),
        education: edus.map((e) => ({
          school: str(e, 'school'),
          credential: str(e, 'credential'),
        })),
        links: str(prof, 'website')
          ? [{ label: 'Website', url: str(prof, 'website') }]
          : [],
        origin: 'member',
        savedContactId: null,
        connected: Boolean(inNet),
        requestPending: Boolean(pendingReq),
        connectionId: inNet ? str(inNet, 'id') : null,
        notes: notes.map((n) => ({
          id: str(n, 'id'),
          body: str(n, 'body'),
          createdAt: str(n, 'created_at'),
        })),
      },
    });
  }

  const row = await db.get<Row>(
    `select p.*, c.name as company_name, d.name as department_name
     from people p
     join companies c on c.id = p.company_id
     left join company_departments d on d.id = p.department_id
     where p.id = ? and (c.origin in ('sample', 'live_api') or c.created_by = ?)`,
    [paramId, userId],
  );
  if (!row) throw new HttpError(404, 'not_found', 'Person profile not found.');

  const [savedContact, inNetwork, notes] = await Promise.all([
    db.get<Row>(
      'select id from contacts where user_id = ? and source_person_id = ?',
      [userId, str(row, 'id')],
    ),
    db.get<Row>(
      'select id from connections where user_id = ? and person_id = ?',
      [userId, str(row, 'id')],
    ),
    db.all<Row>(
      'select * from contact_notes where user_id = ? and person_id = ? order by created_at desc',
      [userId, str(row, 'id')],
    ),
  ]);

  return c.json({
    data: {
      ...personOf(row),
      savedContactId: savedContact ? str(savedContact, 'id') : null,
      connected: Boolean(inNetwork),
      connectionId: inNetwork ? str(inNetwork, 'id') : null,
      notes: notes.map((n) => ({
        id: str(n, 'id'),
        body: str(n, 'body'),
        createdAt: str(n, 'created_at'),
      })),
    },
  });
});

peopleRoutes.post('/:personId/notes', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = noteSchema.parse(await c.req.json());
  const paramId = c.req.param('personId');
  if (paramId.startsWith('user:')) {
    const peer = await db.get<Row>('select id from users where id = ?', [
      paramId.slice(5),
    ]);
    if (!peer)
      throw new HttpError(404, 'not_found', 'Member profile not found.');
  } else {
    const person = await db.get<Row>('select id from people where id = ?', [
      paramId,
    ]);
    if (!person)
      throw new HttpError(404, 'not_found', 'Person profile not found.');
  }
  const noteId = id();
  await db.run(
    'insert into contact_notes (id, user_id, contact_id, person_id, body, created_at) values (?, ?, null, ?, ?, ?)',
    [noteId, userId, paramId, input.body, now()],
  );
  return c.json({ data: { id: noteId } }, 201);
});

async function requireCompany(
  db: Db,
  userId: string,
  companyId: string,
): Promise<Row> {
  const company = await db.get<Row>(
    `select * from companies where id = ? and (origin in ('sample', 'live_api') or created_by = ?)`,
    [companyId, userId],
  );
  if (!company) throw new HttpError(404, 'not_found', 'Company not found.');
  return company;
}

async function getSavedCompanyIds(
  db: Db,
  userId: string,
): Promise<Set<string>> {
  const rows = await db.all<Row>(
    'select company_id from saved_companies where user_id = ?',
    [userId],
  );
  return new Set(rows.map((r) => str(r, 'company_id')));
}
