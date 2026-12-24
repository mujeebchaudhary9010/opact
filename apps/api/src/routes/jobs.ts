import { scoreJob, userJobSchema } from '@opact/shared';
import { Hono } from 'hono';
import {
  type AppVariables,
  notify,
  recordActivity,
  requireUser,
} from '../auth';
import { scoreContext } from '../career-data';
import { type Db, id, now, num, parseJson, type Row, str } from '../db';
import { HttpError, pageOf } from '../http';
import { jobOf } from '../present';

export const jobsRoutes = new Hono<{ Variables: AppVariables }>();

jobsRoutes.get('/sources/status', async (c) => {
  requireUser(c);
  const adzunaConfigured = Boolean(
    process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY,
  );
  return c.json({
    data: [
      {
        id: 'remotive_api',
        name: 'Remotive Live Remote Jobs API',
        kind: 'live_api',
        active: true,
        note: 'Public authorized API (remotive.com/api/remote-jobs). Click Sync Live Jobs to fetch real remote postings.',
      },
      {
        id: 'arbeitnow_api',
        name: 'Arbeitnow Live Job Board API',
        kind: 'live_api',
        active: true,
        note: 'Public authorized API (arbeitnow.com/api/job-board-api). Syncs live international & tech opportunities.',
      },
      {
        id: 'adzuna_api',
        name: 'Adzuna Authorized Job Feed',
        kind: 'external_api',
        active: adzunaConfigured,
        note: adzunaConfigured
          ? 'Configured via ADZUNA_APP_ID and ADZUNA_APP_KEY.'
          : 'Optional: set ADZUNA_APP_ID and ADZUNA_APP_KEY in .env to include regional Adzuna listings.',
      },
      {
        id: 'user_entries',
        name: 'User-Provided Listings',
        kind: 'manual',
        active: true,
        note: 'Roles you add from official company career pages or direct invitations.',
      },
      {
        id: 'sample_catalog',
        name: 'OPACT Sample Catalog',
        kind: 'sample',
        active: true,
        note: 'Fictional sample opportunities for testing. Clearly labeled as sample data.',
      },
    ],
  });
});

jobsRoutes.post('/sync', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const stamp = now();
  let synced = 0;
  const sourcesUsed: string[] = [];

  const upsertLiveJob = async (item: {
    extId: string;
    title: string;
    companyName: string;
    location: string;
    arrangement: string;
    employmentType: string;
    category: string;
    description: string;
    skills: string[];
    applyUrl: string;
    postedAt: string;
    salaryMin?: number | null;
    salaryMax?: number | null;
  }) => {
    const cleanCompany = item.companyName.trim() || 'Hiring Company';
    const comp = await db.get<Row>(
      'select id from companies where lower(name) = ? limit 1',
      [cleanCompany.toLowerCase()],
    );
    let companyId = comp ? str(comp, 'id') : '';
    if (!companyId) {
      companyId = `co_live_${Buffer.from(cleanCompany.toLowerCase()).toString('hex').slice(0, 16)}`;
      await db.run(
        `insert into companies (id, name, industry, description, website, headquarters, locations_json, size, logo_color, founded, origin, created_by, created_at)
         values (?, ?, ?, ?, '', ?, ?, '', '#0D9488', '', 'live_api', null, ?)
         on conflict (id) do nothing`,
        [
          companyId,
          cleanCompany,
          item.category || 'Technology',
          `Live hiring organization synced from authorized job feed.`,
          item.location || 'Remote',
          JSON.stringify(item.location ? [item.location] : []),
          stamp,
        ],
      );
    }

    await db.run(
      `insert into jobs (id, company_id, title, location, arrangement, employment_type, level, category, salary_min, salary_max, currency, description, responsibilities, requirements, qualifications, skills_json, posted_at, apply_url, origin, created_by, created_at)
       values (?, ?, ?, ?, ?, ?, '', ?, ?, ?, 'USD', ?, '', '', '', ?, ?, ?, 'live_api', null, ?)
       on conflict (id) do update set title = excluded.title, location = excluded.location, description = excluded.description, apply_url = excluded.apply_url, posted_at = excluded.posted_at`,
      [
        item.extId,
        companyId,
        item.title.slice(0, 160),
        item.location.slice(0, 120),
        item.arrangement,
        item.employmentType,
        item.category.slice(0, 80),
        item.salaryMin ?? null,
        item.salaryMax ?? null,
        item.description.slice(0, 6000),
        JSON.stringify(item.skills.slice(0, 12)),
        item.postedAt || stamp,
        item.applyUrl,
        stamp,
      ],
    );
    synced += 1;
  };

  try {
    const remotive = await fetch(
      'https://remotive.com/api/remote-jobs?limit=12',
    );
    if (remotive.ok) {
      const json = (await remotive.json()) as {
        jobs?: {
          id: number;
          title: string;
          company_name: string;
          category: string;
          job_type: string;
          publication_date: string;
          candidate_required_location: string;
          description: string;
          tags?: string[];
          url: string;
        }[];
      };
      for (const j of json.jobs || []) {
        await upsertLiveJob({
          extId: `live_rem_${j.id}`,
          title: j.title,
          companyName: j.company_name,
          location: j.candidate_required_location || 'Remote',
          arrangement: 'remote',
          employmentType: j.job_type === 'contract' ? 'contract' : 'full_time',
          category: j.category || 'Remote',
          description: stripHtml(j.description),
          skills: j.tags || [],
          applyUrl: j.url,
          postedAt: j.publication_date || stamp,
        });
      }
      sourcesUsed.push('Remotive');
    }
  } catch {
    // Continue to next source if offline
  }

  try {
    const arbeitnow = await fetch(
      'https://www.arbeitnow.com/api/job-board-api',
    );
    if (arbeitnow.ok) {
      const json = (await arbeitnow.json()) as {
        data?: {
          slug: string;
          company_name: string;
          title: string;
          description: string;
          remote: boolean;
          url: string;
          tags?: string[];
          location: string;
          created_at: number;
        }[];
      };
      for (const j of (json.data || []).slice(0, 12)) {
        await upsertLiveJob({
          extId: `live_arb_${j.slug.slice(0, 40)}`,
          title: j.title,
          companyName: j.company_name,
          location: j.location || (j.remote ? 'Remote' : 'Europe'),
          arrangement: j.remote ? 'remote' : 'onsite',
          employmentType: 'full_time',
          category: j.tags?.[0] || 'Engineering',
          description: stripHtml(j.description),
          skills: j.tags || [],
          applyUrl: j.url,
          postedAt: j.created_at
            ? new Date(j.created_at * 1000).toISOString()
            : stamp,
        });
      }
      sourcesUsed.push('Arbeitnow');
    }
  } catch {
    // Continue gracefully
  }

  const adzunaId = process.env.ADZUNA_APP_ID;
  const adzunaKey = process.env.ADZUNA_APP_KEY;
  if (adzunaId && adzunaKey) {
    try {
      const adz = await fetch(
        `https://api.adzuna.com/v1/api/jobs/us/search/1?app_id=${encodeURIComponent(adzunaId)}&app_key=${encodeURIComponent(adzunaKey)}&results_per_page=10`,
      );
      if (adz.ok) {
        const json = (await adz.json()) as {
          results?: {
            id: string;
            title: string;
            company?: { display_name?: string };
            location?: { display_name?: string };
            category?: { label?: string };
            description: string;
            redirect_url: string;
            salary_min?: number;
            salary_max?: number;
            created: string;
          }[];
        };
        for (const j of json.results || []) {
          await upsertLiveJob({
            extId: `live_adz_${j.id}`,
            title: j.title,
            companyName: j.company?.display_name || 'Adzuna Employer',
            location: j.location?.display_name || 'United States',
            arrangement: '',
            employmentType: 'full_time',
            category: j.category?.label || 'General',
            description: j.description,
            skills: [],
            applyUrl: j.redirect_url,
            postedAt: j.created || stamp,
            salaryMin: j.salary_min ? Math.round(j.salary_min) : null,
            salaryMax: j.salary_max ? Math.round(j.salary_max) : null,
          });
        }
        sourcesUsed.push('Adzuna');
      }
    } catch {
      // Ignore transient network failure
    }
  }

  if (synced > 0) {
    await recordActivity(
      db,
      userId,
      'jobs',
      `Synced ${synced} live opportunities (${sourcesUsed.join(', ')})`,
      '/app/opportunities/discover',
    );
  }
  return c.json({ data: { syncedCount: synced, sources: sourcesUsed } });
});

jobsRoutes.get('/', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const url = new URL(c.req.url);
  const { page, pageSize, offset } = pageOf(url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const category = (url.searchParams.get('category') || '')
    .trim()
    .toLowerCase();
  const location = (url.searchParams.get('location') || '')
    .trim()
    .toLowerCase();
  const level = (url.searchParams.get('level') || '').trim().toLowerCase();
  const employmentType = (url.searchParams.get('employmentType') || '')
    .trim()
    .toLowerCase();
  const arrangement = (url.searchParams.get('arrangement') || '')
    .trim()
    .toLowerCase();
  const origin = (url.searchParams.get('origin') || '').trim().toLowerCase();
  const sort = url.searchParams.get('sort') || 'score';

  const rows = await fetchAccessibleJobs(db, userId);
  const savedSet = await getSavedJobIds(db, userId);
  const ctx = await scoreContext(db, userId);

  let items = rows.map((row) => scoreRow(row, ctx, savedSet));

  if (q) {
    items = items.filter((job) =>
      [job.title, job.companyName, job.location, job.description, ...job.skills]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }
  if (category)
    items = items.filter((job) => job.category.toLowerCase() === category);
  if (location)
    items = items.filter((job) =>
      job.location.toLowerCase().includes(location),
    );
  if (level) items = items.filter((job) => job.level.toLowerCase() === level);
  if (employmentType)
    items = items.filter(
      (job) => job.employmentType.toLowerCase() === employmentType,
    );
  if (arrangement)
    items = items.filter(
      (job) => job.arrangement.toLowerCase() === arrangement,
    );
  if (origin)
    items = items.filter((job) => job.origin.toLowerCase() === origin);

  if (sort === 'score') {
    items.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  } else if (sort === 'salary_desc') {
    items.sort(
      (a, b) =>
        (b.salaryMax ?? b.salaryMin ?? -1) - (a.salaryMax ?? a.salaryMin ?? -1),
    );
  } else if (sort === 'title_asc') {
    items.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    items.sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  }

  const total = items.length;
  const paged = items.slice(offset, offset + pageSize);

  return c.json({
    data: {
      items: paged,
      total,
      page,
      pageSize,
      facets: {
        categories: uniqueSorted(rows.map((r) => str(r, 'category'))),
        locations: uniqueSorted(rows.map((r) => str(r, 'location'))),
      },
    },
  });
});

jobsRoutes.get('/saved', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const rows = await db.all<Row>(
    `select j.*, c.name as company_name, c.industry as industry
     from saved_jobs s
     join jobs j on j.id = s.job_id
     left join companies c on c.id = j.company_id
     where s.user_id = ?
     order by s.created_at desc`,
    [userId],
  );
  const ctx = await scoreContext(db, userId);
  const savedSet = new Set(rows.map((r) => str(r, 'id')));
  return c.json({ data: rows.map((row) => scoreRow(row, ctx, savedSet)) });
});

jobsRoutes.get('/recommended', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const rows = await fetchAccessibleJobs(db, userId);
  const savedSet = await getSavedJobIds(db, userId);
  const ctx = await scoreContext(db, userId);
  const items = rows
    .map((row) => scoreRow(row, ctx, savedSet))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return c.json({ data: items });
});

jobsRoutes.get('/compare', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const idsParam = (c.req.query('ids') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  if (idsParam.length === 0) return c.json({ data: [] });
  const rows = await fetchAccessibleJobs(db, userId);
  const savedSet = await getSavedJobIds(db, userId);
  const ctx = await scoreContext(db, userId);
  const map = new Map(rows.map((r) => [str(r, 'id'), r]));
  const items = idsParam
    .map((jobId) => map.get(jobId))
    .filter((row): row is Row => Boolean(row))
    .map((row) => scoreRow(row, ctx, savedSet));
  return c.json({ data: items });
});

jobsRoutes.post('/', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = userJobSchema.parse(await c.req.json());
  const stamp = now();

  const company = await db.get<Row>(
    'select id from companies where lower(name) = ? and (origin = ? or created_by = ?) limit 1',
    [input.companyName.toLowerCase(), 'sample', userId],
  );
  let companyId = company ? str(company, 'id') : null;
  if (!companyId) {
    companyId = id();
    await db.run(
      `insert into companies (id, name, industry, description, website, headquarters, locations_json, size, logo_color, founded, origin, created_by, created_at)
       values (?, ?, '', 'Added with user job listing.', '', ?, ?, '', '#183F35', '', 'user', ?, ?)`,
      [
        companyId,
        input.companyName,
        input.location,
        JSON.stringify(input.location ? [input.location] : []),
        userId,
        stamp,
      ],
    );
  }

  const jobId = id();
  await db.run(
    `insert into jobs (id, company_id, title, location, arrangement, employment_type, level, category, salary_min, salary_max, currency, description, responsibilities, requirements, qualifications, skills_json, posted_at, apply_url, origin, created_by, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'user', ?, ?)`,
    [
      jobId,
      companyId,
      input.title,
      input.location,
      input.arrangement,
      input.employmentType,
      input.level,
      input.category,
      input.salaryMin,
      input.salaryMax,
      input.currency || 'USD',
      input.description,
      input.responsibilities,
      input.requirements,
      input.qualifications,
      JSON.stringify(input.skills),
      stamp,
      input.applyUrl,
      userId,
      stamp,
    ],
  );
  await recordActivity(
    db,
    userId,
    'job',
    `Added opportunity: ${input.title} at ${input.companyName}`,
    `/app/opportunities/${jobId}`,
  );
  return c.json({ data: { id: jobId } }, 201);
});

jobsRoutes.get('/:jobId', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const row = await db.get<Row>(
    `select j.*, c.name as company_name, c.industry as industry
     from jobs j
     left join companies c on c.id = j.company_id
     where j.id = ? and (j.origin in ('sample', 'live_api') or j.created_by = ?)`,
    [c.req.param('jobId'), userId],
  );
  if (!row)
    throw new HttpError(
      404,
      'not_found',
      'That opportunity is not in your workspace.',
    );
  const saved = Boolean(
    await db.get(
      'select job_id from saved_jobs where user_id = ? and job_id = ?',
      [userId, str(row, 'id')],
    ),
  );
  const ctx = await scoreContext(db, userId);
  const result = scoreRow(
    row,
    ctx,
    saved ? new Set([str(row, 'id')]) : new Set(),
  );
  return c.json({ data: result });
});

jobsRoutes.delete('/:jobId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from jobs where id = ? and created_by = ?', [
      c.req.param('jobId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(
      404,
      'not_found',
      'Only your own added opportunities can be deleted.',
    );
  return c.json({ data: { ok: true } });
});

jobsRoutes.post('/:jobId/save', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const jobId = c.req.param('jobId');
  const exists = await db.get(
    "select id, title from jobs where id = ? and (origin in ('sample', 'live_api') or created_by = ?)",
    [jobId, userId],
  );
  if (!exists) throw new HttpError(404, 'not_found', 'Opportunity not found.');
  await db.run(
    'insert into saved_jobs (user_id, job_id, created_at) values (?, ?, ?) on conflict do nothing',
    [userId, jobId, now()],
  );
  await notify(
    db,
    userId,
    'opportunities',
    'Opportunity saved',
    `Saved ${str(exists, 'title')} to your shortlist.`,
    `/app/opportunities/${jobId}`,
    `saved_job:${jobId}`,
  );
  return c.json({ data: { saved: true } });
});

jobsRoutes.delete('/:jobId/save', async (c) => {
  const userId = requireUser(c);
  await c
    .get('db')
    .run('delete from saved_jobs where user_id = ? and job_id = ?', [
      userId,
      c.req.param('jobId'),
    ]);
  return c.json({ data: { saved: false } });
});

jobsRoutes.post('/:jobId/score', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const jobId = c.req.param('jobId');
  const row = await db.get<Row>(
    `select j.*, c.name as company_name, c.industry as industry
     from jobs j left join companies c on c.id = j.company_id
     where j.id = ? and (j.origin in ('sample', 'live_api') or j.created_by = ?)`,
    [jobId, userId],
  );
  if (!row) throw new HttpError(404, 'not_found', 'Opportunity not found.');
  const ctx = await scoreContext(db, userId);
  const result = scoreJob({
    job: {
      title: str(row, 'title'),
      location: str(row, 'location'),
      arrangement: str(row, 'arrangement'),
      employmentType: str(row, 'employment_type'),
      level: str(row, 'level'),
      skills: parseJson<string[]>(row.skills_json, []),
      salaryMin: num(row, 'salary_min'),
      salaryMax: num(row, 'salary_max'),
      requirements: str(row, 'requirements'),
      qualifications: str(row, 'qualifications'),
      industry: str(row, 'industry'),
    },
    profile: ctx.profile,
    weights: ctx.weights,
  });
  await db.run(
    `insert into job_scores (user_id, job_id, score, breakdown, weights, computed_at)
     values (?, ?, ?, ?, ?, ?)
     on conflict (user_id, job_id) do update set score = excluded.score, breakdown = excluded.breakdown, weights = excluded.weights, computed_at = excluded.computed_at`,
    [
      userId,
      jobId,
      result.score,
      JSON.stringify(result),
      JSON.stringify(ctx.weights),
      now(),
    ],
  );
  return c.json({ data: result });
});

async function fetchAccessibleJobs(db: Db, userId: string): Promise<Row[]> {
  return db.all<Row>(
    `select j.*, c.name as company_name, c.industry as industry
     from jobs j
     left join companies c on c.id = j.company_id
     where j.origin in ('sample', 'live_api') or j.created_by = ?
     order by j.posted_at desc`,
    [userId],
  );
}

async function getSavedJobIds(db: Db, userId: string): Promise<Set<string>> {
  const rows = await db.all<Row>(
    'select job_id from saved_jobs where user_id = ?',
    [userId],
  );
  return new Set(rows.map((r) => str(r, 'job_id')));
}

function scoreRow(
  row: Row,
  ctx: Awaited<ReturnType<typeof scoreContext>>,
  savedSet: Set<string>,
) {
  const result = scoreJob({
    job: {
      title: str(row, 'title'),
      location: str(row, 'location'),
      arrangement: str(row, 'arrangement'),
      employmentType: str(row, 'employment_type'),
      level: str(row, 'level'),
      skills: parseJson<string[]>(row.skills_json, []),
      salaryMin: num(row, 'salary_min'),
      salaryMax: num(row, 'salary_max'),
      requirements: str(row, 'requirements'),
      qualifications: str(row, 'qualifications'),
      industry: str(row, 'industry'),
    },
    profile: ctx.profile,
    weights: ctx.weights,
  });
  return jobOf(row, {
    score: result.score,
    saved: savedSet.has(str(row, 'id')),
    breakdown: result,
  });
}

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean))).sort(
    (a, b) => a.localeCompare(b),
  );
}

function stripHtml(html: string): string {
  return (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
