import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { inflateRawSync, inflateSync } from 'node:zlib';
import {
  certificationSchema,
  educationSchema,
  experienceSchema,
  goalSchema,
  onboardingSchema,
  preferencesSchema,
  profileSchema,
  projectSchema,
  skillSchema,
} from '@opact/shared';
import { Hono } from 'hono';
import { completeChat } from '../ai/providers';
import { type AppVariables, recordActivity, requireUser } from '../auth';
import { cvHints, touchProfile } from '../career-data';
import { type Db, id, now, parseJson, type Row, str } from '../db';
import { HttpError } from '../http';
import { resolveProviders } from './ai';

export const careerRoutes = new Hono<{ Variables: AppVariables }>();
const uploadRoot =
  process.env.VERCEL === '1'
    ? join('/tmp', 'opact-uploads')
    : join(process.cwd(), 'data', 'uploads');
const allowed = new Set([
  'text/plain',
  'text/markdown',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

careerRoutes.get('/profile', async (c) => {
  const userId = requireUser(c);
  const row = await c
    .get('db')
    .get('select * from profiles where user_id = ?', [userId]);
  return c.json({ data: row });
});

careerRoutes.patch('/profile', async (c) => {
  const userId = requireUser(c);
  const input = profileSchema.parse(await c.req.json());
  await c
    .get('db')
    .run(
      `update profiles set full_name = ?, headline = ?, location = ?, summary = ?, identity_type = ?, phone = ?, website = ?, open_to_work = ?, updated_at = ? where user_id = ?`,
      [
        input.fullName,
        input.headline,
        input.location,
        input.summary,
        input.identityType,
        input.phone,
        input.website,
        input.openToWork ? 1 : 0,
        now(),
        userId,
      ],
    );
  return c.json({ data: { ok: true } });
});

careerRoutes.post('/onboarding', async (c) => {
  const userId = requireUser(c);
  const input = onboardingSchema.parse(await c.req.json());
  const db = c.get('db');
  const stamp = now();
  await db.run(
    `update profiles set full_name = ?, headline = ?, location = ?, identity_type = ?, onboarding_completed = 1, updated_at = ? where user_id = ?`,
    [
      input.fullName,
      input.headline,
      input.location,
      input.identityType,
      stamp,
      userId,
    ],
  );
  const skillRows = await db.all<Row>(
    'select name from skills where user_id = ?',
    [userId],
  );
  const have = new Set(skillRows.map((row) => str(row, 'name').toLowerCase()));
  let order = skillRows.length;
  for (const skill of input.skills) {
    if (have.has(skill.toLowerCase())) continue;
    await db.run(
      'insert into skills (id, user_id, name, level, category, sort_order) values (?, ?, ?, 3, ?, ?)',
      [id(), userId, skill, '', order++],
    );
  }
  if (input.educationSummary) {
    const existing = await db.get(
      'select id from education where user_id = ? limit 1',
      [userId],
    );
    if (!existing) {
      await db.run(
        'insert into education (id, user_id, school, description, sort_order) values (?, ?, ?, ?, 0)',
        [
          id(),
          userId,
          input.educationSummary.slice(0, 160),
          input.educationSummary,
        ],
      );
    }
  }
  if (input.experienceSummary) {
    const existing = await db.get(
      'select id from experiences where user_id = ? limit 1',
      [userId],
    );
    if (!existing) {
      await db.run(
        'insert into experiences (id, user_id, title, organization, description, sort_order) values (?, ?, ?, ?, ?, 0)',
        [
          id(),
          userId,
          'Experience noted during setup',
          'To be detailed',
          input.experienceSummary,
        ],
      );
    }
  }
  await db.run(
    `update career_preferences set desired_roles = ?, industries = ?, locations = ?, salary_min = ?, salary_max = ?, currency = ?, employment_types = ?, arrangements = ? where user_id = ?`,
    [
      JSON.stringify(input.desiredRoles),
      JSON.stringify(input.industries),
      JSON.stringify(input.locations),
      input.salaryMin,
      input.salaryMax,
      input.currency || 'USD',
      JSON.stringify(input.employmentTypes),
      JSON.stringify(input.arrangements),
      userId,
    ],
  );
  const goals = await db.all<Row>(
    'select title from career_goals where user_id = ?',
    [userId],
  );
  const titles = new Set(goals.map((row) => str(row, 'title').toLowerCase()));
  for (const goal of input.goals) {
    if (titles.has(goal.toLowerCase())) continue;
    await db.run(
      'insert into career_goals (id, user_id, title, detail, target_role, target_date, status, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)',
      [id(), userId, goal, '', '', '', 'active', stamp],
    );
  }
  await db.run(
    'update user_consents set ai_profile = ?, updated_at = ? where user_id = ?',
    [input.aiProfileConsent ? 1 : 0, stamp, userId],
  );
  await recordActivity(
    db,
    userId,
    'onboarding',
    'Finished initial career setup',
    '/app/career',
  );
  return c.json({ data: { ok: true } });
});

registerCrud(careerRoutes, {
  path: '/experiences',
  table: 'experiences',
  schema: experienceSchema,
  columns: [
    'title',
    'organization',
    'location',
    'start_date',
    'end_date',
    'is_current',
    'description',
  ],
  toValues: (input) => [
    input.title,
    input.organization,
    input.location,
    input.startDate,
    input.endDate,
    input.current ? 1 : 0,
    input.description,
  ],
  present: (row) => ({
    id: str(row, 'id'),
    title: str(row, 'title'),
    organization: str(row, 'organization'),
    location: str(row, 'location'),
    startDate: str(row, 'start_date'),
    endDate: str(row, 'end_date'),
    current: Number(row.is_current) === 1,
    description: str(row, 'description'),
    sortOrder: Number(row.sort_order) || 0,
  }),
});

registerCrud(careerRoutes, {
  path: '/education',
  table: 'education',
  schema: educationSchema,
  columns: [
    'school',
    'credential',
    'field',
    'start_date',
    'end_date',
    'description',
  ],
  toValues: (input) => [
    input.school,
    input.credential,
    input.field,
    input.startDate,
    input.endDate,
    input.description,
  ],
  present: (row) => ({
    id: str(row, 'id'),
    school: str(row, 'school'),
    credential: str(row, 'credential'),
    field: str(row, 'field'),
    startDate: str(row, 'start_date'),
    endDate: str(row, 'end_date'),
    description: str(row, 'description'),
    sortOrder: Number(row.sort_order) || 0,
  }),
});

registerCrud(careerRoutes, {
  path: '/skills',
  table: 'skills',
  schema: skillSchema,
  columns: ['name', 'level', 'category'],
  toValues: (input) => [input.name, input.level, input.category],
  present: (row) => ({
    id: str(row, 'id'),
    name: str(row, 'name'),
    level: Number(row.level) || 3,
    category: str(row, 'category'),
    sortOrder: Number(row.sort_order) || 0,
  }),
});

registerCrud(careerRoutes, {
  path: '/certifications',
  table: 'certifications',
  schema: certificationSchema,
  columns: ['name', 'issuer', 'issued_on', 'expires_on', 'credential_url'],
  toValues: (input) => [
    input.name,
    input.issuer,
    input.issuedOn,
    input.expiresOn,
    input.credentialUrl,
  ],
  present: (row) => ({
    id: str(row, 'id'),
    name: str(row, 'name'),
    issuer: str(row, 'issuer'),
    issuedOn: str(row, 'issued_on'),
    expiresOn: str(row, 'expires_on'),
    credentialUrl: str(row, 'credential_url'),
    sortOrder: Number(row.sort_order) || 0,
  }),
});

registerCrud(careerRoutes, {
  path: '/projects',
  table: 'projects',
  schema: projectSchema,
  columns: ['name', 'role', 'url', 'description', 'start_date', 'end_date'],
  toValues: (input) => [
    input.name,
    input.role,
    input.url,
    input.description,
    input.startDate,
    input.endDate,
  ],
  present: (row) => ({
    id: str(row, 'id'),
    name: str(row, 'name'),
    role: str(row, 'role'),
    url: str(row, 'url'),
    description: str(row, 'description'),
    startDate: str(row, 'start_date'),
    endDate: str(row, 'end_date'),
    sortOrder: Number(row.sort_order) || 0,
  }),
});

careerRoutes.get('/preferences', async (c) => {
  const userId = requireUser(c);
  const row = await c
    .get('db')
    .get('select * from career_preferences where user_id = ?', [userId]);
  return c.json({
    data: {
      desiredRoles: parseJson<string[]>(row?.desired_roles, []),
      industries: parseJson<string[]>(row?.industries, []),
      locations: parseJson<string[]>(row?.locations, []),
      salaryMin: row?.salary_min == null ? null : Number(row.salary_min),
      salaryMax: row?.salary_max == null ? null : Number(row.salary_max),
      currency: str(row, 'currency') || 'USD',
      employmentTypes: parseJson<string[]>(row?.employment_types, []),
      arrangements: parseJson<string[]>(row?.arrangements, []),
      weights: parseJson(row?.weights, {}),
    },
  });
});

careerRoutes.put('/preferences', async (c) => {
  const userId = requireUser(c);
  const input = preferencesSchema.parse(await c.req.json());
  await c
    .get('db')
    .run(
      `update career_preferences set desired_roles = ?, industries = ?, locations = ?, salary_min = ?, salary_max = ?, currency = ?, employment_types = ?, arrangements = ?, weights = ? where user_id = ?`,
      [
        JSON.stringify(input.desiredRoles),
        JSON.stringify(input.industries),
        JSON.stringify(input.locations),
        input.salaryMin,
        input.salaryMax,
        input.currency,
        JSON.stringify(input.employmentTypes),
        JSON.stringify(input.arrangements),
        JSON.stringify(input.weights),
        userId,
      ],
    );
  await c.get('db').run('delete from job_scores where user_id = ?', [userId]);
  return c.json({ data: { ok: true } });
});

careerRoutes.get('/goals', async (c) => {
  const userId = requireUser(c);
  const rows = await c
    .get('db')
    .all<Row>(
      'select * from career_goals where user_id = ? order by created_at desc',
      [userId],
    );
  return c.json({ data: rows.map(goalOf) });
});

careerRoutes.post('/goals', async (c) => {
  const userId = requireUser(c);
  const input = goalSchema.parse(await c.req.json());
  const goalId = id();
  await c
    .get('db')
    .run(
      'insert into career_goals (id, user_id, title, detail, target_role, target_date, status, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        goalId,
        userId,
        input.title,
        input.detail,
        input.targetRole,
        input.targetDate,
        input.status,
        now(),
      ],
    );
  return c.json({ data: { id: goalId } }, 201);
});

careerRoutes.patch('/goals/:goalId', async (c) => {
  const userId = requireUser(c);
  const input = goalSchema.parse(await c.req.json());
  const result = await c
    .get('db')
    .run(
      'update career_goals set title = ?, detail = ?, target_role = ?, target_date = ?, status = ? where id = ? and user_id = ?',
      [
        input.title,
        input.detail,
        input.targetRole,
        input.targetDate,
        input.status,
        c.req.param('goalId'),
        userId,
      ],
    );
  if (!result.changes)
    throw new HttpError(
      404,
      'not_found',
      'That goal is not in your workspace.',
    );
  return c.json({ data: { ok: true } });
});

careerRoutes.delete('/goals/:goalId', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('delete from career_goals where id = ? and user_id = ?', [
      c.req.param('goalId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(
      404,
      'not_found',
      'That goal is not in your workspace.',
    );
  return c.json({ data: { ok: true } });
});

careerRoutes.post('/cv/extract-and-save', async (c) => {
  const userId = requireUser(c);
  const db = c.get('db');
  const body = await c.req.parseBody();
  const pasted = typeof body.text === 'string' ? body.text : '';
  const file = body.file instanceof File ? body.file : null;
  let text = pasted;
  let fileId: string | null = null;
  if (file) {
    const saved = await storeFile(db, userId, file);
    fileId = saved.id;
    text = `${saved.extractedText || ''}\n${pasted}`.trim();
  }
  if (!text) {
    throw new HttpError(
      422,
      'empty',
      'Upload a PDF, DOCX, TXT, or Markdown CV (or paste CV text) to extract.',
    );
  }

  let method: 'ai' | 'parser' = 'parser';
  let extracted: ExtractedCvData | null = null;
  const encKey = c.get('encryptionKey');
  if (file && text.replace(/\s+/g, ' ').trim().length < 20) {
    throw new HttpError(
      422,
      'unreadable_cv',
      'Could not extract readable text from this file (it may be a scanned/image PDF or password-protected). Please upload a text-based PDF, DOCX, Markdown/TXT, or paste your CV text below.',
    );
  }
  const refreshProfile = body.refreshProfile === 'true';
  if (encKey) {
    try {
      const chain = await resolveProviders(db, userId, encKey);
      if (chain.length > 0) {
        const target = chain[0];
        const aiRes = await completeChat({
          provider: target.provider,
          apiKey: target.apiKey,
          model: target.model,
          temperature: 0.1,
          messages: [
            {
              role: 'system',
              content:
                'Extract structured career data from the resume/CV into valid JSON only (no markdown fences). Schema: {"fullName":"","headline":"","location":"","phone":"","website":"","summary":"","skills":[""],"experiences":[{"title":"","organization":"","location":"","startDate":"","endDate":"","current":false,"description":""}],"education":[{"school":"","credential":"","field":"","startDate":"","endDate":"","description":""}],"projects":[{"name":"","role":"","url":"","description":"","startDate":"","endDate":""}],"certifications":[{"name":"","issuer":"","issuedOn":""}]}',
            },
            { role: 'user', content: text.slice(0, 14000) },
          ],
        });
        const parsed = tryParseCvJson(aiRes.text);
        if (parsed) {
          extracted = parsed;
          method = 'ai';
          await db.run(
            'insert into ai_usage (id, user_id, provider, model, prompt_chars, completion_chars, created_at) values (?, ?, ?, ?, ?, ?, ?)',
            [
              id(),
              userId,
              target.provider,
              aiRes.model,
              text.length,
              aiRes.text.length,
              now(),
            ],
          );
        }
      }
    } catch {
      // Fallback gracefully to deterministic parser if AI call fails
    }
  }

  if (!extracted) extracted = extractStructuredCvFallback(text);

  const stamp = now();
  const profile = await db.get<Row>(
    'select * from profiles where user_id = ?',
    [userId],
  );
  let profileUpdated = false;
  if (profile) {
    const nextName = refreshProfile
      ? extracted.fullName || str(profile, 'full_name')
      : str(profile, 'full_name') || extracted.fullName;
    const nextHeadline = refreshProfile
      ? extracted.headline || str(profile, 'headline')
      : str(profile, 'headline') || extracted.headline;
    const nextLocation = refreshProfile
      ? extracted.location || str(profile, 'location')
      : str(profile, 'location') || extracted.location;
    const nextPhone = refreshProfile
      ? extracted.phone || str(profile, 'phone')
      : str(profile, 'phone') || extracted.phone;
    const nextWebsite = refreshProfile
      ? extracted.website || str(profile, 'website')
      : str(profile, 'website') || extracted.website;
    const nextSummary = refreshProfile
      ? extracted.summary || str(profile, 'summary')
      : str(profile, 'summary') || extracted.summary;
    await db.run(
      'update profiles set full_name = ?, headline = ?, location = ?, phone = ?, website = ?, summary = ?, updated_at = ? where user_id = ?',
      [
        nextName,
        nextHeadline,
        nextLocation,
        nextPhone,
        nextWebsite,
        nextSummary,
        stamp,
        userId,
      ],
    );
    profileUpdated = Boolean(
      extracted.fullName ||
        extracted.headline ||
        extracted.location ||
        extracted.phone ||
        extracted.website ||
        extracted.summary,
    );
  }

  const [exSkills, exExps, exEdu, exProj, exCerts] = await Promise.all([
    db.all<Row>('select name from skills where user_id = ?', [userId]),
    db.all<Row>(
      'select title, organization from experiences where user_id = ?',
      [userId],
    ),
    db.all<Row>('select school, credential from education where user_id = ?', [
      userId,
    ]),
    db.all<Row>('select name from projects where user_id = ?', [userId]),
    db.all<Row>('select name from certifications where user_id = ?', [userId]),
  ]);

  const haveSkills = new Set(exSkills.map((r) => str(r, 'name').toLowerCase()));
  let skillsAdded = 0;
  let skillOrder = exSkills.length;
  for (const sk of extracted.skills) {
    const clean = sk.trim().slice(0, 80);
    if (!clean || haveSkills.has(clean.toLowerCase())) continue;
    haveSkills.add(clean.toLowerCase());
    await db.run(
      'insert into skills (id, user_id, name, level, category, sort_order) values (?, ?, ?, 3, ?, ?)',
      [
        id(),
        userId,
        clean,
        method === 'ai' ? 'AI CV extract' : 'CV extract',
        skillOrder++,
      ],
    );
    skillsAdded += 1;
  }

  const haveExps = new Set(
    exExps.map(
      (r) =>
        `${str(r, 'title').toLowerCase()}|${str(r, 'organization').toLowerCase()}`,
    ),
  );
  let experiencesAdded = 0;
  let expOrder = exExps.length;
  for (const exp of extracted.experiences) {
    if (!exp.title.trim()) continue;
    const key = `${exp.title.toLowerCase()}|${exp.organization.toLowerCase()}`;
    if (haveExps.has(key)) continue;
    haveExps.add(key);
    await db.run(
      'insert into experiences (id, user_id, title, organization, location, start_date, end_date, is_current, description, sort_order) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id(),
        userId,
        exp.title.slice(0, 140),
        (exp.organization || 'Organization').slice(0, 140),
        exp.location.slice(0, 120),
        exp.startDate.slice(0, 20),
        exp.endDate.slice(0, 20),
        exp.current ? 1 : 0,
        exp.description.slice(0, 4000),
        expOrder++,
      ],
    );
    experiencesAdded += 1;
  }

  const haveEdu = new Set(
    exEdu.map(
      (r) =>
        `${str(r, 'school').toLowerCase()}|${str(r, 'credential').toLowerCase()}`,
    ),
  );
  let educationAdded = 0;
  let eduOrder = exEdu.length;
  for (const ed of extracted.education) {
    if (!ed.school.trim()) continue;
    const key = `${ed.school.toLowerCase()}|${ed.credential.toLowerCase()}`;
    if (haveEdu.has(key)) continue;
    haveEdu.add(key);
    await db.run(
      'insert into education (id, user_id, school, credential, field, start_date, end_date, description, sort_order) values (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id(),
        userId,
        ed.school.slice(0, 160),
        ed.credential.slice(0, 160),
        ed.field.slice(0, 160),
        ed.startDate.slice(0, 20),
        ed.endDate.slice(0, 20),
        ed.description.slice(0, 2000),
        eduOrder++,
      ],
    );
    educationAdded += 1;
  }

  const haveProj = new Set(exProj.map((r) => str(r, 'name').toLowerCase()));
  let projectsAdded = 0;
  let projOrder = exProj.length;
  for (const pr of extracted.projects) {
    if (!pr.name.trim() || haveProj.has(pr.name.toLowerCase())) continue;
    haveProj.add(pr.name.toLowerCase());
    await db.run(
      'insert into projects (id, user_id, name, role, url, description, start_date, end_date, sort_order) values (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id(),
        userId,
        pr.name.slice(0, 160),
        pr.role.slice(0, 120),
        pr.url.slice(0, 300),
        pr.description.slice(0, 4000),
        pr.startDate.slice(0, 20),
        pr.endDate.slice(0, 20),
        projOrder++,
      ],
    );
    projectsAdded += 1;
  }

  const haveCert = new Set(exCerts.map((r) => str(r, 'name').toLowerCase()));
  let certificationsAdded = 0;
  let certOrder = exCerts.length;
  for (const cert of extracted.certifications) {
    if (!cert.name.trim() || haveCert.has(cert.name.toLowerCase())) continue;
    haveCert.add(cert.name.toLowerCase());
    await db.run(
      'insert into certifications (id, user_id, name, issuer, issued_on, expires_on, credential_url, sort_order) values (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id(),
        userId,
        cert.name.slice(0, 160),
        cert.issuer.slice(0, 160),
        cert.issuedOn.slice(0, 20),
        '',
        '',
        certOrder++,
      ],
    );
    certificationsAdded += 1;
  }

  await recordActivity(
    db,
    userId,
    'cv',
    `Auto-extracted CV (${method}): +${skillsAdded} skills, +${experiencesAdded} roles, +${educationAdded} education, +${projectsAdded} projects`,
    '/app/career',
  );

  return c.json({
    data: {
      fileId,
      method,
      extractedCounts: {
        skills: extracted.skills.length,
        experiences: extracted.experiences.length,
        education: extracted.education.length,
        projects: extracted.projects.length,
        certifications: extracted.certifications.length,
      },
      added: {
        profileUpdated,
        skillsAdded,
        experiencesAdded,
        educationAdded,
        projectsAdded,
        certificationsAdded,
      },
    },
  });
});

careerRoutes.post('/cv/preview', async (c) => {
  requireUser(c);
  const body = await c.req.parseBody();
  const pasted = typeof body.text === 'string' ? body.text : '';
  const file = body.file instanceof File ? body.file : null;
  let text = pasted;
  let fileId: string | null = null;
  if (file) {
    const saved = await storeFile(c.get('db'), requireUser(c), file);
    fileId = saved.id;
    text = `${saved.extractedText || ''}\n${pasted}`.trim();
  }
  if (!text)
    throw new HttpError(
      422,
      'empty',
      'Paste CV text or upload a text, Markdown, or PDF file.',
    );
  return c.json({ data: { fileId, hints: cvHints(text) } });
});

careerRoutes.post('/cv/apply', async (c) => {
  const userId = requireUser(c);
  const body = (await c.req.json()) as {
    fullName?: string;
    headline?: string;
    skills?: string[];
    fileId?: string | null;
  };
  const db = c.get('db');
  const profile = await db.get(
    'select full_name, headline from profiles where user_id = ?',
    [userId],
  );
  const nextName = body.fullName?.trim();
  const nextHeadline = body.headline?.trim();
  if (nextName) {
    await db.run(
      'update profiles set full_name = ?, updated_at = ? where user_id = ?',
      [nextName, now(), userId],
    );
  }
  if (nextHeadline) {
    await db.run(
      'update profiles set headline = ?, updated_at = ? where user_id = ?',
      [nextHeadline, now(), userId],
    );
  }
  if (body.fileId) {
    const owned = await db.get(
      'select id from files where id = ? and user_id = ?',
      [body.fileId, userId],
    );
    if (owned)
      await db.run(
        'update profiles set avatar_file_id = avatar_file_id where user_id = ?',
        [userId],
      );
  }
  const existing = await db.all<Row>(
    'select name from skills where user_id = ?',
    [userId],
  );
  const have = new Set(existing.map((row) => str(row, 'name').toLowerCase()));
  let order = existing.length;
  for (const skill of body.skills || []) {
    const clean = skill.trim();
    if (!clean || have.has(clean.toLowerCase())) continue;
    await db.run(
      'insert into skills (id, user_id, name, level, category, sort_order) values (?, ?, ?, 3, ?, ?)',
      [id(), userId, clean, 'From CV review', order++],
    );
  }
  await recordActivity(
    db,
    userId,
    'cv',
    'Reviewed CV suggestions before saving',
    '/app/career/profile',
  );
  return c.json({
    data: {
      previousName: str(profile, 'full_name'),
      appliedName: Boolean(nextName),
      appliedHeadline: Boolean(nextHeadline),
      skillsAdded: Math.max(0, order - existing.length),
    },
  });
});

careerRoutes.post('/files', async (c) => {
  const userId = requireUser(c);
  const body = await c.req.parseBody();
  const file = body.file instanceof File ? body.file : null;
  if (!file)
    throw new HttpError(422, 'file_required', 'Choose a file to upload.');
  const saved = await storeFile(c.get('db'), userId, file);
  return c.json(
    {
      data: { id: saved.id, name: file.name, mime: file.type, size: file.size },
    },
    201,
  );
});

careerRoutes.get('/files/:fileId', async (c) => {
  const userId = requireUser(c);
  const row = await c
    .get('db')
    .get<Row>('select * from files where id = ? and user_id = ?', [
      c.req.param('fileId'),
      userId,
    ]);
  if (!row)
    throw new HttpError(
      404,
      'not_found',
      'That file is not in your workspace.',
    );
  let bytes: Buffer;
  if (str(row, 'storage') === 'supabase') {
    const supaUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
    const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'opact-files';
    if (!supaUrl || !supaKey) {
      throw new HttpError(
        503,
        'storage_unavailable',
        'Cloud file storage is not configured.',
      );
    }
    const res = await fetch(
      `${supaUrl}/storage/v1/object/${bucket}/${str(row, 'path')}`,
      {
        headers: {
          apikey: supaKey,
          authorization: `Bearer ${supaKey}`,
        },
      },
    );
    if (!res.ok) {
      throw new HttpError(404, 'not_found', 'File not found in cloud storage.');
    }
    bytes = Buffer.from(await res.arrayBuffer());
  } else {
    bytes = await readFile(str(row, 'path'));
  }
  return new Response(new Uint8Array(bytes), {
    headers: {
      'content-type': str(row, 'mime') || 'application/octet-stream',
      'content-disposition': `inline; filename="${str(row, 'name').replace(/"/g, '')}"`,
    },
  });
});

function goalOf(row: Row) {
  return {
    id: str(row, 'id'),
    title: str(row, 'title'),
    detail: str(row, 'detail'),
    targetRole: str(row, 'target_role'),
    targetDate: str(row, 'target_date'),
    status: str(row, 'status'),
    createdAt: str(row, 'created_at'),
  };
}

function registerCrud(
  app: Hono<{ Variables: AppVariables }>,
  config: {
    path: string;
    table: string;
    schema: { parse: (value: unknown) => Record<string, unknown> };
    columns: string[];
    toValues: (input: Record<string, never>) => unknown[];
    present: (row: Row) => unknown;
  },
) {
  app.get(config.path, async (c) => {
    const userId = requireUser(c);
    const rows = await c
      .get('db')
      .all<Row>(
        `select * from ${config.table} where user_id = ? order by sort_order asc`,
        [userId],
      );
    return c.json({ data: rows.map(config.present) });
  });
  app.post(config.path, async (c) => {
    const userId = requireUser(c);
    const input = config.schema.parse(await c.req.json()) as Record<
      string,
      never
    >;
    const recordId = id();
    const count = await c
      .get('db')
      .get<{ count: number }>(
        `select count(*) as count from ${config.table} where user_id = ?`,
        [userId],
      );
    const placeholders = config.columns.map(() => '?').join(', ');
    await c
      .get('db')
      .run(
        `insert into ${config.table} (id, user_id, ${config.columns.join(', ')}, sort_order) values (?, ?, ${placeholders}, ?)`,
        [
          recordId,
          userId,
          ...config.toValues(input),
          Number(count?.count ?? 0),
        ],
      );
    await touchProfile(c.get('db'), userId);
    return c.json({ data: { id: recordId } }, 201);
  });
  app.patch(`${config.path}/:recordId`, async (c) => {
    const userId = requireUser(c);
    const input = config.schema.parse(await c.req.json()) as Record<
      string,
      never
    >;
    const assignments = config.columns
      .map((column) => `${column} = ?`)
      .join(', ');
    const result = await c
      .get('db')
      .run(
        `update ${config.table} set ${assignments} where id = ? and user_id = ?`,
        [...config.toValues(input), c.req.param('recordId'), userId],
      );
    if (!result.changes)
      throw new HttpError(
        404,
        'not_found',
        'That record is not in your workspace.',
      );
    return c.json({ data: { ok: true } });
  });
  app.delete(`${config.path}/:recordId`, async (c) => {
    const userId = requireUser(c);
    const result = await c
      .get('db')
      .run(`delete from ${config.table} where id = ? and user_id = ?`, [
        c.req.param('recordId'),
        userId,
      ]);
    if (!result.changes)
      throw new HttpError(
        404,
        'not_found',
        'That record is not in your workspace.',
      );
    return c.json({ data: { ok: true } });
  });
  app.post(`${config.path}/reorder`, async (c) => {
    const userId = requireUser(c);
    const body = (await c.req.json()) as { ids?: string[] };
    const ids = Array.isArray(body.ids) ? body.ids : [];
    let order = 0;
    for (const recordId of ids) {
      await c
        .get('db')
        .run(
          `update ${config.table} set sort_order = ? where id = ? and user_id = ?`,
          [order++, recordId, userId],
        );
    }
    return c.json({ data: { ok: true } });
  });
}

function resolveFileMime(file: File): string {
  const lower = file.name.toLowerCase();
  if (file.type === 'application/x-pdf' || lower.endsWith('.pdf')) {
    return 'application/pdf';
  }
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) {
    return 'text/markdown';
  }
  if (lower.endsWith('.txt')) return 'text/plain';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return file.type || 'application/octet-stream';
}

async function storeFile(db: Db, userId: string, file: File) {
  if (file.size > 8 * 1024 * 1024)
    throw new HttpError(413, 'too_large', 'Files must be 8 MB or smaller.');
  const mime = resolveFileMime(file);
  if (!allowed.has(mime))
    throw new HttpError(
      415,
      'unsupported',
      'Upload a PDF, text, Markdown, DOCX, or image file.',
    );
  const fileId = id();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const bytes = Buffer.from(await file.arrayBuffer());
  let storageKind = 'local';
  let storagePath = join(uploadRoot, userId, `${fileId}-${safeName}`);

  const supaUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'opact-files';
  if (supaUrl && supaKey) {
    const objectPath = `${userId}/${fileId}-${safeName}`;
    const upRes = await fetch(
      `${supaUrl}/storage/v1/object/${bucket}/${objectPath}`,
      {
        method: 'POST',
        headers: {
          apikey: supaKey,
          authorization: `Bearer ${supaKey}`,
          'content-type': mime,
          'x-upsert': 'true',
        },
        body: bytes,
      },
    );
    if (upRes.ok) {
      storageKind = 'supabase';
      storagePath = objectPath;
    } else {
      await mkdir(dirname(storagePath), { recursive: true });
      await writeFile(storagePath, bytes);
    }
  } else {
    await mkdir(dirname(storagePath), { recursive: true });
    await writeFile(storagePath, bytes);
  }
  let extracted = '';
  if (mime === 'text/plain' || mime === 'text/markdown')
    extracted = bytes.toString('utf8').slice(0, 20000);
  if (mime === 'application/pdf')
    extracted = extractPdfText(bytes).slice(0, 20000);
  if (
    mime ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    extracted = extractDocxText(bytes).slice(0, 20000);
  }
  await db.run(
    'insert into files (id, user_id, name, mime, size, storage, path, extracted_text, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      fileId,
      userId,
      file.name,
      mime,
      file.size,
      storageKind,
      storagePath,
      extracted || null,
      now(),
    ],
  );
  return { id: fileId, extractedText: extracted };
}

function collectPdfLiteralStrings(chunk: string, out: string[]) {
  const pattern = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
  let match = pattern.exec(chunk);
  while (match) {
    const cleaned = match[1]
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, ' ')
      .replace(/\\t/g, ' ')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\')
      .trim();
    if (cleaned.length >= 2 && /[A-Za-z0-9]/.test(cleaned)) {
      out.push(cleaned);
    }
    match = pattern.exec(chunk);
  }
}

function extractPdfText(bytes: Buffer): string {
  const raw = bytes.toString('latin1');
  const pieces: string[] = [];

  // 1. Decompress FlateDecode PDF streams (modern PDF exports from Word, Canva, Chrome, Docs)
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let streamMatch = streamRe.exec(raw);
  while (streamMatch) {
    const startIdx = streamMatch.index + streamMatch[0].indexOf(streamMatch[1]);
    const endIdx = startIdx + streamMatch[1].length;
    const slice = bytes.subarray(startIdx, endIdx);
    let decompressed: Buffer | null = null;
    try {
      decompressed = inflateSync(slice);
    } catch {
      try {
        decompressed = inflateRawSync(slice);
      } catch {
        decompressed = null;
      }
    }
    if (decompressed) {
      const streamText = decompressed.toString('utf8');
      collectPdfLiteralStrings(streamText, pieces);
    }
    streamMatch = streamRe.exec(raw);
  }

  // 2. Also scan uncompressed PDF operators as fallback
  if (pieces.length < 5) {
    collectPdfLiteralStrings(raw, pieces);
  }
  return pieces.join('\n').replace(/[ \t]+/g, ' ');
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractDocxXml(buf: Buffer): string {
  return decodeXmlEntities(
    buf
      .toString('utf8')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<\/w:tr>/g, '\n')
      .replace(/<w:tab\/>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n\s+/g, '\n')
      .trim(),
  );
}

function extractDocxText(bytes: Buffer): string {
  // 1. Scan ZIP Central Directory headers (works even when local header compressedSize == 0 / bit-3 data descriptor)
  for (let i = Math.max(0, bytes.length - 65557); i <= bytes.length - 22; i++) {
    if (bytes.readUInt32LE(i) === 0x06054b50) {
      const cdOffset = bytes.readUInt32LE(i + 16);
      const totalEntries = bytes.readUInt16LE(i + 10);
      let pos = cdOffset;
      for (let e = 0; e < totalEntries && pos + 46 <= bytes.length; e++) {
        if (bytes.readUInt32LE(pos) !== 0x02014b50) break;
        const compMethod = bytes.readUInt16LE(pos + 10);
        const compSize = bytes.readUInt32LE(pos + 20);
        const nameLen = bytes.readUInt16LE(pos + 28);
        const extraLen = bytes.readUInt16LE(pos + 30);
        const commentLen = bytes.readUInt16LE(pos + 32);
        const localOffset = bytes.readUInt32LE(pos + 42);
        const entryName = bytes.toString('utf8', pos + 46, pos + 46 + nameLen);
        pos += 46 + nameLen + extraLen + commentLen;
        if (
          entryName === 'word/document.xml' &&
          localOffset + 30 <= bytes.length
        ) {
          const lNameLen = bytes.readUInt16LE(localOffset + 26);
          const lExtraLen = bytes.readUInt16LE(localOffset + 28);
          const dataStart = localOffset + 30 + lNameLen + lExtraLen;
          const dataEnd = dataStart + compSize;
          if (dataEnd <= bytes.length && compSize > 0) {
            try {
              const compressed = bytes.subarray(dataStart, dataEnd);
              const xmlBuf =
                compMethod === 8 ? inflateRawSync(compressed) : compressed;
              return extractDocxXml(xmlBuf);
            } catch {
              // continue to fallback
            }
          }
        }
      }
      break;
    }
  }

  // 2. Fallback: local file header walk
  let offset = 0;
  while (offset + 30 <= bytes.length) {
    if (bytes.readUInt32LE(offset) !== 0x04034b50) break;
    const compression = bytes.readUInt16LE(offset + 8);
    const compSize = bytes.readUInt32LE(offset + 18);
    const nameLen = bytes.readUInt16LE(offset + 26);
    const extraLen = bytes.readUInt16LE(offset + 28);
    const name = bytes.toString('utf8', offset + 30, offset + 30 + nameLen);
    const dataStart = offset + 30 + nameLen + extraLen;
    if (compSize === 0) break;
    const dataEnd = dataStart + compSize;
    if (name === 'word/document.xml' && dataEnd <= bytes.length) {
      try {
        const compressed = bytes.subarray(dataStart, dataEnd);
        const xmlBuf =
          compression === 8 ? inflateRawSync(compressed) : compressed;
        return extractDocxXml(xmlBuf);
      } catch {
        return '';
      }
    }
    offset = dataEnd;
  }
  return '';
}

type ExtractedCvData = {
  fullName: string;
  headline: string;
  location: string;
  phone: string;
  website: string;
  summary: string;
  skills: string[];
  experiences: {
    title: string;
    organization: string;
    location: string;
    startDate: string;
    endDate: string;
    current: boolean;
    description: string;
  }[];
  education: {
    school: string;
    credential: string;
    field: string;
    startDate: string;
    endDate: string;
    description: string;
  }[];
  projects: {
    name: string;
    role: string;
    url: string;
    description: string;
    startDate: string;
    endDate: string;
  }[];
  certifications: { name: string; issuer: string; issuedOn: string }[];
};

function tryParseCvJson(raw: string): ExtractedCvData | null {
  try {
    const cleaned = raw
      .trim()
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first < 0 || last <= first) return null;
    const obj = JSON.parse(
      cleaned.slice(first, last + 1),
    ) as Partial<ExtractedCvData>;
    return {
      fullName: String(obj.fullName || '').trim(),
      headline: String(obj.headline || '').trim(),
      location: String(obj.location || '').trim(),
      phone: String(obj.phone || '').trim(),
      website: String(obj.website || '').trim(),
      summary: String(obj.summary || '').trim(),
      skills: Array.isArray(obj.skills)
        ? obj.skills
            .map((s) => {
              if (typeof s === 'string') return s.trim();
              if (s && typeof s === 'object') {
                const rec = s as Record<string, unknown>;
                return String(rec.name || rec.skill || rec.title || '').trim();
              }
              return '';
            })
            .filter(Boolean)
        : [],
      experiences: Array.isArray(obj.experiences)
        ? obj.experiences.map((e) => ({
            title: String(e?.title || ''),
            organization: String(e?.organization || ''),
            location: String(e?.location || ''),
            startDate: String(e?.startDate || ''),
            endDate: String(e?.endDate || ''),
            current: Boolean(e?.current),
            description: String(e?.description || ''),
          }))
        : [],
      education: Array.isArray(obj.education)
        ? obj.education.map((ed) => ({
            school: String(ed?.school || ''),
            credential: String(ed?.credential || ''),
            field: String(ed?.field || ''),
            startDate: String(ed?.startDate || ''),
            endDate: String(ed?.endDate || ''),
            description: String(ed?.description || ''),
          }))
        : [],
      projects: Array.isArray(obj.projects)
        ? obj.projects.map((p) => ({
            name: String(p?.name || ''),
            role: String(p?.role || ''),
            url: String(p?.url || ''),
            description: String(p?.description || ''),
            startDate: String(p?.startDate || ''),
            endDate: String(p?.endDate || ''),
          }))
        : [],
      certifications: Array.isArray(obj.certifications)
        ? obj.certifications.map((c) => ({
            name: String(c?.name || ''),
            issuer: String(c?.issuer || ''),
            issuedOn: String(c?.issuedOn || ''),
          }))
        : [],
    };
  } catch {
    return null;
  }
}

function extractStructuredCvFallback(text: string): ExtractedCvData {
  const hints = cvHints(text);
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const phone = text.match(/(\+?\d[\d\s\-()]{7,18}\d)/)?.[0] ?? '';
  const website = text.match(/https?:\/\/[^\s)]+/i)?.[0] ?? '';

  const sectionLabelRe =
    /^(\d+\.\s*)?(summary|about(\s+me)?|profile|work\s+experience|professional\s+experience|experience|work\s+history|employment(\s+history)?|academic\s+background|education(\s*&\s*training)?|technical\s+skills|core\s+skills|technologies|skills|personal\s+projects|key\s+projects|projects|certifications?(\s*&\s*licenses)?|awards)$/i;

  const isSectionHeader = (
    line: string,
  ): { label: string; rest: string } | null => {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx < 40) {
      const label = line.slice(0, colonIdx).replace(/[#*]+/g, '').trim();
      if (sectionLabelRe.test(label)) {
        return { label, rest: line.slice(colonIdx + 1).trim() };
      }
    }
    const clean = line.replace(/[:#*]+/g, '').trim();
    if (clean.length < 48 && sectionLabelRe.test(clean)) {
      return { label: clean, rest: '' };
    }
    return null;
  };

  const section = (headerRe: RegExp) => {
    const startIdx = lines.findIndex((l) => {
      const parsed = isSectionHeader(l);
      return parsed ? headerRe.test(parsed.label) : false;
    });
    if (startIdx < 0) return [];
    const collected: string[] = [];
    const head = isSectionHeader(lines[startIdx]);
    if (head?.rest) collected.push(head.rest);
    for (let i = startIdx + 1; i < lines.length; i++) {
      if (isSectionHeader(lines[i])) {
        break;
      }
      const cleaned = lines[i].replace(/^[•\-*▪]+\s*/, '').trim();
      if (cleaned) collected.push(cleaned);
    }
    return collected;
  };

  const expLines = section(
    /^(\d+\.\s*)?(work\s+experience|professional\s+experience|experience|work\s+history|employment(\s+history)?)$/i,
  );
  const eduLines = section(
    /^(\d+\.\s*)?(academic\s+background|education(\s*&\s*training)?)$/i,
  );
  const projLines = section(
    /^(\d+\.\s*)?(personal\s+projects|key\s+projects|projects)$/i,
  );
  const certLines = section(
    /^(\d+\.\s*)?(certifications?(\s*&\s*licenses)?)$/i,
  );
  const sumLines = section(/^(\d+\.\s*)?(summary|about(\s+me)?|profile)$/i);
  const skillLines = section(
    /^(\d+\.\s*)?(technical\s+skills|core\s+skills|technologies|skills)$/i,
  );

  const extraSkills = skillLines
    .join(', ')
    .split(/[,;|•·/]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1 && s.length < 45);
  const mergedSkills = Array.from(
    new Set([...hints.skills, ...extraSkills]),
  ).slice(0, 40);

  const experiences = expLines
    .filter((line) => line.length >= 6)
    .slice(0, 8)
    .map((line) => {
      const [titlePart, orgPart] = line.split(/\s+at\s+|\s+@\s+|\s+[-–|]\s+/i);
      return {
        title: (titlePart || line).slice(0, 120),
        organization: (orgPart || 'Recorded from CV').slice(0, 120),
        location: '',
        startDate: line.match(/\b(19|20)\d{2}\b/)?.[0] || '',
        endDate: '',
        current: /present|current/i.test(line),
        description: line,
      };
    });

  const education = eduLines
    .filter((line) => line.length >= 6)
    .slice(0, 5)
    .map((line) => {
      const [schoolPart, credPart] = line.split(/\s+[-–|,]\s+/);
      return {
        school: (schoolPart || line).slice(0, 140),
        credential: (credPart || '').slice(0, 120),
        field: '',
        startDate: '',
        endDate: line.match(/\b(19|20)\d{2}\b/)?.[0] || '',
        description: line,
      };
    });

  const projects = projLines
    .filter((line) => line.length >= 5)
    .slice(0, 6)
    .map((line) => {
      const [namePart, ...rest] = line.split(/\s*[:\-–]\s*/);
      return {
        name: (namePart || line).slice(0, 120),
        role: '',
        url: line.match(/https?:\/\/[^\s)]+/i)?.[0] || '',
        description: rest.join(' - ') || line,
        startDate: '',
        endDate: '',
      };
    });

  const certifications = certLines
    .filter((line) => line.length >= 4)
    .slice(0, 6)
    .map((line) => ({
      name: line.slice(0, 140),
      issuer: '',
      issuedOn: '',
    }));

  return {
    fullName: hints.possibleName,
    headline: hints.possibleHeadline,
    location: '',
    phone: phone.slice(0, 40),
    website: website.slice(0, 200),
    summary: sumLines.join(' ').slice(0, 1200) || hints.excerpt.slice(0, 400),
    skills: mergedSkills,
    experiences,
    education,
    projects,
    certifications,
  };
}
