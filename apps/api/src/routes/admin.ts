import { Hono } from 'hono';
import { z } from 'zod';
import {
  type AppVariables,
  createSession,
  notify,
  readCookie,
  requireAdmin,
  setSessionCookie,
} from '../auth';
import { sha256 } from '../crypto';
import { id, now, parseJson, type Row, str } from '../db';
import { HttpError } from '../http';
import { profileOf } from '../present';

export const adminRoutes = new Hono<{ Variables: AppVariables }>();
export const publicRoutes = new Hono<{ Variables: AppVariables }>();

publicRoutes.get('/legal/:slug', async (c) => {
  const slug = c.req.param('slug');
  if (slug !== 'terms' && slug !== 'privacy') {
    throw new HttpError(404, 'not_found', 'Document not found.');
  }
  const row = await c
    .get('db')
    .get<Row>('select * from site_documents where slug = ?', [slug]);
  if (!row) throw new HttpError(404, 'not_found', 'Document not found.');
  return c.json({
    data: {
      slug: str(row, 'slug'),
      title: str(row, 'title'),
      content: str(row, 'content'),
      updatedAt: str(row, 'updated_at'),
    },
  });
});

adminRoutes.get('/overview', async (c) => {
  requireAdmin(c);
  const db = c.get('db');
  const [
    usersCount,
    verifiedCount,
    onboardedCount,
    appsCount,
    jobsCount,
    liveJobsCount,
    companiesCount,
    aiCount,
    contactsCount,
    interviewsCount,
    offersCount,
    filesCount,
    appStageRows,
    aiProvRows,
    jobArrRows,
    topSkillRows,
    recentUserRows,
    recentAppRows,
    logs,
  ] = await Promise.all([
    db.get<{ count: number }>('select count(*) as count from users'),
    db.get<{ count: number }>(
      'select count(*) as count from users where email_verified = 1',
    ),
    db.get<{ count: number }>(
      'select count(*) as count from profiles where onboarding_completed = 1',
    ),
    db.get<{ count: number }>('select count(*) as count from applications'),
    db.get<{ count: number }>('select count(*) as count from jobs'),
    db.get<{ count: number }>(
      "select count(*) as count from jobs where origin = 'live_api'",
    ),
    db.get<{ count: number }>('select count(*) as count from companies'),
    db.get<{ count: number }>('select count(*) as count from ai_usage'),
    db.get<{ count: number }>('select count(*) as count from contacts'),
    db.get<{ count: number }>('select count(*) as count from interviews'),
    db.get<{ count: number }>('select count(*) as count from job_offers'),
    db.get<{ count: number }>('select count(*) as count from files'),
    db.all<{ status: string; count: number }>(
      'select status, count(*) as count from applications group by status',
    ),
    db.all<{ provider: string; count: number; chars: number }>(
      'select provider, count(*) as count, coalesce(sum(prompt_chars + completion_chars), 0) as chars from ai_usage group by provider',
    ),
    db.all<{ arrangement: string; count: number }>(
      'select arrangement, count(*) as count from jobs group by arrangement',
    ),
    db.all<{ name: string; count: number }>(
      'select name, count(*) as count from skills group by name order by count desc limit 8',
    ),
    db.all<{ created_at: string }>(
      'select created_at from users order by created_at desc limit 200',
    ),
    db.all<{ created_at: string }>(
      'select created_at from applications order by created_at desc limit 500',
    ),
    db.all<Row>(
      'select * from admin_audit_logs order by created_at desc limit 20',
    ),
  ]);

  const stages = [
    'interested',
    'preparing',
    'applied',
    'assessment',
    'interview',
    'offer',
    'rejected',
  ];
  const stageMap = new Map(
    appStageRows.map((r) => [r.status, Number(r.count ?? 0)]),
  );
  const applicationFunnel = stages.map((stage) => ({
    stage,
    count: stageMap.get(stage) ?? 0,
  }));

  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    days.push(d);
  }
  const recentActivity = days.map((date) => ({
    date,
    signups: recentUserRows.filter((u) => u.created_at.slice(0, 10) === date)
      .length,
    applications: recentAppRows.filter(
      (a) => a.created_at.slice(0, 10) === date,
    ).length,
  }));

  return c.json({
    data: {
      stats: {
        users: Number(usersCount?.count ?? 0),
        verifiedUsers: Number(verifiedCount?.count ?? 0),
        onboardingCompleted: Number(onboardedCount?.count ?? 0),
        applications: Number(appsCount?.count ?? 0),
        jobs: Number(jobsCount?.count ?? 0),
        liveJobs: Number(liveJobsCount?.count ?? 0),
        companies: Number(companiesCount?.count ?? 0),
        aiRequests: Number(aiCount?.count ?? 0),
        contacts: Number(contactsCount?.count ?? 0),
        interviews: Number(interviewsCount?.count ?? 0),
        offers: Number(offersCount?.count ?? 0),
        cvUploads: Number(filesCount?.count ?? 0),
      },
      applicationFunnel,
      aiByProvider: aiProvRows.map((r) => ({
        provider: r.provider,
        requests: Number(r.count ?? 0),
        totalChars: Number(r.chars ?? 0),
      })),
      jobsByArrangement: jobArrRows.map((r) => ({
        arrangement: r.arrangement || 'unspecified',
        count: Number(r.count ?? 0),
      })),
      topSkills: topSkillRows.map((r) => ({
        name: r.name,
        count: Number(r.count ?? 0),
      })),
      recentActivity,
      integrations: {
        databaseDriver:
          process.env.DATABASE_DRIVER === 'postgres'
            ? 'postgres'
            : 'local (sqlite)',
        encryptionConfigured: Boolean(c.get('encryptionKey')),
        googleOAuthConfigured: Boolean(
          process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
        ),
        resendConfigured: Boolean(process.env.RESEND_API_KEY),
        adzunaConfigured: Boolean(
          process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY,
        ),
        supabaseStorageConfigured: Boolean(
          process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
        ),
      },
      auditLogs: logs.map((l) => ({
        id: str(l, 'id'),
        action: str(l, 'action'),
        target: str(l, 'target'),
        detail: str(l, 'detail'),
        createdAt: str(l, 'created_at'),
      })),
    },
  });
});

adminRoutes.get('/users', async (c) => {
  requireAdmin(c);
  const q = (c.req.query('q') || '').trim().toLowerCase();
  const rows = await c.get('db').all<Row>(
    `select u.id, u.email, u.email_verified, u.role, u.status, u.created_at,
            p.full_name, p.headline, p.location, p.onboarding_completed,
            s.plan_id
     from users u
     left join profiles p on p.user_id = u.id
     left join subscriptions s on s.user_id = u.id
     order by u.created_at desc`,
  );
  let items = rows.map((r) => ({
    id: str(r, 'id'),
    email: str(r, 'email'),
    emailVerified: Number(r.email_verified) === 1,
    role: str(r, 'role') || 'user',
    status: str(r, 'status') || 'active',
    fullName: str(r, 'full_name'),
    headline: str(r, 'headline'),
    location: str(r, 'location'),
    onboardingCompleted: Number(r.onboarding_completed) === 1,
    planId: str(r, 'plan_id') || 'free',
    createdAt: str(r, 'created_at'),
  }));
  if (q) {
    items = items.filter((u) =>
      `${u.email} ${u.fullName} ${u.headline}`.toLowerCase().includes(q),
    );
  }
  return c.json({ data: items });
});

adminRoutes.patch('/users/:userId', async (c) => {
  const adminId = requireAdmin(c);
  const targetId = c.req.param('userId');
  const db = c.get('db');
  const body = z
    .object({
      role: z.enum(['user', 'admin']).optional(),
      status: z.enum(['active', 'suspended']).optional(),
      emailVerified: z.boolean().optional(),
      planId: z.enum(['free', 'plus', 'pro']).optional(),
    })
    .parse(await c.req.json());

  if (
    targetId === adminId &&
    (body.role === 'user' || body.status === 'suspended')
  ) {
    throw new HttpError(
      400,
      'invalid',
      'You cannot demote or suspend your own active admin account.',
    );
  }

  const user = await db.get<Row>('select * from users where id = ?', [
    targetId,
  ]);
  if (!user) throw new HttpError(404, 'not_found', 'User not found.');

  await db.run(
    'update users set role = ?, status = ?, email_verified = ?, updated_at = ? where id = ?',
    [
      body.role ?? str(user, 'role'),
      body.status ?? str(user, 'status'),
      body.emailVerified === undefined
        ? Number(user.email_verified)
        : body.emailVerified
          ? 1
          : 0,
      now(),
      targetId,
    ],
  );
  if (body.planId) {
    await db.run(
      'update subscriptions set plan_id = ?, updated_at = ? where user_id = ?',
      [body.planId, now(), targetId],
    );
  }
  if (body.status === 'suspended') {
    await db.run('delete from sessions where user_id = ?', [targetId]);
  }
  await db.run(
    'insert into admin_audit_logs (id, admin_user_id, action, target, detail, created_at) values (?, ?, ?, ?, ?, ?)',
    [
      id(),
      adminId,
      'update_user',
      str(user, 'email'),
      JSON.stringify(body),
      now(),
    ],
  );
  return c.json({ data: { ok: true } });
});

adminRoutes.delete('/users/:userId', async (c) => {
  const adminId = requireAdmin(c);
  const targetId = c.req.param('userId');
  if (targetId === adminId) {
    throw new HttpError(
      400,
      'invalid',
      'You cannot delete your own active admin account.',
    );
  }
  const db = c.get('db');
  const target = await db.get<Row>('select email from users where id = ?', [
    targetId,
  ]);
  if (!target) throw new HttpError(404, 'not_found', 'User not found.');
  await db.run('delete from users where id = ?', [targetId]);
  await db.run(
    'insert into admin_audit_logs (id, admin_user_id, action, target, detail, created_at) values (?, ?, ?, ?, ?, ?)',
    [
      id(),
      adminId,
      'delete_user',
      str(target, 'email'),
      'Deleted via admin console',
      now(),
    ],
  );
  return c.json({ data: { ok: true } });
});

adminRoutes.post('/notifications/broadcast', async (c) => {
  const adminId = requireAdmin(c);
  const db = c.get('db');
  const input = z
    .object({
      targetUserId: z.string().nullable().default(null),
      category: z
        .enum(['system', 'opportunities', 'ai', 'networking'])
        .default('system'),
      title: z.string().trim().min(1).max(160),
      body: z.string().trim().max(1000).default(''),
      href: z.string().trim().max(240).default('/app'),
    })
    .parse(await c.req.json());

  const targets = input.targetUserId
    ? [{ id: input.targetUserId }]
    : await db.all<{ id: string }>(
        "select id from users where status = 'active'",
      );

  for (const u of targets) {
    await notify(db, u.id, input.category, input.title, input.body, input.href);
  }
  await db.run(
    'insert into admin_audit_logs (id, admin_user_id, action, target, detail, created_at) values (?, ?, ?, ?, ?, ?)',
    [
      id(),
      adminId,
      'broadcast_notification',
      input.targetUserId || 'all_users',
      `${input.title} (${targets.length} recipients)`,
      now(),
    ],
  );
  return c.json({ data: { sentCount: targets.length } });
});

adminRoutes.get('/legal', async (c) => {
  requireAdmin(c);
  const rows = await c
    .get('db')
    .all<Row>('select * from site_documents order by slug asc');
  return c.json({
    data: rows.map((r) => ({
      slug: str(r, 'slug'),
      title: str(r, 'title'),
      content: str(r, 'content'),
      updatedAt: str(r, 'updated_at'),
    })),
  });
});

adminRoutes.put('/legal/:slug', async (c) => {
  const adminId = requireAdmin(c);
  const slug = c.req.param('slug');
  if (slug !== 'terms' && slug !== 'privacy') {
    throw new HttpError(
      404,
      'not_found',
      'Document slug must be terms or privacy.',
    );
  }
  const input = z
    .object({
      title: z.string().trim().min(1).max(160),
      content: z.string().trim().min(1).max(50000),
    })
    .parse(await c.req.json());
  const db = c.get('db');
  const stamp = now();
  await db.run(
    `insert into site_documents (slug, title, content, updated_by, updated_at)
     values (?, ?, ?, ?, ?)
     on conflict (slug) do update set title = excluded.title, content = excluded.content, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
    [slug, input.title, input.content, adminId, stamp],
  );
  await db.run(
    'insert into admin_audit_logs (id, admin_user_id, action, target, detail, created_at) values (?, ?, ?, ?, ?, ?)',
    [id(), adminId, 'update_legal_doc', slug, input.title, stamp],
  );
  return c.json({ data: { ok: true, updatedAt: stamp } });
});

adminRoutes.get('/users/:userId/workspace', async (c) => {
  requireAdmin(c);
  const targetId = c.req.param('userId');
  const db = c.get('db');
  const user = await db.get<Row>(
    'select id, email, email_verified, role, status, created_at from users where id = ?',
    [targetId],
  );
  if (!user) throw new HttpError(404, 'not_found', 'User not found.');

  const [
    profile,
    skills,
    experiences,
    education,
    projects,
    certifications,
    goals,
    preferences,
    applications,
    interviews,
    offers,
    contacts,
    followUps,
    threads,
    aiConversations,
    aiUsage,
    files,
  ] = await Promise.all([
    db.get<Row>('select * from profiles where user_id = ?', [targetId]),
    db.all<Row>(
      'select * from skills where user_id = ? order by sort_order asc',
      [targetId],
    ),
    db.all<Row>(
      'select * from experiences where user_id = ? order by sort_order asc',
      [targetId],
    ),
    db.all<Row>(
      'select * from education where user_id = ? order by sort_order asc',
      [targetId],
    ),
    db.all<Row>(
      'select * from projects where user_id = ? order by sort_order asc',
      [targetId],
    ),
    db.all<Row>(
      'select * from certifications where user_id = ? order by sort_order asc',
      [targetId],
    ),
    db.all<Row>(
      'select * from career_goals where user_id = ? order by created_at desc',
      [targetId],
    ),
    db.get<Row>('select * from career_preferences where user_id = ?', [
      targetId,
    ]),
    db.all<Row>(
      'select * from applications where user_id = ? order by updated_at desc',
      [targetId],
    ),
    db.all<Row>(
      'select * from interviews where user_id = ? order by scheduled_at desc',
      [targetId],
    ),
    db.all<Row>(
      'select * from job_offers where user_id = ? order by created_at desc',
      [targetId],
    ),
    db.all<Row>(
      'select * from contacts where user_id = ? order by full_name asc',
      [targetId],
    ),
    db.all<Row>(
      'select * from follow_ups where user_id = ? order by due_on asc',
      [targetId],
    ),
    db.all<Row>(
      'select * from inbox_threads where user_id = ? order by updated_at desc',
      [targetId],
    ),
    db.all<Row>(
      'select * from ai_conversations where user_id = ? order by updated_at desc',
      [targetId],
    ),
    db.all<Row>(
      'select * from ai_usage where user_id = ? order by created_at desc limit 20',
      [targetId],
    ),
    db.all<Row>(
      'select id, name, mime, size, created_at from files where user_id = ? order by created_at desc',
      [targetId],
    ),
  ]);

  return c.json({
    data: {
      user: {
        id: str(user, 'id'),
        email: str(user, 'email'),
        emailVerified: Number(user.email_verified) === 1,
        role: str(user, 'role') || 'user',
        status: str(user, 'status') || 'active',
        createdAt: str(user, 'created_at'),
      },
      profile: profile ? profileOf(profile) : null,
      preferences: preferences
        ? {
            desiredRoles: parseJson<string[]>(
              preferences.desired_roles_json,
              [],
            ),
            industries: parseJson<string[]>(preferences.industries_json, []),
            locations: parseJson<string[]>(preferences.locations_json, []),
            salaryMin:
              preferences.salary_min === null
                ? null
                : Number(preferences.salary_min),
            salaryMax:
              preferences.salary_max === null
                ? null
                : Number(preferences.salary_max),
          }
        : null,
      skills: skills.map((s) => ({
        id: str(s, 'id'),
        name: str(s, 'name'),
        level: Number(s.level ?? 3),
        category: str(s, 'category'),
      })),
      experiences: experiences.map((e) => ({
        id: str(e, 'id'),
        title: str(e, 'title'),
        organization: str(e, 'organization'),
        startDate: str(e, 'start_date'),
        endDate: str(e, 'end_date'),
        current: Number(e.is_current) === 1,
      })),
      education: education.map((ed) => ({
        id: str(ed, 'id'),
        school: str(ed, 'school'),
        credential: str(ed, 'credential'),
        field: str(ed, 'field'),
      })),
      projects: projects.map((p) => ({
        id: str(p, 'id'),
        name: str(p, 'name'),
        role: str(p, 'role'),
        url: str(p, 'url'),
      })),
      certifications: certifications.map((ct) => ({
        id: str(ct, 'id'),
        name: str(ct, 'name'),
        issuer: str(ct, 'issuer'),
      })),
      goals: goals.map((g) => ({
        id: str(g, 'id'),
        title: str(g, 'title'),
        status: str(g, 'status'),
      })),
      applications: applications.map((a) => ({
        id: str(a, 'id'),
        companyName: str(a, 'company_name'),
        roleTitle: str(a, 'role_title'),
        status: str(a, 'status'),
        appliedAt: str(a, 'created_at'),
      })),
      interviews: interviews.map((iv) => ({
        id: str(iv, 'id'),
        companyName: str(iv, 'company_name'),
        roleTitle: str(iv, 'role_title'),
        scheduledAt: str(iv, 'scheduled_at'),
        format: str(iv, 'format'),
      })),
      offers: offers.map((of) => ({
        id: str(of, 'id'),
        companyName: str(of, 'company_name'),
        roleTitle: str(of, 'role_title'),
        baseSalary: Number(of.base_salary ?? 0),
        currency: str(of, 'currency'),
        status: str(of, 'arrangement') || 'recorded',
      })),
      contacts: contacts.map((ct) => ({
        id: str(ct, 'id'),
        fullName: str(ct, 'full_name'),
        companyName: str(ct, 'company_name'),
        email: str(ct, 'email'),
      })),
      followUps: followUps.map((f) => ({
        id: str(f, 'id'),
        dueOn: str(f, 'due_on'),
        note: str(f, 'note'),
        status: str(f, 'status'),
      })),
      threads: threads.map((t) => ({
        id: str(t, 'id'),
        subject: str(t, 'subject'),
        participantName: '',
        updatedAt: str(t, 'updated_at'),
      })),
      aiConversations: aiConversations.map((ac) => ({
        id: str(ac, 'id'),
        title: str(ac, 'title'),
        updatedAt: str(ac, 'updated_at'),
      })),
      aiUsage: aiUsage.map((u) => ({
        id: str(u, 'id'),
        provider: str(u, 'provider'),
        model: str(u, 'model'),
        createdAt: str(u, 'created_at'),
      })),
      files: files.map((f) => ({
        id: str(f, 'id'),
        name: str(f, 'name'),
        mime: str(f, 'mime'),
        size: Number(f.size ?? 0),
        createdAt: str(f, 'created_at'),
      })),
    },
  });
});

adminRoutes.patch('/users/:userId/profile', async (c) => {
  const adminId = requireAdmin(c);
  const targetId = c.req.param('userId');
  const db = c.get('db');
  const body = z
    .object({
      fullName: z.string().trim().max(120).optional(),
      headline: z.string().trim().max(200).optional(),
      location: z.string().trim().max(120).optional(),
      summary: z.string().trim().max(4000).optional(),
      openToWork: z.boolean().optional(),
      discoverable: z.boolean().optional(),
      onboardingCompleted: z.boolean().optional(),
    })
    .parse(await c.req.json());
  const existing = await db.get<Row>(
    'select * from profiles where user_id = ?',
    [targetId],
  );
  if (!existing) throw new HttpError(404, 'not_found', 'Profile not found.');
  await db.run(
    `update profiles set full_name = ?, headline = ?, location = ?, summary = ?, open_to_work = ?, discoverable = ?, onboarding_completed = ?, updated_at = ? where user_id = ?`,
    [
      body.fullName ?? str(existing, 'full_name'),
      body.headline ?? str(existing, 'headline'),
      body.location ?? str(existing, 'location'),
      body.summary ?? str(existing, 'summary'),
      body.openToWork === undefined
        ? Number(existing.open_to_work)
        : body.openToWork
          ? 1
          : 0,
      body.discoverable === undefined
        ? Number(existing.discoverable ?? 1)
        : body.discoverable
          ? 1
          : 0,
      body.onboardingCompleted === undefined
        ? Number(existing.onboarding_completed)
        : body.onboardingCompleted
          ? 1
          : 0,
      now(),
      targetId,
    ],
  );
  await db.run(
    'insert into admin_audit_logs (id, admin_user_id, action, target, detail, created_at) values (?, ?, ?, ?, ?, ?)',
    [
      id(),
      adminId,
      'edit_user_profile',
      targetId,
      'Updated user profile',
      now(),
    ],
  );
  return c.json({ data: { ok: true } });
});

const ALLOWED_ADMIN_TABLES: Record<string, string> = {
  skills: 'skills',
  experiences: 'experiences',
  education: 'education',
  projects: 'projects',
  certifications: 'certifications',
  applications: 'applications',
  contacts: 'contacts',
  interviews: 'interviews',
  offers: 'job_offers',
  ai_conversations: 'ai_conversations',
  inbox_threads: 'inbox_threads',
};

adminRoutes.delete('/users/:userId/records/:kind/:recordId', async (c) => {
  const adminId = requireAdmin(c);
  const { userId: targetId, kind, recordId } = c.req.param();
  const table = ALLOWED_ADMIN_TABLES[kind];
  if (!table) throw new HttpError(400, 'invalid', 'Invalid record type.');
  const db = c.get('db');
  const res = await db.run(
    `delete from ${table} where id = ? and user_id = ?`,
    [recordId, targetId],
  );
  if (!res.changes) throw new HttpError(404, 'not_found', 'Record not found.');
  await db.run(
    'insert into admin_audit_logs (id, admin_user_id, action, target, detail, created_at) values (?, ?, ?, ?, ?, ?)',
    [
      id(),
      adminId,
      'delete_user_record',
      targetId,
      `${table}:${recordId}`,
      now(),
    ],
  );
  return c.json({ data: { ok: true } });
});

adminRoutes.post('/users/:userId/impersonate', async (c) => {
  const adminId = requireAdmin(c);
  const targetId = c.req.param('userId');
  const db = c.get('db');
  const target = await db.get<Row>('select email from users where id = ?', [
    targetId,
  ]);
  if (!target) throw new HttpError(404, 'not_found', 'User not found.');
  const currentAdminToken = readCookie(
    c.req.header('cookie') || '',
    'opact_session',
  );
  await createSession(c, targetId);
  if (currentAdminToken) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    c.header(
      'set-cookie',
      `opact_admin_origin=${encodeURIComponent(currentAdminToken)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 6}${secure}`,
      { append: true },
    );
  }
  await db.run(
    'insert into admin_audit_logs (id, admin_user_id, action, target, detail, created_at) values (?, ?, ?, ?, ?, ?)',
    [
      id(),
      adminId,
      'impersonate_user',
      str(target, 'email'),
      `Entered workspace (${targetId})`,
      now(),
    ],
  );
  return c.json({ data: { ok: true } });
});

adminRoutes.post('/stop-impersonate', async (c) => {
  const db = c.get('db');
  const cookieHeader = c.req.header('cookie') || '';
  const originToken = readCookie(cookieHeader, 'opact_admin_origin');
  const currentToken = readCookie(cookieHeader, 'opact_session');
  if (!originToken) {
    throw new HttpError(400, 'not_impersonating', 'No active admin session.');
  }
  const row = await db.get<{ user_id: string; role: string }>(
    `select s.user_id, u.role from sessions s join users u on u.id = s.user_id where s.token_hash = ? and s.expires_at > ? and u.status = 'active'`,
    [sha256(originToken), now()],
  );
  if (row?.role !== 'admin') {
    throw new HttpError(403, 'forbidden', 'Admin session expired or invalid.');
  }
  if (currentToken && currentToken !== originToken) {
    await db.run('delete from sessions where token_hash = ?', [
      sha256(currentToken),
    ]);
  }
  setSessionCookie(c, originToken);
  c.header(
    'set-cookie',
    'opact_admin_origin=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0',
    { append: true },
  );
  return c.json({ data: { ok: true } });
});
