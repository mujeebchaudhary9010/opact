# OPACT Deployment & Operations (Vercel + Supabase)

## Target Topology
| Component | Target | Configuration |
|---|---|---|
| Full-Stack Web + API | Vercel | `vercel.json` + `api/index.ts` (Hono Node serverless) + `apps/web/dist` |
| Database | Supabase PostgreSQL | Run `supabase/migrations/0001_initial.sql`, set `DATABASE_URL` (Transaction Pooler `:6543` with SSL) |
| File Storage | Supabase Storage (or `/tmp` ephemeral in serverless) | Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` |

## Required Vercel Environment Variables
Set these in **Vercel → Project Settings → Environment Variables**:
- `DATABASE_URL`: `postgresql://postgres.diggznxneexworcexdvz:<URL_ENCODED_PASSWORD>@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres`
- `DATABASE_DRIVER`: `postgres`
- `NODE_ENV`: `production`
- `ENCRYPTION_KEY`: 64-character hex string (32 bytes) for encrypted AI keys & OAuth tokens (`openssl rand -hex 32`)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD`: Administrator credentials seeded on boot
- `PUBLIC_WEB_ORIGIN`: Production HTTPS URL of your Vercel deployment (e.g. `https://opact.vercel.app`)
- Optional integrations: `RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_AUTH_REDIRECT_URI`, `GOOGLE_REDIRECT_URI`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

## Health Check & Verification
- `GET /api/health` verifies Vercel serverless API liveness and Supabase PostgreSQL connectivity.
- Before first deploy, run `supabase/migrations/0001_initial.sql` in **Supabase SQL Editor** (app boot also executes safe schema migrations + core/admin seeding automatically).
