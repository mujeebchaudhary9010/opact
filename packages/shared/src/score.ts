export type ScoreWeights = {
  skills: number;
  experience: number;
  education: number;
  location: number;
  preferences: number;
  salary: number;
};

export const DEFAULT_WEIGHTS: ScoreWeights = {
  skills: 0.34,
  experience: 0.18,
  education: 0.08,
  location: 0.14,
  preferences: 0.16,
  salary: 0.1,
};

export type ScoreDimension = {
  key: keyof ScoreWeights;
  label: string;
  /** 0–1 when the dimension had enough information. */
  value: number | null;
  weight: number;
  reasons: string[];
};

export type JobScoreInput = {
  job: {
    title: string;
    location: string;
    arrangement: string;
    employmentType: string;
    level: string;
    skills: string[];
    salaryMin: number | null;
    salaryMax: number | null;
    requirements: string;
    qualifications: string;
    industry: string;
  };
  profile: {
    location: string;
    skills: { name: string; level: number }[];
    experienceYears: number | null;
    hasEducation: boolean;
    desiredRoles: string[];
    industries: string[];
    locations: string[];
    salaryMin: number | null;
    salaryMax: number | null;
    employmentTypes: string[];
    arrangements: string[];
  };
  weights?: Partial<ScoreWeights>;
};

export type JobScore = {
  /** Weighted estimate from 0 to 1. Null when nothing could be compared. */
  score: number | null;
  dimensions: ScoreDimension[];
  summary: string;
};

const LEVELS = [
  'intern',
  'junior',
  'mid',
  'senior',
  'lead',
  'executive',
] as const;

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((part) => part.length > 1);
}

function overlap(a: string[], b: string[]): number {
  const left = new Set(a.map((item) => item.toLowerCase()));
  const right = b.map((item) => item.toLowerCase()).filter(Boolean);
  if (right.length === 0 || left.size === 0) return 0;
  const hits = right.filter((item) => left.has(item));
  return hits.length / right.length;
}

function yearsToLevel(years: number): number {
  if (years < 0.5) return 0;
  if (years < 2) return 1;
  if (years < 5) return 2;
  if (years < 8) return 3;
  if (years < 12) return 4;
  return 5;
}

function normalizeWeights(input?: Partial<ScoreWeights>): ScoreWeights {
  const merged = { ...DEFAULT_WEIGHTS, ...input };
  const keys = Object.keys(DEFAULT_WEIGHTS) as (keyof ScoreWeights)[];
  for (const key of keys) {
    if (!Number.isFinite(merged[key]) || merged[key] < 0) merged[key] = 0;
  }
  const total = keys.reduce((sum, key) => sum + merged[key], 0);
  if (total <= 0) return { ...DEFAULT_WEIGHTS };
  const next = { ...merged };
  for (const key of keys) next[key] = merged[key] / total;
  return next;
}

function mentionsDegree(text: string): boolean {
  return /\b(bachelor|master|phd|degree|b\.s|b\.a|m\.s|mba)\b/i.test(text);
}

export function scoreJob(input: JobScoreInput): JobScore {
  const weights = normalizeWeights(input.weights);
  const { job, profile } = input;
  const dimensions: ScoreDimension[] = [];

  const jobSkills = job.skills.map((skill) => skill.trim()).filter(Boolean);
  const userSkills = profile.skills
    .map((skill) => skill.name.trim())
    .filter(Boolean);
  if (jobSkills.length === 0) {
    dimensions.push({
      key: 'skills',
      label: 'Skills',
      value: null,
      weight: weights.skills,
      reasons: [
        'This role does not list skills, so skill compatibility was left out of the estimate.',
      ],
    });
  } else if (userSkills.length === 0) {
    dimensions.push({
      key: 'skills',
      label: 'Skills',
      value: null,
      weight: weights.skills,
      reasons: [
        'Add skills to your career profile to compare them with this role.',
      ],
    });
  } else {
    const ratio = overlap(userSkills, jobSkills);
    const matched = jobSkills.filter((skill) =>
      userSkills.some((owned) => owned.toLowerCase() === skill.toLowerCase()),
    );
    const missing = jobSkills.filter(
      (skill) =>
        !matched.some((item) => item.toLowerCase() === skill.toLowerCase()),
    );
    dimensions.push({
      key: 'skills',
      label: 'Skills',
      value: ratio,
      weight: weights.skills,
      reasons: [
        matched.length
          ? `Shared skills: ${matched.join(', ')}.`
          : 'None of the listed skills match your profile yet.',
        missing.length
          ? `Not on your profile: ${missing.join(', ')}.`
          : 'Every listed skill appears on your profile.',
      ],
    });
  }

  const levelIndex = LEVELS.indexOf(job.level as (typeof LEVELS)[number]);
  if (levelIndex < 0 || profile.experienceYears == null) {
    dimensions.push({
      key: 'experience',
      label: 'Experience',
      value: null,
      weight: weights.experience,
      reasons: [
        profile.experienceYears == null
          ? 'Add dated experience so years of work can be compared with this level.'
          : 'This role has no recognizable experience level, so that comparison was skipped.',
      ],
    });
  } else {
    const distance = Math.abs(
      yearsToLevel(profile.experienceYears) - levelIndex,
    );
    const value = clamp01(1 - distance / 4);
    dimensions.push({
      key: 'experience',
      label: 'Experience',
      value,
      weight: weights.experience,
      reasons: [
        `About ${profile.experienceYears.toFixed(1)} years of recorded experience, compared with a ${job.level} listing.`,
        distance === 0
          ? 'The recorded span sits in the same band as the listing.'
          : `The listing sits ${distance} band${distance === 1 ? '' : 's'} away from the recorded span.`,
      ],
    });
  }

  const degreeRequired = mentionsDegree(
    `${job.requirements}\n${job.qualifications}`,
  );
  if (!degreeRequired) {
    dimensions.push({
      key: 'education',
      label: 'Education',
      value: null,
      weight: weights.education,
      reasons: [
        'No degree requirement was detected in the listing, so education was not scored.',
      ],
    });
  } else {
    dimensions.push({
      key: 'education',
      label: 'Education',
      value: profile.hasEducation ? 1 : 0.2,
      weight: weights.education,
      reasons: [
        profile.hasEducation
          ? 'The listing mentions a degree, and your profile includes education.'
          : 'The listing mentions a degree, and your profile has no education record yet.',
      ],
    });
  }

  const arrangement = job.arrangement.toLowerCase();
  const userArrangements = profile.arrangements.map((item) =>
    item.toLowerCase(),
  );
  const places = [...profile.locations, profile.location]
    .map((item) => item.toLowerCase())
    .filter(Boolean);
  const jobPlace = job.location.toLowerCase();
  if (!arrangement && places.length === 0) {
    dimensions.push({
      key: 'location',
      label: 'Location',
      value: null,
      weight: weights.location,
      reasons: [
        'Location preferences and a profile location are both empty, so location was not scored.',
      ],
    });
  } else if (
    arrangement === 'remote' &&
    (userArrangements.length === 0 || userArrangements.includes('remote'))
  ) {
    dimensions.push({
      key: 'location',
      label: 'Location',
      value: 1,
      weight: weights.location,
      reasons: [
        'The role is remote, which fits an open or remote work preference.',
      ],
    });
  } else if (arrangement === 'remote' && !userArrangements.includes('remote')) {
    dimensions.push({
      key: 'location',
      label: 'Location',
      value: 0.35,
      weight: weights.location,
      reasons: [
        'The role is remote, and remote work is not among your selected arrangements.',
      ],
    });
  } else if (places.length === 0) {
    dimensions.push({
      key: 'location',
      label: 'Location',
      value: null,
      weight: weights.location,
      reasons: [
        'Add a location or preferred places to compare them with this role.',
      ],
    });
  } else {
    const hit = places.some(
      (place) => jobPlace.includes(place) || place.includes(jobPlace),
    );
    dimensions.push({
      key: 'location',
      label: 'Location',
      value: hit ? 1 : 0.25,
      weight: weights.location,
      reasons: [
        hit
          ? `The listing location overlaps with places you have named (${job.location}).`
          : `The listing location (${job.location || 'unspecified'}) does not overlap with your places.`,
      ],
    });
  }

  const prefChecks: { value: number; reason: string }[] = [];
  if (profile.desiredRoles.length > 0) {
    const roleScore = Math.max(
      ...profile.desiredRoles.map((role) => {
        const roleTokens = tokens(role);
        const titleTokens = tokens(job.title);
        if (roleTokens.length === 0 || titleTokens.length === 0) return 0;
        const hits = roleTokens.filter((token) => titleTokens.includes(token));
        return hits.length / roleTokens.length;
      }),
    );
    prefChecks.push({
      value: roleScore,
      reason:
        roleScore >= 0.5
          ? `The title shares language with a desired role (${job.title}).`
          : `The title is distant from your desired roles (${profile.desiredRoles.join(', ')}).`,
    });
  }
  if (profile.industries.length > 0 && job.industry) {
    const match = profile.industries.some(
      (item) => item.toLowerCase() === job.industry.toLowerCase(),
    );
    prefChecks.push({
      value: match ? 1 : 0.2,
      reason: match
        ? `The company industry matches a preference (${job.industry}).`
        : `The company industry (${job.industry}) is outside your selected industries.`,
    });
  }
  if (profile.employmentTypes.length > 0 && job.employmentType) {
    const match = profile.employmentTypes.some(
      (item) => item.toLowerCase() === job.employmentType.toLowerCase(),
    );
    prefChecks.push({
      value: match ? 1 : 0.2,
      reason: match
        ? `Employment type matches (${job.employmentType}).`
        : `Employment type ${job.employmentType} is not one you selected.`,
    });
  }
  if (profile.arrangements.length > 0 && arrangement) {
    const match = userArrangements.includes(arrangement);
    prefChecks.push({
      value: match ? 1 : 0.3,
      reason: match
        ? `Work arrangement matches (${arrangement}).`
        : `Work arrangement ${arrangement} is not one you selected.`,
    });
  }
  if (prefChecks.length === 0) {
    dimensions.push({
      key: 'preferences',
      label: 'Preferences',
      value: null,
      weight: weights.preferences,
      reasons: [
        'Career preferences are still empty, so they were not part of this estimate.',
      ],
    });
  } else {
    const value =
      prefChecks.reduce((sum, item) => sum + item.value, 0) / prefChecks.length;
    dimensions.push({
      key: 'preferences',
      label: 'Preferences',
      value,
      weight: weights.preferences,
      reasons: prefChecks.map((item) => item.reason),
    });
  }

  const jobHasSalary = job.salaryMin != null || job.salaryMax != null;
  const userHasSalary = profile.salaryMin != null || profile.salaryMax != null;
  if (!jobHasSalary || !userHasSalary) {
    dimensions.push({
      key: 'salary',
      label: 'Salary',
      value: null,
      weight: weights.salary,
      reasons: [
        !jobHasSalary
          ? 'No salary was published, so pay was left out of the estimate.'
          : 'Set a salary range in career preferences to compare pay.',
      ],
    });
  } else {
    const jMin = job.salaryMin ?? job.salaryMax ?? 0;
    const jMax = job.salaryMax ?? job.salaryMin ?? jMin;
    const uMin = profile.salaryMin ?? profile.salaryMax ?? 0;
    const uMax = profile.salaryMax ?? profile.salaryMin ?? uMin;
    const overlaps = jMax >= uMin && jMin <= uMax;
    const gap = overlaps
      ? 0
      : Math.min(Math.abs(jMax - uMin), Math.abs(uMax - jMin));
    const span = Math.max(uMax - uMin, jMax - jMin, 1);
    const value = overlaps ? 1 : clamp01(1 - gap / span);
    dimensions.push({
      key: 'salary',
      label: 'Salary',
      value,
      weight: weights.salary,
      reasons: [
        overlaps
          ? 'The published range overlaps the range you entered.'
          : 'The published range sits outside the range you entered.',
        'This compares numbers you and the listing provided. It is not a market valuation.',
      ],
    });
  }

  const active = dimensions.filter((dimension) => dimension.value != null);
  const weightSum = active.reduce(
    (sum, dimension) => sum + dimension.weight,
    0,
  );
  const score =
    weightSum === 0
      ? null
      : active.reduce(
          (sum, dimension) => sum + (dimension.value ?? 0) * dimension.weight,
          0,
        ) / weightSum;

  const summary =
    score == null
      ? 'Not enough overlapping information to estimate compatibility.'
      : `Compatibility estimate ${(score * 100).toFixed(0)} from ${active.length} dimension${active.length === 1 ? '' : 's'} with enough information. Dimensions without data were excluded and the remaining weights were renormalized.`;

  return { score, dimensions, summary };
}
