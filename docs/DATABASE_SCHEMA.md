# OPACT Database Schema

Canonical DDL lives in [apps/api/db/schema.sql](../apps/api/db/schema.sql) and Postgres/Supabase migration in [supabase/migrations/0001_initial.sql](../supabase/migrations/0001_initial.sql).

## Entity Groups (45 Tables)
1. **Auth & Account**: `users`, `sessions`, `email_tokens`, `profiles`, `user_settings`, `user_consents`, `notification_preferences`, `files`.
2. **My Career**: `experiences`, `education`, `skills`, `certifications`, `projects`, `career_preferences`, `career_goals`.
3. **Companies & Org Intelligence**: `companies`, `company_departments`, `people`, `org_relationships`, `saved_companies`.
4. **Opportunities**: `jobs`, `saved_jobs`, `job_scores`.
5. **Network & Relationships**: `contact_categories`, `contacts`, `contact_category_links`, `contact_notes`, `interactions`, `follow_ups`, `connections`, `connection_requests`.
6. **Applications**: `applications`, `application_events`, `application_documents`, `application_prep`.
7. **AI (BYOK)**: `ai_credentials`, `ai_preferences`, `ai_conversations`, `ai_messages`, `ai_usage`.
8. **Inbox & Integrations**: `connected_accounts`, `inbox_threads`, `inbox_messages`, `inbox_drafts`.
9. **Development**: `skill_assessments`, `learning_resources`, `learning_progress`, `career_milestones`.
10. **Interviews & Offers**: `interviews`, `interview_questions`, `interview_practice`, `job_offers`.
11. **System & Billing**: `notifications`, `activity_events`, `plans`, `subscriptions`, `subscription_intents`.

## Key Conventions
- UUID text primary keys (`id`), ISO-8601 UTC text timestamps (`created_at`, `updated_at`).
- Cascading deletes (`on delete cascade`) from `users(id)` for clean user-account deletion and strict isolation.
- Composite primary keys on join/saved tables (`saved_jobs`, `saved_companies`, `job_scores`, `contact_category_links`).
- Unique dedupe index on `notifications(user_id, dedupe_key)`.
