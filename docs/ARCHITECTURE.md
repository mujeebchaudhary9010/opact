# OPACT System Architecture

## 1. Monorepo Layout
- `packages/shared`: Validation schemas (`schemas.ts`) and deterministic job scoring (`score.ts`). Consumed by both `@opact/api` and `@opact/web`.
- `apps/api`: Hono REST API (`/api/*`).
  - `src/index.ts`: Server entry, middleware (`loadSession`, CORS, `requireClientHeader`, error handler), route mounting, `/api/health`.
  - `src/routes/*`: Feature-modular Hono routers (`auth`, `career`, `dashboard`, `jobs`, `companies`, `network`, `applications`, `ai`, `inbox`, `development`, `interviews`, `notifications`, `settings`).
  - `src/ai/providers.ts`: Unified SSE streaming and key validation for Gemini, Groq, OpenRouter.
  - `src/db.ts` & `db/schema.sql`: Dual SQLite/Postgres driver and canonical relational schema.
- `apps/web`: Vite SPA deployed to Cloudflare Pages (proxies `/api` to API origin in dev/prod).
  - `src/styles/`: Design tokens & editorial typography.
  - `src/components/ui/`: Centralized design system primitives.
  - `src/components/layout/`: Persistent collapsible sidebar, breadcrumbs, global search, Ctrl/Cmd+K command palette, responsive mobile drawer.
  - `src/features/*`: Feature modules mapped 1-to-1 with backend domains.
- `supabase/migrations/`: PostgreSQL DDL + Row Level Security (RLS) policies for Supabase deployment.

## 2. Authentication & Session Flow
1. Registration creates user + default `profiles`, `user_settings`, `user_consents`, `notification_preferences`, `career_preferences`, `ai_preferences`, and `free` subscription.
2. Email verification uses single-use SHA-256 hashed tokens (`email_tokens`). In non-production without `RESEND_API_KEY`, the dev verification URL is returned once; in production without email config, returns `503 email_not_configured`.
3. Login verifies `scrypt` hash and sets `opact_session` (`HttpOnly; SameSite=Lax`).
4. Mutating requests require header `x-opact-client: web` as CSRF defense.

## 3. AI Context Retrieval Pipeline
Before calling an external AI provider:
1. Check `user_consents` (`ai_profile`, `ai_cv`, `ai_applications`).
2. Assemble only relevant snippets for the message `purpose` (e.g., `job_fit` attaches selected job + user skills/experience summary; `cv_review` attaches selected uploaded CV excerpt; `company_research` attaches selected company + departments).
3. Decrypt user's chosen provider key in memory only (`crypto.decryptSecret`), stream tokens via SSE to client, store assistant reply and character usage in `ai_usage`.
