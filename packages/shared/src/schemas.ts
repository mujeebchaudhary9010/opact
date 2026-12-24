import { z } from 'zod';

export const identityTypes = [
  'student',
  'graduate',
  'seeker',
  'employed',
  'explorer',
] as const;

export const arrangements = ['remote', 'hybrid', 'onsite'] as const;
export const employmentTypes = [
  'full_time',
  'part_time',
  'contract',
  'internship',
] as const;
export const levels = [
  'intern',
  'junior',
  'mid',
  'senior',
  'lead',
  'executive',
] as const;
export const applicationStatuses = [
  'interested',
  'preparing',
  'applied',
  'assessment',
  'interview',
  'offer',
  'rejected',
] as const;

export const registerSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(10).max(200),
  fullName: z.string().trim().min(1).max(120),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

export const tokenSchema = z.object({
  token: z.string().min(20).max(300),
});

export const forgotSchema = z.object({
  email: z.string().trim().email(),
});

export const resetSchema = z.object({
  token: z.string().min(20).max(300),
  password: z.string().min(10).max(200),
});

export const onboardingSchema = z.object({
  identityType: z.enum(identityTypes),
  fullName: z.string().trim().min(1).max(120),
  location: z.string().trim().max(120).default(''),
  headline: z.string().trim().max(180).default(''),
  educationSummary: z.string().trim().max(500).default(''),
  experienceSummary: z.string().trim().max(500).default(''),
  skills: z.array(z.string().trim().min(1).max(60)).max(40).default([]),
  desiredRoles: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  industries: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  locations: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  salaryMin: z.number().int().nonnegative().nullable().default(null),
  salaryMax: z.number().int().nonnegative().nullable().default(null),
  currency: z.string().trim().max(8).default('USD'),
  employmentTypes: z.array(z.enum(employmentTypes)).max(4).default([]),
  arrangements: z.array(z.enum(arrangements)).max(3).default([]),
  goals: z.array(z.string().trim().min(1).max(180)).max(8).default([]),
  aiProfileConsent: z.boolean().default(false),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  headline: z.string().trim().max(180),
  location: z.string().trim().max(120),
  summary: z.string().trim().max(4000),
  identityType: z.enum(identityTypes).nullable(),
  phone: z.string().trim().max(40),
  website: z.string().trim().max(200),
  openToWork: z.boolean(),
});

export const experienceSchema = z.object({
  title: z.string().trim().min(1).max(140),
  organization: z.string().trim().min(1).max(140),
  location: z.string().trim().max(120).default(''),
  startDate: z.string().trim().max(20).default(''),
  endDate: z.string().trim().max(20).default(''),
  current: z.boolean().default(false),
  description: z.string().trim().max(4000).default(''),
});

export const educationSchema = z.object({
  school: z.string().trim().min(1).max(160),
  credential: z.string().trim().max(160).default(''),
  field: z.string().trim().max(160).default(''),
  startDate: z.string().trim().max(20).default(''),
  endDate: z.string().trim().max(20).default(''),
  description: z.string().trim().max(2000).default(''),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(80),
  level: z.number().int().min(1).max(5).default(3),
  category: z.string().trim().max(80).default(''),
});

export const certificationSchema = z.object({
  name: z.string().trim().min(1).max(160),
  issuer: z.string().trim().max(160).default(''),
  issuedOn: z.string().trim().max(20).default(''),
  expiresOn: z.string().trim().max(20).default(''),
  credentialUrl: z.string().trim().max(300).default(''),
});

export const projectSchema = z.object({
  name: z.string().trim().min(1).max(160),
  role: z.string().trim().max(120).default(''),
  url: z.string().trim().max(300).default(''),
  description: z.string().trim().max(4000).default(''),
  startDate: z.string().trim().max(20).default(''),
  endDate: z.string().trim().max(20).default(''),
});

export const preferencesSchema = z.object({
  desiredRoles: z.array(z.string().trim().min(1).max(80)).max(12),
  industries: z.array(z.string().trim().min(1).max(80)).max(12),
  locations: z.array(z.string().trim().min(1).max(80)).max(12),
  salaryMin: z.number().int().nonnegative().nullable(),
  salaryMax: z.number().int().nonnegative().nullable(),
  currency: z.string().trim().max(8),
  employmentTypes: z.array(z.enum(employmentTypes)).max(4),
  arrangements: z.array(z.enum(arrangements)).max(3),
  weights: z.object({
    skills: z.number().min(0).max(1),
    experience: z.number().min(0).max(1),
    education: z.number().min(0).max(1),
    location: z.number().min(0).max(1),
    preferences: z.number().min(0).max(1),
    salary: z.number().min(0).max(1),
  }),
});

export const goalSchema = z.object({
  title: z.string().trim().min(1).max(180),
  detail: z.string().trim().max(2000).default(''),
  targetRole: z.string().trim().max(140).default(''),
  targetDate: z.string().trim().max(20).default(''),
  status: z.enum(['active', 'paused', 'done']).default('active'),
});

export const userJobSchema = z.object({
  title: z.string().trim().min(1).max(160),
  companyName: z.string().trim().min(1).max(160),
  location: z.string().trim().max(120).default(''),
  arrangement: z.enum(arrangements).or(z.literal('')).default(''),
  employmentType: z.enum(employmentTypes).or(z.literal('')).default(''),
  level: z.enum(levels).or(z.literal('')).default(''),
  category: z.string().trim().max(80).default(''),
  salaryMin: z.number().int().nonnegative().nullable().default(null),
  salaryMax: z.number().int().nonnegative().nullable().default(null),
  currency: z.string().trim().max(8).default('USD'),
  description: z.string().trim().max(8000).default(''),
  responsibilities: z.string().trim().max(8000).default(''),
  requirements: z.string().trim().max(8000).default(''),
  qualifications: z.string().trim().max(4000).default(''),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  applyUrl: z.string().trim().max(400).default(''),
});

export const contactSchema = z.object({
  fullName: z.string().trim().min(1).max(140),
  headline: z.string().trim().max(180).default(''),
  email: z.string().trim().max(180).default(''),
  phone: z.string().trim().max(40).default(''),
  companyName: z.string().trim().max(160).default(''),
  title: z.string().trim().max(140).default(''),
  location: z.string().trim().max(120).default(''),
  warmth: z.enum(['new', 'warm', 'close']).default('new'),
  categoryIds: z.array(z.string()).max(12).default([]),
});

export const noteSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export const interactionSchema = z.object({
  channel: z.enum(['meeting', 'email', 'call', 'event', 'note']),
  summary: z.string().trim().min(1).max(2000),
  occurredAt: z.string().trim().min(4).max(40),
});

export const followUpSchema = z.object({
  contactId: z.string().min(1),
  dueOn: z.string().trim().min(4).max(20),
  note: z.string().trim().max(1000).default(''),
});

export const applicationSchema = z.object({
  jobId: z.string().nullable().default(null),
  companyName: z.string().trim().min(1).max(160),
  roleTitle: z.string().trim().min(1).max(160),
  location: z.string().trim().max(120).default(''),
  status: z.enum(applicationStatuses).default('interested'),
  notes: z.string().trim().max(4000).default(''),
  deadline: z.string().trim().max(20).default(''),
  nextAction: z.string().trim().max(240).default(''),
});

export const applicationStatusSchema = z.object({
  status: z.enum(applicationStatuses),
  note: z.string().trim().max(1000).default(''),
});

export const aiKeySchema = z.object({
  provider: z.enum(['gemini', 'groq', 'openrouter']),
  apiKey: z.string().trim().min(8).max(400),
  model: z.string().trim().min(1).max(120),
});

export const aiMessageSchema = z.object({
  content: z.string().trim().min(1).max(12000),
  purpose: z
    .enum([
      'general',
      'career_advice',
      'cv_review',
      'job_fit',
      'company_research',
      'interview_prep',
      'skill_gap',
      'writing',
      'planning',
    ])
    .default('general'),
  jobId: z.string().nullable().default(null),
  companyId: z.string().nullable().default(null),
  fileId: z.string().nullable().default(null),
});

export const draftSchema = z.object({
  toLabel: z.string().trim().max(180).default(''),
  subject: z.string().trim().max(200).default(''),
  body: z.string().trim().max(12000).default(''),
  threadId: z.string().nullable().default(null),
});

export const loggedMessageSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(8000),
  direction: z.enum(['outbound_logged', 'inbound_logged']),
  occurredAt: z.string().trim().min(4).max(40),
  contactId: z.string().nullable().default(null),
  companyId: z.string().nullable().default(null),
  applicationId: z.string().nullable().default(null),
  threadId: z.string().nullable().default(null),
});

export const interviewSchema = z.object({
  applicationId: z.string().nullable().default(null),
  companyName: z.string().trim().min(1).max(160),
  roleTitle: z.string().trim().min(1).max(160),
  scheduledAt: z.string().trim().min(4).max(40),
  durationMin: z.number().int().min(10).max(480).default(45),
  format: z.enum(['video', 'phone', 'onsite', 'other']).default('video'),
  location: z.string().trim().max(160).default(''),
  notes: z.string().trim().max(4000).default(''),
});

export const offerSchema = z.object({
  applicationId: z.string().nullable().default(null),
  companyName: z.string().trim().min(1).max(160),
  roleTitle: z.string().trim().min(1).max(160),
  baseSalary: z.number().int().nonnegative().nullable().default(null),
  currency: z.string().trim().max(8).default('USD'),
  bonus: z.string().trim().max(200).default(''),
  equity: z.string().trim().max(200).default(''),
  benefits: z.string().trim().max(2000).default(''),
  location: z.string().trim().max(120).default(''),
  arrangement: z.enum(arrangements).or(z.literal('')).default(''),
  growthNotes: z.string().trim().max(2000).default(''),
  prioritiesNote: z.string().trim().max(2000).default(''),
});

export const settingsSchema = z.object({
  theme: z.enum(['ivory', 'dusk']),
  density: z.enum(['comfortable', 'compact']),
  timezone: z.string().trim().max(80),
});

export const privacySchema = z.object({
  aiProfile: z.boolean(),
  aiCv: z.boolean(),
  aiApplications: z.boolean(),
  productUpdates: z.boolean(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  nextPassword: z.string().min(10).max(200),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
