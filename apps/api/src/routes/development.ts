import { Hono } from 'hono';
import { z } from 'zod';
import {
  type AppVariables,
  notify,
  recordActivity,
  requireUser,
} from '../auth';
import { id, now, parseJson, type Row, str } from '../db';
import { HttpError } from '../http';

export const developmentRoutes = new Hono<{ Variables: AppVariables }>();

const assessmentSchema = z.object({
  skillName: z.string().trim().min(1).max(80),
  level: z.number().int().min(1).max(5),
  note: z.string().trim().max(1000).default(''),
  assessedOn: z.string().trim().min(4).max(20),
});

const resourceSchema = z.object({
  title: z.string().trim().min(1).max(160),
  url: z.string().trim().url().max(400),
  skillName: z.string().trim().max(80).default(''),
  kind: z
    .enum(['article', 'course', 'reference', 'book', 'video'])
    .default('article'),
});

const progressSchema = z.object({
  status: z.enum(['planned', 'in_progress', 'completed']),
  note: z.string().trim().max(1000).default(''),
});

const milestoneSchema = z.object({
  title: z.string().trim().min(1).max(160),
  detail: z.string().trim().max(2000).default(''),
  occurredOn: z.string().trim().max(20).default(''),
});

developmentRoutes.get('/overview', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [skills, assessments, progress, milestones, goals] = await Promise.all([
    db.all<Row>('select * from skills where user_id = ? order by level desc', [
      userId,
    ]),
    db.all<Row>(
      'select * from skill_assessments where user_id = ? order by assessed_on desc limit 6',
      [userId],
    ),
    db.all<Row>(
      'select status, count(*) as count from learning_progress where user_id = ? group by status',
      [userId],
    ),
    db.all<Row>(
      'select * from career_milestones where user_id = ? order by occurred_on desc, created_at desc limit 5',
      [userId],
    ),
    db.all<Row>(
      "select * from career_goals where user_id = ? and status = 'active'",
      [userId],
    ),
  ]);

  const learningCounts: Record<string, number> = {
    planned: 0,
    in_progress: 0,
    completed: 0,
  };
  for (const row of progress) {
    learningCounts[str(row, 'status')] = Number(row.count) || 0;
  }

  return c.json({
    data: {
      skillsCount: skills.length,
      averageSkillLevel:
        skills.length > 0
          ? Math.round(
              (skills.reduce((sum, s) => sum + (Number(s.level) || 0), 0) /
                skills.length) *
                10,
            ) / 10
          : 0,
      recentAssessments: assessments.map(assessmentOf),
      learningCounts,
      recentMilestones: milestones.map(milestoneOf),
      activeGoalsCount: goals.length,
    },
  });
});

developmentRoutes.get('/assessments', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from skill_assessments where user_id = ? order by assessed_on desc',
      [userId],
    );
  return c.json({ data: rows.map(assessmentOf) });
});

developmentRoutes.post('/assessments', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = assessmentSchema.parse(await c.req.json());
  const assessId = id();
  await db.run(
    'insert into skill_assessments (id, user_id, skill_name, level, note, assessed_on) values (?, ?, ?, ?, ?, ?)',
    [
      assessId,
      userId,
      input.skillName,
      input.level,
      input.note,
      input.assessedOn,
    ],
  );
  const existingSkill = await db.get<Row>(
    'select id from skills where user_id = ? and lower(name) = ?',
    [userId, input.skillName.toLowerCase()],
  );
  if (existingSkill) {
    await db.run('update skills set level = ? where id = ? and user_id = ?', [
      input.level,
      str(existingSkill, 'id'),
      userId,
    ]);
  } else {
    const count = await db.get<{ count: number }>(
      'select count(*) as count from skills where user_id = ?',
      [userId],
    );
    await db.run(
      'insert into skills (id, user_id, name, level, category, sort_order) values (?, ?, ?, ?, ?, ?)',
      [
        id(),
        userId,
        input.skillName,
        input.level,
        'Assessed',
        Number(count?.count ?? 0),
      ],
    );
  }
  return c.json({ data: { id: assessId } }, 201);
});

developmentRoutes.delete('/assessments/:assessmentId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from skill_assessments where id = ? and user_id = ?', [
      c.req.param('assessmentId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Assessment not found.');
  return c.json({ data: { ok: true } });
});

developmentRoutes.get('/gaps', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [userSkillsRows, savedJobs, allJobs, prefs] = await Promise.all([
    db.all<Row>('select name, level from skills where user_id = ?', [userId]),
    db.all<Row>(
      `select j.id, j.title, j.skills_json, c.name as company_name
       from saved_jobs s join jobs j on j.id = s.job_id left join companies c on c.id = j.company_id
       where s.user_id = ?`,
      [userId],
    ),
    db.all<Row>(
      `select j.id, j.title, j.skills_json, c.name as company_name
       from jobs j left join companies c on c.id = j.company_id
       where j.origin = 'sample' or j.created_by = ?`,
      [userId],
    ),
    db.get<Row>(
      'select desired_roles from career_preferences where user_id = ?',
      [userId],
    ),
  ]);

  const userSkillMap = new Map(
    userSkillsRows.map((r) => [
      str(r, 'name').toLowerCase(),
      Number(r.level) || 3,
    ]),
  );
  const desiredRoles = parseJson<string[]>(prefs?.desired_roles, []).map((r) =>
    r.toLowerCase(),
  );

  const targetJobs =
    savedJobs.length > 0
      ? savedJobs
      : allJobs.filter((j) =>
          desiredRoles.length === 0
            ? true
            : desiredRoles.some(
                (role) =>
                  str(j, 'title').toLowerCase().includes(role) ||
                  role.includes(str(j, 'title').toLowerCase()),
              ),
        );

  const demand = new Map<string, { name: string; roles: string[] }>();
  for (const job of targetJobs) {
    const jobSkills = parseJson<string[]>(job.skills_json, []);
    const label = `${str(job, 'title')} (${str(job, 'company_name') || 'Listed'})`;
    for (const sk of jobSkills) {
      const key = sk.toLowerCase();
      const entry = demand.get(key) ?? { name: sk, roles: [] };
      if (!entry.roles.includes(label)) entry.roles.push(label);
      demand.set(key, entry);
    }
  }

  const missing: {
    skill: string;
    demandedBy: string[];
    currentLevel: number;
  }[] = [];
  const strengthening: {
    skill: string;
    demandedBy: string[];
    currentLevel: number;
  }[] = [];
  const covered: {
    skill: string;
    demandedBy: string[];
    currentLevel: number;
  }[] = [];

  for (const [key, info] of demand.entries()) {
    const level = userSkillMap.get(key) ?? 0;
    if (level === 0)
      missing.push({
        skill: info.name,
        demandedBy: info.roles,
        currentLevel: 0,
      });
    else if (level < 4)
      strengthening.push({
        skill: info.name,
        demandedBy: info.roles,
        currentLevel: level,
      });
    else
      covered.push({
        skill: info.name,
        demandedBy: info.roles,
        currentLevel: level,
      });
  }

  return c.json({
    data: {
      basis: savedJobs.length > 0 ? 'saved_jobs' : 'target_roles_and_catalog',
      targetCount: targetJobs.length,
      missing,
      strengthening,
      covered,
    },
  });
});

developmentRoutes.get('/roadmap', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [goals, resources, progress] = await Promise.all([
    db.all<Row>(
      'select * from career_goals where user_id = ? order by created_at desc',
      [userId],
    ),
    db.all<Row>(
      "select * from learning_resources where origin = 'curated' or user_id = ?",
      [userId],
    ),
    db.all<Row>('select * from learning_progress where user_id = ?', [userId]),
  ]);
  const progressMap = new Map(
    progress.map((p) => [str(p, 'resource_id'), str(p, 'status')]),
  );
  return c.json({
    data: {
      goals: goals.map((g) => ({
        id: str(g, 'id'),
        title: str(g, 'title'),
        detail: str(g, 'detail'),
        targetRole: str(g, 'target_role'),
        targetDate: str(g, 'target_date'),
        status: str(g, 'status'),
      })),
      learningSteps: resources.map((r) => ({
        id: str(r, 'id'),
        title: str(r, 'title'),
        url: str(r, 'url'),
        skillName: str(r, 'skill_name'),
        kind: str(r, 'kind'),
        status: progressMap.get(str(r, 'id')) ?? 'planned',
      })),
    },
  });
});

developmentRoutes.get('/resources', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const [rows, progress] = await Promise.all([
    db.all<Row>(
      "select * from learning_resources where origin = 'curated' or user_id = ? order by created_at desc",
      [userId],
    ),
    db.all<Row>('select * from learning_progress where user_id = ?', [userId]),
  ]);
  const progressMap = new Map(
    progress.map((p) => [
      str(p, 'resource_id'),
      { status: str(p, 'status'), note: str(p, 'note') },
    ]),
  );
  return c.json({
    data: rows.map((r) => ({
      id: str(r, 'id'),
      title: str(r, 'title'),
      url: str(r, 'url'),
      skillName: str(r, 'skill_name'),
      kind: str(r, 'kind'),
      origin: str(r, 'origin'),
      progress: progressMap.get(str(r, 'id')) ?? {
        status: 'planned',
        note: '',
      },
    })),
  });
});

developmentRoutes.post('/resources', async (c) => {
  const userId = requireUser(c);
  const input = resourceSchema.parse(await c.req.json());
  const resourceId = id();
  await c.get('db').run(
    `insert into learning_resources (id, user_id, title, url, skill_name, kind, origin, created_at)
     values (?, ?, ?, ?, ?, ?, 'user', ?)`,
    [
      resourceId,
      userId,
      input.title,
      input.url,
      input.skillName,
      input.kind,
      now(),
    ],
  );
  return c.json({ data: { id: resourceId } }, 201);
});

developmentRoutes.put('/resources/:resourceId/progress', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const resourceId = c.req.param('resourceId');
  const exists = await db.get(
    "select id from learning_resources where id = ? and (origin = 'curated' or user_id = ?)",
    [resourceId, userId],
  );
  if (!exists)
    throw new HttpError(404, 'not_found', 'Learning resource not found.');
  const input = progressSchema.parse(await c.req.json());
  await db.run(
    `insert into learning_progress (id, user_id, resource_id, status, note, updated_at)
     values (?, ?, ?, ?, ?, ?)
     on conflict (user_id, resource_id) do update set status = excluded.status, note = excluded.note, updated_at = excluded.updated_at`,
    [id(), userId, resourceId, input.status, input.note, now()],
  );
  return c.json({ data: { ok: true } });
});

developmentRoutes.get('/milestones', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from career_milestones where user_id = ? order by occurred_on desc, created_at desc',
      [userId],
    );
  return c.json({ data: rows.map(milestoneOf) });
});

developmentRoutes.post('/milestones', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const input = milestoneSchema.parse(await c.req.json());
  const milestoneId = id();
  await db.run(
    'insert into career_milestones (id, user_id, title, detail, occurred_on, created_at) values (?, ?, ?, ?, ?, ?)',
    [milestoneId, userId, input.title, input.detail, input.occurredOn, now()],
  );
  await recordActivity(
    db,
    userId,
    'milestone',
    `Recorded career milestone: ${input.title}`,
    '/app/development/milestones',
  );
  await notify(
    db,
    userId,
    'system',
    'Milestone recorded',
    input.title,
    '/app/development/milestones',
  );
  return c.json({ data: { id: milestoneId } }, 201);
});

developmentRoutes.delete('/milestones/:milestoneId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from career_milestones where id = ? and user_id = ?', [
      c.req.param('milestoneId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Milestone not found.');
  return c.json({ data: { ok: true } });
});

function assessmentOf(row: Row) {
  return {
    id: str(row, 'id'),
    skillName: str(row, 'skill_name'),
    level: Number(row.level) || 1,
    note: str(row, 'note'),
    assessedOn: str(row, 'assessed_on'),
  };
}

function milestoneOf(row: Row) {
  return {
    id: str(row, 'id'),
    title: str(row, 'title'),
    detail: str(row, 'detail'),
    occurredOn: str(row, 'occurred_on'),
    createdAt: str(row, 'created_at'),
  };
}
