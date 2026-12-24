import { scoreJob } from '@opact/shared';
import { Hono } from 'hono';
import { type AppVariables, requireUser } from '../auth';
import { scoreContext } from '../career-data';
import { bool, num, parseJson, type Row, str } from '../db';
import { jobOf } from '../present';

export const dashboardRoutes = new Hono<{ Variables: AppVariables }>();

dashboardRoutes.get('/dashboard', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');

  const profile = await db.get<Row>(
    'select * from profiles where user_id = ?',
    [userId],
  );
  const [expCount, eduCount, skillCount, goalCount, prefsRow] =
    await Promise.all([
      db.get<{ count: number }>(
        'select count(*) as count from experiences where user_id = ?',
        [userId],
      ),
      db.get<{ count: number }>(
        'select count(*) as count from education where user_id = ?',
        [userId],
      ),
      db.get<{ count: number }>(
        'select count(*) as count from skills where user_id = ?',
        [userId],
      ),
      db.get<{ count: number }>(
        'select count(*) as count from career_goals where user_id = ?',
        [userId],
      ),
      db.get<Row>('select * from career_preferences where user_id = ?', [
        userId,
      ]),
    ]);

  const checklist = [
    {
      key: 'headline',
      label: 'Professional headline',
      done: Boolean(str(profile, 'headline')),
    },
    {
      key: 'location',
      label: 'Primary location',
      done: Boolean(str(profile, 'location')),
    },
    {
      key: 'experience',
      label: 'Experience entry',
      done: Number(expCount?.count ?? 0) > 0,
    },
    {
      key: 'education',
      label: 'Education entry',
      done: Number(eduCount?.count ?? 0) > 0,
    },
    {
      key: 'skills',
      label: 'At least 3 skills',
      done: Number(skillCount?.count ?? 0) >= 3,
    },
    {
      key: 'roles',
      label: 'Desired roles',
      done: parseJson<string[]>(prefsRow?.desired_roles, []).length > 0,
    },
    {
      key: 'goals',
      label: 'Active career goal',
      done: Number(goalCount?.count ?? 0) > 0,
    },
  ];
  const completedCount = checklist.filter((item) => item.done).length;
  const profileProgress = Math.round((completedCount / checklist.length) * 100);

  const appRows = await db.all<Row>(
    'select status, count(*) as count from applications where user_id = ? group by status',
    [userId],
  );
  const statusCounts: Record<string, number> = {};
  let totalApplications = 0;
  for (const row of appRows) {
    const status = str(row, 'status');
    const count = Number(row.count) || 0;
    statusCounts[status] = count;
    totalApplications += count;
  }

  const nowIso = new Date().toISOString();
  const upcomingInterviews = await db.all<Row>(
    'select * from interviews where user_id = ? and scheduled_at >= ? order by scheduled_at asc limit 4',
    [userId, nowIso],
  );

  const openFollowUps = await db.all<Row>(
    `select f.*, c.full_name as contact_name, c.company_name
     from follow_ups f
     join contacts c on c.id = f.contact_id
     where f.user_id = ? and f.status = 'open'
     order by f.due_on asc limit 5`,
    [userId],
  );

  const recentActivity = await db.all<Row>(
    'select * from activity_events where user_id = ? order by created_at desc limit 8',
    [userId],
  );

  const ctx = await scoreContext(db, userId);
  const jobs = await db.all<Row>(
    `select j.*, c.name as company_name, c.industry as industry
     from jobs j
     left join companies c on c.id = j.company_id
     where j.origin = 'sample' or j.created_by = ?
     order by j.posted_at desc limit 20`,
    [userId],
  );
  const savedSet = new Set(
    (
      await db.all<Row>('select job_id from saved_jobs where user_id = ?', [
        userId,
      ])
    ).map((r) => str(r, 'job_id')),
  );
  const scoredJobs = jobs
    .map((row) => {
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
    })
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .slice(0, 4);

  const aiCreds = await db.get<{ count: number }>(
    'select count(*) as count from ai_credentials where user_id = ?',
    [userId],
  );

  const priorityTasks: {
    title: string;
    detail: string;
    href: string;
    kind: string;
  }[] = [];
  if (profileProgress < 100) {
    const nextItem = checklist.find((item) => !item.done);
    priorityTasks.push({
      title: `Complete ${nextItem?.label.toLowerCase() || 'your career profile'}`,
      detail: `Career profile is ${profileProgress}% complete. Adding this sharpens compatibility estimates.`,
      href: '/app/career/profile',
      kind: 'career',
    });
  }
  for (const fu of openFollowUps.slice(0, 2)) {
    priorityTasks.push({
      title: `Follow up with ${str(fu, 'contact_name')}`,
      detail: `${str(fu, 'note') || 'Scheduled check-in'} (due ${str(fu, 'due_on')})`,
      href: `/app/relationships/contacts/${str(fu, 'contact_id')}`,
      kind: 'relationship',
    });
  }
  for (const iv of upcomingInterviews.slice(0, 2)) {
    priorityTasks.push({
      title: `Prepare for ${str(iv, 'company_name')} interview`,
      detail: `${str(iv, 'role_title')} on ${str(iv, 'scheduled_at').slice(0, 10)}`,
      href: `/app/interviews/${str(iv, 'id')}/prep`,
      kind: 'interview',
    });
  }
  if (Number(aiCreds?.count ?? 0) === 0) {
    priorityTasks.push({
      title: 'Connect a BYOK AI provider (optional)',
      detail:
        'Add a Gemini, Groq, or OpenRouter key to unlock tailored CV, role, and interview guidance.',
      href: '/app/settings/ai',
      kind: 'ai',
    });
  }

  const recommendations: { title: string; reason: string; href: string }[] = [];
  if (scoredJobs[0] && scoredJobs[0].score != null) {
    recommendations.push({
      title: `Review ${scoredJobs[0].title} at ${scoredJobs[0].companyName || 'Listed company'}`,
      reason: `Highest current compatibility estimate (${Math.round(scoredJobs[0].score * 100)}) based on your profile and preferences.`,
      href: `/app/opportunities/${scoredJobs[0].id}`,
    });
  }
  if (totalApplications === 0) {
    recommendations.push({
      title: 'Start tracking an opportunity',
      reason:
        'Move a saved or user-added role into your Applications board to track deadlines and prep.',
      href: '/app/applications/board',
    });
  }
  if (Number(skillCount?.count ?? 0) > 0) {
    recommendations.push({
      title: 'Inspect skill gap analysis',
      reason:
        'Compare your recorded skills against target roles to focus your learning roadmap.',
      href: '/app/development/gaps',
    });
  }

  const unreadNotifs = await db.get<{ count: number }>(
    'select count(*) as count from notifications where user_id = ? and read_at is null',
    [userId],
  );

  return c.json({
    data: {
      greetingName: str(profile, 'full_name') || 'there',
      headline: str(profile, 'headline'),
      onboardingCompleted: bool(profile, 'onboarding_completed'),
      profileProgress,
      checklist,
      applications: {
        total: totalApplications,
        byStatus: statusCounts,
      },
      opportunities: scoredJobs,
      upcomingInterviews: upcomingInterviews.map((row) => ({
        id: str(row, 'id'),
        companyName: str(row, 'company_name'),
        roleTitle: str(row, 'role_title'),
        scheduledAt: str(row, 'scheduled_at'),
        format: str(row, 'format'),
      })),
      followUps: openFollowUps.map((row) => ({
        id: str(row, 'id'),
        contactId: str(row, 'contact_id'),
        contactName: str(row, 'contact_name'),
        companyName: str(row, 'company_name'),
        dueOn: str(row, 'due_on'),
        note: str(row, 'note'),
      })),
      recentActivity: recentActivity.map((row) => ({
        id: str(row, 'id'),
        kind: str(row, 'kind'),
        summary: str(row, 'summary'),
        href: str(row, 'href'),
        createdAt: str(row, 'created_at'),
      })),
      priorityTasks,
      recommendations,
      unreadNotifications: Number(unreadNotifs?.count ?? 0),
      hasAiProvider: Number(aiCreds?.count ?? 0) > 0,
    },
  });
});

dashboardRoutes.get('/search', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const q = (c.req.query('q') || '').trim().toLowerCase();
  if (!q) {
    return c.json({
      data: {
        jobs: [],
        companies: [],
        people: [],
        contacts: [],
        applications: [],
      },
    });
  }
  const like = `%${q}%`;

  const [jobs, companies, people, contacts, applications] = await Promise.all([
    db.all<Row>(
      `select j.id, j.title, j.location, j.origin, c.name as company_name
       from jobs j left join companies c on c.id = j.company_id
       where (j.origin = 'sample' or j.created_by = ?) and (lower(j.title) like ? or lower(coalesce(c.name, '')) like ?)
       limit 6`,
      [userId, like, like],
    ),
    db.all<Row>(
      `select id, name, industry, headquarters, origin from companies
       where (origin = 'sample' or created_by = ?) and (lower(name) like ? or lower(industry) like ?)
       limit 6`,
      [userId, like, like],
    ),
    db.all<Row>(
      `select p.id, p.full_name, p.title, c.name as company_name
       from people p join companies c on c.id = p.company_id
       where (c.origin = 'sample' or c.created_by = ?) and (lower(p.full_name) like ? or lower(p.title) like ?)
       limit 6`,
      [userId, like, like],
    ),
    db.all<Row>(
      `select id, full_name, company_name, title from contacts
       where user_id = ? and (lower(full_name) like ? or lower(company_name) like ?)
       limit 6`,
      [userId, like, like],
    ),
    db.all<Row>(
      `select id, company_name, role_title, status from applications
       where user_id = ? and (lower(company_name) like ? or lower(role_title) like ?)
       limit 6`,
      [userId, like, like],
    ),
  ]);

  return c.json({
    data: {
      jobs: jobs.map((r) => ({
        id: str(r, 'id'),
        title: str(r, 'title'),
        subtitle: `${str(r, 'company_name') || 'Independent listing'} · ${str(r, 'location') || 'Unspecified'}`,
        href: `/app/opportunities/${str(r, 'id')}`,
      })),
      companies: companies.map((r) => ({
        id: str(r, 'id'),
        title: str(r, 'name'),
        subtitle: `${str(r, 'industry')} · ${str(r, 'headquarters')}`,
        href: `/app/companies/${str(r, 'id')}`,
      })),
      people: people.map((r) => ({
        id: str(r, 'id'),
        title: str(r, 'full_name'),
        subtitle: `${str(r, 'title')} at ${str(r, 'company_name')}`,
        href: `/app/people/${str(r, 'id')}`,
      })),
      contacts: contacts.map((r) => ({
        id: str(r, 'id'),
        title: str(r, 'full_name'),
        subtitle: `${str(r, 'title') || 'Contact'}${str(r, 'company_name') ? ` · ${str(r, 'company_name')}` : ''}`,
        href: `/app/relationships/contacts/${str(r, 'id')}`,
      })),
      applications: applications.map((r) => ({
        id: str(r, 'id'),
        title: `${str(r, 'role_title')} — ${str(r, 'company_name')}`,
        subtitle: `Stage: ${str(r, 'status')}`,
        href: `/app/applications/${str(r, 'id')}`,
      })),
    },
  });
});
