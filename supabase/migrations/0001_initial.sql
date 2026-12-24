create table if not exists users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  email_verified integer not null default 0,
  role text not null default 'user',
  status text not null default 'active',
  created_at text not null,
  updated_at text not null
);

create table if not exists sessions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at text not null,
  created_at text not null
);

create table if not exists email_tokens (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  purpose text not null,
  token_hash text not null unique,
  expires_at text not null,
  used_at text,
  created_at text not null
);

create table if not exists profiles (
  user_id text primary key references users(id) on delete cascade,
  full_name text not null default '',
  headline text not null default '',
  location text not null default '',
  summary text not null default '',
  identity_type text,
  phone text not null default '',
  website text not null default '',
  avatar_file_id text,
  onboarding_completed integer not null default 0,
  open_to_work integer not null default 0,
  discoverable integer not null default 1,
  updated_at text not null
);

create table if not exists user_settings (
  user_id text primary key references users(id) on delete cascade,
  theme text not null default 'ivory',
  density text not null default 'comfortable',
  timezone text not null default 'UTC'
);

create table if not exists user_consents (
  user_id text primary key references users(id) on delete cascade,
  ai_profile integer not null default 1,
  ai_cv integer not null default 1,
  ai_applications integer not null default 1,
  product_updates integer not null default 0,
  updated_at text not null
);

create table if not exists notification_preferences (
  user_id text primary key references users(id) on delete cascade,
  opportunities integer not null default 1,
  applications integer not null default 1,
  networking integer not null default 1,
  relationships integer not null default 1,
  interviews integer not null default 1,
  ai integer not null default 1,
  system integer not null default 1
);

create table if not exists files (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  name text not null,
  mime text not null,
  size integer not null,
  storage text not null,
  path text not null,
  extracted_text text,
  created_at text not null
);

create table if not exists experiences (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  title text not null,
  organization text not null,
  location text not null default '',
  start_date text not null default '',
  end_date text not null default '',
  is_current integer not null default 0,
  description text not null default '',
  sort_order integer not null default 0
);

create table if not exists education (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  school text not null,
  credential text not null default '',
  field text not null default '',
  start_date text not null default '',
  end_date text not null default '',
  description text not null default '',
  sort_order integer not null default 0
);

create table if not exists skills (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  name text not null,
  level integer not null default 3,
  category text not null default '',
  sort_order integer not null default 0
);

create table if not exists certifications (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  name text not null,
  issuer text not null default '',
  issued_on text not null default '',
  expires_on text not null default '',
  credential_url text not null default '',
  sort_order integer not null default 0
);

create table if not exists projects (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  name text not null,
  role text not null default '',
  url text not null default '',
  description text not null default '',
  start_date text not null default '',
  end_date text not null default '',
  sort_order integer not null default 0
);

create table if not exists career_preferences (
  user_id text primary key references users(id) on delete cascade,
  desired_roles text not null default '[]',
  industries text not null default '[]',
  locations text not null default '[]',
  salary_min integer,
  salary_max integer,
  currency text not null default 'USD',
  employment_types text not null default '[]',
  arrangements text not null default '[]',
  weights text not null default '{}'
);

create table if not exists career_goals (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  title text not null,
  detail text not null default '',
  target_role text not null default '',
  target_date text not null default '',
  status text not null default 'active',
  created_at text not null
);

create table if not exists companies (
  id text primary key,
  name text not null,
  industry text not null default '',
  description text not null default '',
  website text not null default '',
  headquarters text not null default '',
  locations_json text not null default '[]',
  size text not null default '',
  logo_color text not null default '#183F35',
  founded text not null default '',
  origin text not null,
  created_by text references users(id) on delete set null,
  created_at text not null
);

create table if not exists company_departments (
  id text primary key,
  company_id text not null references companies(id) on delete cascade,
  name text not null,
  summary text not null default '',
  parent_id text
);

create table if not exists people (
  id text primary key,
  company_id text not null references companies(id) on delete cascade,
  department_id text references company_departments(id) on delete set null,
  full_name text not null,
  headline text not null default '',
  title text not null default '',
  location text not null default '',
  summary text not null default '',
  skills_json text not null default '[]',
  experience_json text not null default '[]',
  education_json text not null default '[]',
  links_json text not null default '[]',
  origin text not null,
  created_at text not null
);

create table if not exists org_relationships (
  id text primary key,
  company_id text not null references companies(id) on delete cascade,
  person_id text not null references people(id) on delete cascade,
  manager_id text references people(id) on delete set null,
  verification text not null,
  note text not null default ''
);

create table if not exists jobs (
  id text primary key,
  company_id text references companies(id) on delete set null,
  title text not null,
  location text not null default '',
  arrangement text not null default '',
  employment_type text not null default '',
  level text not null default '',
  category text not null default '',
  salary_min integer,
  salary_max integer,
  currency text not null default 'USD',
  description text not null default '',
  responsibilities text not null default '',
  requirements text not null default '',
  qualifications text not null default '',
  skills_json text not null default '[]',
  posted_at text not null,
  apply_url text not null default '',
  origin text not null,
  created_by text references users(id) on delete cascade,
  created_at text not null
);

create table if not exists saved_jobs (
  user_id text not null references users(id) on delete cascade,
  job_id text not null references jobs(id) on delete cascade,
  created_at text not null,
  primary key (user_id, job_id)
);

create table if not exists saved_companies (
  user_id text not null references users(id) on delete cascade,
  company_id text not null references companies(id) on delete cascade,
  created_at text not null,
  primary key (user_id, company_id)
);

create table if not exists job_scores (
  user_id text not null references users(id) on delete cascade,
  job_id text not null references jobs(id) on delete cascade,
  score real,
  breakdown text not null,
  weights text not null,
  computed_at text not null,
  primary key (user_id, job_id)
);

create table if not exists contact_categories (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  name text not null,
  color text not null default '#26745C'
);

create table if not exists contacts (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  full_name text not null,
  headline text not null default '',
  email text not null default '',
  phone text not null default '',
  company_name text not null default '',
  title text not null default '',
  location text not null default '',
  warmth text not null default 'new',
  source_person_id text,
  created_at text not null,
  updated_at text not null
);

create table if not exists contact_category_links (
  contact_id text not null references contacts(id) on delete cascade,
  category_id text not null references contact_categories(id) on delete cascade,
  primary key (contact_id, category_id)
);

create table if not exists contact_notes (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  contact_id text references contacts(id) on delete cascade,
  person_id text,
  body text not null,
  created_at text not null
);

create table if not exists interactions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  contact_id text not null references contacts(id) on delete cascade,
  channel text not null,
  summary text not null,
  occurred_at text not null,
  created_at text not null
);

create table if not exists follow_ups (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  contact_id text not null references contacts(id) on delete cascade,
  due_on text not null,
  note text not null default '',
  status text not null default 'open',
  created_at text not null
);

create table if not exists connections (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  person_id text,
  contact_id text,
  peer_user_id text references users(id) on delete cascade,
  created_at text not null
);

create table if not exists connection_requests (
  id text primary key,
  from_user_id text not null references users(id) on delete cascade,
  to_user_id text not null references users(id) on delete cascade,
  note text not null default '',
  status text not null default 'pending',
  created_at text not null
);

create table if not exists applications (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  job_id text references jobs(id) on delete set null,
  company_name text not null,
  role_title text not null,
  location text not null default '',
  status text not null,
  notes text not null default '',
  deadline text not null default '',
  next_action text not null default '',
  created_at text not null,
  updated_at text not null
);

create table if not exists application_events (
  id text primary key,
  application_id text not null references applications(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  kind text not null,
  from_status text,
  to_status text,
  note text not null default '',
  created_at text not null
);

create table if not exists application_documents (
  id text primary key,
  application_id text not null references applications(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  file_id text not null references files(id) on delete cascade,
  label text not null default '',
  created_at text not null
);

create table if not exists application_prep (
  application_id text primary key references applications(id) on delete cascade,
  resume_ready integer not null default 0,
  stories text not null default '',
  questions text not null default '',
  updated_at text not null
);

create table if not exists ai_credentials (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  provider text not null,
  key_ciphertext text not null,
  key_last4 text not null,
  model text not null,
  created_at text not null,
  updated_at text not null,
  unique (user_id, provider)
);

create table if not exists ai_preferences (
  user_id text primary key references users(id) on delete cascade,
  default_provider text,
  fallback_provider text,
  temperature real not null default 0.4
);

create table if not exists ai_conversations (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  title text not null,
  saved integer not null default 0,
  created_at text not null,
  updated_at text not null
);

create table if not exists ai_messages (
  id text primary key,
  conversation_id text not null references ai_conversations(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  role text not null,
  content text not null,
  purpose text not null default 'general',
  incomplete integer not null default 0,
  created_at text not null
);

create table if not exists ai_usage (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  provider text not null,
  model text not null,
  prompt_chars integer not null default 0,
  completion_chars integer not null default 0,
  created_at text not null
);

create table if not exists connected_accounts (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  provider text not null,
  account_label text not null default '',
  scopes text not null default '',
  token_ciphertext text,
  status text not null,
  created_at text not null
);

create table if not exists inbox_threads (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  subject text not null,
  company_id text,
  application_id text,
  contact_id text,
  created_at text not null,
  updated_at text not null
);

create table if not exists inbox_messages (
  id text primary key,
  thread_id text not null references inbox_threads(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  direction text not null,
  body text not null,
  occurred_at text not null,
  created_at text not null
);

create table if not exists inbox_drafts (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  thread_id text,
  to_label text not null default '',
  subject text not null default '',
  body text not null default '',
  created_at text not null,
  updated_at text not null
);

create table if not exists skill_assessments (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  skill_name text not null,
  level integer not null,
  note text not null default '',
  assessed_on text not null
);

create table if not exists learning_resources (
  id text primary key,
  user_id text references users(id) on delete cascade,
  title text not null,
  url text not null,
  skill_name text not null default '',
  kind text not null default 'article',
  origin text not null,
  created_at text not null
);

create table if not exists learning_progress (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  resource_id text not null references learning_resources(id) on delete cascade,
  status text not null,
  note text not null default '',
  updated_at text not null,
  unique (user_id, resource_id)
);

create table if not exists career_milestones (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  title text not null,
  detail text not null default '',
  occurred_on text not null default '',
  created_at text not null
);

create table if not exists interviews (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  application_id text references applications(id) on delete set null,
  company_name text not null,
  role_title text not null,
  scheduled_at text not null,
  duration_min integer not null default 45,
  format text not null default 'video',
  location text not null default '',
  notes text not null default '',
  created_at text not null
);

create table if not exists interview_questions (
  id text primary key,
  interview_id text not null references interviews(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  prompt text not null,
  category text not null default 'general',
  notes text not null default '',
  created_at text not null
);

create table if not exists interview_practice (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  interview_id text,
  question text not null,
  answer text not null,
  feedback text,
  created_at text not null
);

create table if not exists job_offers (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  application_id text references applications(id) on delete set null,
  company_name text not null,
  role_title text not null,
  base_salary integer,
  currency text not null default 'USD',
  bonus text not null default '',
  equity text not null default '',
  benefits text not null default '',
  location text not null default '',
  arrangement text not null default '',
  growth_notes text not null default '',
  priorities_note text not null default '',
  created_at text not null
);

create table if not exists notifications (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  category text not null,
  title text not null,
  body text not null default '',
  href text not null default '',
  read_at text,
  dedupe_key text,
  created_at text not null
);

create table if not exists activity_events (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  kind text not null,
  summary text not null,
  href text not null default '',
  created_at text not null
);

create table if not exists plans (
  id text primary key,
  name text not null,
  price_cents integer not null,
  summary text not null,
  features_json text not null
);

create table if not exists subscriptions (
  user_id text primary key references users(id) on delete cascade,
  plan_id text not null references plans(id),
  status text not null,
  updated_at text not null
);

create table if not exists subscription_intents (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  plan_id text not null,
  created_at text not null
);

create table if not exists site_documents (
  slug text primary key,
  title text not null,
  content text not null,
  updated_by text,
  updated_at text not null
);

create table if not exists admin_audit_logs (
  id text primary key,
  admin_user_id text not null references users(id) on delete cascade,
  action text not null,
  target text not null default '',
  detail text not null default '',
  created_at text not null
);

create index if not exists idx_sessions_user on sessions(user_id);
create index if not exists idx_jobs_company on jobs(company_id);
create index if not exists idx_jobs_origin on jobs(origin);
create index if not exists idx_people_company on people(company_id);
create index if not exists idx_people_dept on people(department_id);
create index if not exists idx_contacts_user on contacts(user_id);
create index if not exists idx_applications_user on applications(user_id);
create index if not exists idx_notifications_user on notifications(user_id);
create unique index if not exists idx_notifications_dedupe on notifications(user_id, dedupe_key);
create index if not exists idx_skills_user on skills(user_id);
create index if not exists idx_followups_user on follow_ups(user_id, status);

-- Supabase Row Level Security (RLS) policies for user-owned tables
do $$
declare
  t text;
  user_owned_tables text[] := array[
    'profiles', 'user_settings', 'user_consents', 'notification_preferences', 'files',
    'experiences', 'education', 'skills', 'certifications', 'projects',
    'career_preferences', 'career_goals', 'saved_jobs', 'saved_companies', 'job_scores',
    'contact_categories', 'contacts', 'contact_notes', 'interactions', 'follow_ups',
    'connections', 'applications', 'application_events', 'application_documents',
    'ai_credentials', 'ai_preferences', 'ai_conversations', 'ai_messages', 'ai_usage',
    'connected_accounts', 'inbox_threads', 'inbox_messages', 'inbox_drafts',
    'skill_assessments', 'learning_progress', 'career_milestones',
    'interviews', 'interview_questions', 'interview_practice', 'job_offers',
    'notifications', 'activity_events', 'subscriptions', 'subscription_intents'
  ];
begin
  foreach t in array user_owned_tables loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists %I on %I;', t || '_owner_policy', t);
    execute format(
      'create policy %I on %I for all using (user_id = auth.uid()::text) with check (user_id = auth.uid()::text);',
      t || '_owner_policy',
      t
    );
  end loop;
end $$;
