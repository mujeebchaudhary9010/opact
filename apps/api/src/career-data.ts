import { DEFAULT_WEIGHTS, type ScoreWeights } from '@opact/shared';
import { bool, type Db, now, num, parseJson, type Row, str } from './db';

export async function scoreContext(db: Db, userId: string) {
  const profile = await db.get('select * from profiles where user_id = ?', [
    userId,
  ]);
  const skills = await db.all<Row>(
    'select name, level from skills where user_id = ?',
    [userId],
  );
  const experiences = await db.all<Row>(
    'select * from experiences where user_id = ?',
    [userId],
  );
  const education = await db.get<{ count: number }>(
    'select count(*) as count from education where user_id = ?',
    [userId],
  );
  const prefs = await db.get(
    'select * from career_preferences where user_id = ?',
    [userId],
  );
  let years = 0;
  let dated = false;
  for (const experience of experiences) {
    const span = yearsBetween(
      str(experience, 'start_date'),
      str(experience, 'end_date'),
      bool(experience, 'is_current'),
    );
    if (span > 0) dated = true;
    years += span;
  }
  const weights = parseJson<Partial<ScoreWeights>>(prefs?.weights, {});
  return {
    profile: {
      location: str(profile, 'location'),
      skills: skills.map((skill) => ({
        name: str(skill, 'name'),
        level: Number(skill.level) || 3,
      })),
      experienceYears: dated ? Math.round(years * 10) / 10 : null,
      hasEducation: Number(education?.count ?? 0) > 0,
      desiredRoles: parseJson<string[]>(prefs?.desired_roles, []),
      industries: parseJson<string[]>(prefs?.industries, []),
      locations: parseJson<string[]>(prefs?.locations, []),
      salaryMin: num(prefs, 'salary_min'),
      salaryMax: num(prefs, 'salary_max'),
      employmentTypes: parseJson<string[]>(prefs?.employment_types, []),
      arrangements: parseJson<string[]>(prefs?.arrangements, []),
    },
    weights: { ...DEFAULT_WEIGHTS, ...weights },
    fullName: str(profile, 'full_name'),
    headline: str(profile, 'headline'),
    summary: str(profile, 'summary'),
  };
}

export function yearsBetween(
  start: string,
  end: string,
  current: boolean,
): number {
  const startMs = parseLooseDate(start);
  if (startMs == null) return 0;
  const endMs = current || !end ? Date.now() : parseLooseDate(end);
  if (endMs == null) return 0;
  return Math.max(0, (endMs - startMs) / (1000 * 60 * 60 * 24 * 365.25));
}

function parseLooseDate(value: string): number | null {
  if (!value) return null;
  const normalized =
    value.length === 4
      ? `${value}-01-01`
      : value.length === 7
        ? `${value}-01`
        : value;
  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function cvHints(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? '';
  const skillsLine = lines.find((line) => /^skills\b[:-]/i.test(line));
  const skills = skillsLine
    ? skillsLine
        .replace(/^skills\b[:-]\s*/i, '')
        .split(/[,|•;/]/)
        .map((item) => item.trim())
        .filter((item) => item.length > 1 && item.length < 40)
        .slice(0, 24)
    : [];
  const headline =
    lines.find((line, index) => index > 0 && line.length < 140) ?? '';
  return {
    possibleName: (lines[0] || '').slice(0, 120),
    possibleHeadline: headline.slice(0, 180),
    email,
    skills,
    excerpt: text.slice(0, 2000),
  };
}

export async function touchProfile(db: Db, userId: string) {
  await db.run('update profiles set updated_at = ? where user_id = ?', [
    now(),
    userId,
  ]);
}
