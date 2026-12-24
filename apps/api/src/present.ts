import { bool, num, parseJson, type Row, str } from './db';

export function profileOf(row: Row) {
  return {
    userId: str(row, 'user_id'),
    fullName: str(row, 'full_name'),
    headline: str(row, 'headline'),
    location: str(row, 'location'),
    summary: str(row, 'summary'),
    identityType: row.identity_type ? str(row, 'identity_type') : null,
    phone: str(row, 'phone'),
    website: str(row, 'website'),
    avatarFileId: row.avatar_file_id ? str(row, 'avatar_file_id') : null,
    onboardingCompleted: bool(row, 'onboarding_completed'),
    openToWork: bool(row, 'open_to_work'),
    discoverable: row.discoverable == null ? true : bool(row, 'discoverable'),
    updatedAt: str(row, 'updated_at'),
  };
}

export function settingsOf(row: Row) {
  return {
    theme: str(row, 'theme') || 'ivory',
    density: str(row, 'density') || 'comfortable',
    timezone: str(row, 'timezone') || 'UTC',
  };
}

export function consentsOf(row: Row) {
  return {
    aiProfile: bool(row, 'ai_profile'),
    aiCv: bool(row, 'ai_cv'),
    aiApplications: bool(row, 'ai_applications'),
    productUpdates: bool(row, 'product_updates'),
  };
}

export function jobOf(
  row: Row,
  extras: { score?: number | null; saved?: boolean; breakdown?: unknown } = {},
) {
  return {
    id: str(row, 'id'),
    companyId: row.company_id ? str(row, 'company_id') : null,
    companyName: str(row, 'company_name'),
    industry: str(row, 'industry'),
    title: str(row, 'title'),
    location: str(row, 'location'),
    arrangement: str(row, 'arrangement'),
    employmentType: str(row, 'employment_type'),
    level: str(row, 'level'),
    category: str(row, 'category'),
    salaryMin: num(row, 'salary_min'),
    salaryMax: num(row, 'salary_max'),
    currency: str(row, 'currency') || 'USD',
    description: str(row, 'description'),
    responsibilities: str(row, 'responsibilities'),
    requirements: str(row, 'requirements'),
    qualifications: str(row, 'qualifications'),
    skills: parseJson<string[]>(row.skills_json, []),
    postedAt: str(row, 'posted_at'),
    applyUrl: str(row, 'apply_url'),
    origin: str(row, 'origin'),
    createdBy: row.created_by ? str(row, 'created_by') : null,
    score: extras.score === undefined ? null : extras.score,
    saved: Boolean(extras.saved),
    breakdown: extras.breakdown ?? null,
  };
}

export function companyOf(row: Row, saved = false) {
  return {
    id: str(row, 'id'),
    name: str(row, 'name'),
    industry: str(row, 'industry'),
    description: str(row, 'description'),
    website: str(row, 'website'),
    headquarters: str(row, 'headquarters'),
    locations: parseJson<string[]>(row.locations_json, []),
    size: str(row, 'size'),
    logoColor: str(row, 'logo_color'),
    founded: str(row, 'founded'),
    origin: str(row, 'origin'),
    saved,
  };
}

export function personOf(row: Row) {
  return {
    id: str(row, 'id'),
    companyId: str(row, 'company_id'),
    companyName: str(row, 'company_name'),
    departmentId: row.department_id ? str(row, 'department_id') : null,
    departmentName: str(row, 'department_name'),
    fullName: str(row, 'full_name'),
    headline: str(row, 'headline'),
    title: str(row, 'title'),
    location: str(row, 'location'),
    summary: str(row, 'summary'),
    skills: parseJson<string[]>(row.skills_json, []),
    experience: parseJson<
      { title: string; organization: string; note?: string }[]
    >(row.experience_json, []),
    education: parseJson<{ school: string; credential?: string }[]>(
      row.education_json,
      [],
    ),
    links: parseJson<{ label: string; url: string }[]>(row.links_json, []),
    origin: str(row, 'origin'),
  };
}
