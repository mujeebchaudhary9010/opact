# OPACT V2 — Master Upgrade Specification & Continuation Checklist

**Document Purpose:** Full-length specification, architecture blueprint, and live progress checklist for upgrading OPACT from V1 (warm-monochrome single-user-feeling MVP) to **OPACT V2** (multi-color, animated, character-illustrated, multi-user network, full-access AI, auto-CV extraction, live job feeds, Google Sign-In + Gmail API, and Admin Control Center).
Any AI agent (Antigravity, Cursor, Claude Code) can read this file + `OPACT_PROGRESS.md` to continue seamlessly from the exact unchecked box `[ ]`.

---

## 1. Visual Identity & Design Upgrade ("Vibrant Editorial OS")
- Replace the monotonous warm-brown/ivory wash (`#FAF8F3` / `#F4F0E8`) with an airy, high-contrast, multi-hue palette that reduces eye fatigue:
  - Canvas: Crisp Alabaster `#F7F9FC`, Secondary Surface `#EEF2F7`, Pure Card `#FFFFFF`.
  - Brand & Module Accents:
    - Primary Brand / Career: Deep Emerald `#0F5132` & Mint `#10B981`
    - AI Assistant: Royal Indigo `#4F46E5` & Soft Iris `#EEF2FF`
    - Opportunities & Jobs: Ocean Sapphire `#2563EB` & Sky `#EFF6FF`
    - Companies & Org: Teal Cyan `#0D9488` & Aqua `#CCFBF1`
    - Network & Relationships: Warm Amber `#D97706` & Honey `#FEF3C7`
    - Applications & Offers: Plum Violet `#7C3AED` & Lilac `#F3E8FF`
    - Alerts & Destructive: Coral Rose `#E11D48` & Blush `#FFE4E6`
- Add purposeful CSS animations (`floatSlow`, `fadeSlideUp`, `pulseGlow`, `gradientShift`, `shimmerBar`) respecting `prefers-reduced-motion`.
- Add custom illustrated SVG characters (`apps/web/src/components/ui/Characters.tsx`):
  - `NavigatorCharacter`: Explorer holding a compass & career map (Landing hero & Overview)
  - `AiCompanionCharacter`: Friendly geometric AI strategist with orbiting insight nodes (AI Assistant & Onboarding)
  - `NetworkDuoCharacter`: Two professionals connected by warm bridge arcs (Network, Relationships & Empty States)
  - `MilestoneCelebrationCharacter`: Achiever raising a banner/flag (Career Development & Empty States)

## 2. Full-Length Landing Page & Legal Pages
- Redesign `/` (`WelcomePage` in `apps/web/src/features/landing/LandingPage.tsx`):
  - Sticky header (`Features`, `AI & CV`, `Network`, `Pricing`, `FAQ`, `Sign in`, `Get started`)
  - Animated Hero with `NavigatorCharacter`, floating capability cards, and primary CTAs
  - Interactive Module Showcase (all 11 modules + Admin & Multi-user highlights with distinct module color themes)
  - Live AI CV Extraction & Full-Access AI Assistant preview section
  - Multi-User Network & Live Job Feeds section
  - Transparent Freemium Pricing cards + FAQ accordion + Footer with live `/terms` and `/privacy` links
- Public `/terms` and `/privacy` routes backed by `site_documents` table (editable live from Admin Console).

## 3. Supabase Pooler Connection & Migration Fix
- Fix `supabase/migrations/0001_initial.sql`: PostgreSQL does not support `create policy if not exists`; replace with `drop policy if exists ...; create policy ...;`.
- Update `apps/api/src/db.ts`: `openPostgres(url)` detects Supabase Transaction Pooler (`:6543`) and automatically passes `{ max: 8, prepare: false }`; Session Pooler (`:5432`) works natively too.
- Document exact Supabase UI selection in both `docs/DEPLOYMENT.md` and Settings/Help: **Type = URI** (or **Node.js / Postgres.js**), **Method = Session pooler (`5432`)** (or Transaction pooler `6543`).

## 4. Multi-User Networking (Real Users Like LinkedIn)
- Extend `profiles` with `discoverable` (default `1`), `role` on `users` (`'user' | 'admin'`), and `status` on `users` (`'active' | 'suspended'`).
- `GET /api/people` & `GET /api/network/suggested` return **both** real discoverable OPACT members (`userId !== currentUserId`) AND catalog profiles, clearly tagged (`OPACT Member` vs `Sample`), with real `POST /api/network/requests` (`toUserId`) sending live connection requests + in-app notifications to the recipient!
- `GET /api/network/connections` & `GET /api/network/graph` render real accepted peer-to-peer user connections alongside saved contacts.
- Users can also message connected peers directly via Inbox or log correspondence.

## 5. Real External Job & Company Data (Not Hardcoded-Only)
- Add live authorized public job adapters in `apps/api/src/routes/jobs.ts`:
  - `POST /api/jobs/sync`: fetches real live remote/tech/general roles from **Remotive API** (`https://remotive.com/api/remote-jobs`) and **Arbeitnow API** (`https://www.arbeitnow.com/api/job-board-api`) (plus **Adzuna** when `ADZUNA_APP_ID`/`ADZUNA_APP_KEY` are configured in `.env`), upserts real companies + jobs into `companies` and `jobs` with `origin = 'live_api'` and real `apply_url` links!
  - Discovery screen has a one-click **"Sync Live Jobs"** button + source filter (`Live Feed`, `Added by you`, `Sample`), plus an expandable guide on adding Adzuna / Greenhouse / Lever company career feeds.

## 6. Google Sign-In OAuth + Gmail API + Detailed In-Screen Setup Guide
- Google Sign-In (`apps/api/src/routes/auth.ts`):
  - `GET /api/auth/google/start`: redirects to Google OAuth 2.0 (`openid email profile`) using `GOOGLE_CLIENT_ID` + `GOOGLE_REDIRECT_URI` (or `/api/auth/google/callback`).
  - `GET /api/auth/google/callback`: exchanges auth code for tokens, fetches Google `userinfo`, creates or links OPACT user (auto-verified email), creates session cookie, and redirects to `/app` or `/onboarding`.
  - Login & Register screens include **"Continue with Google"** button + clear status if `GOOGLE_CLIENT_ID` is not yet configured.
- Gmail API Integration (`apps/api/src/routes/settings.ts` & `apps/api/src/routes/inbox.ts`):
  - Complete OAuth callback handling (`GET /api/settings/connections/google/callback`) storing AES-256-GCM encrypted `access_token` + `refresh_token` in `connected_accounts`.
  - `POST /api/inbox/sync`: fetches real recent Gmail threads via `https://gmail.googleapis.com/gmail/v1/users/me/threads` (refreshing token automatically if needed) and stores them into `inbox_threads` / `inbox_messages`.
  - `POST /api/inbox/drafts/:id/send`: sends real RFC-2822 base64url email via `https://gmail.googleapis.com/gmail/v1/users/me/messages/send` when Google mailbox is connected.
  - Render a complete, step-by-step **Gmail API & Google Sign-In Setup Guide** directly inside Inbox & Connected Accounts screens (Google Cloud Console URL, Project creation, Enable Gmail API, OAuth Consent Screen + Scopes, Web Application Credentials + Exact Redirect URIs, and exact `.env` keys).

## 7. Automatic AI Extraction on CV/Document Upload
- Upgrade `apps/api/src/routes/career.ts` (`POST /api/career/cv/extract`):
  - Supports PDF, DOCX (extracts `word/document.xml` text via Node `zlib`), TXT, and Markdown.
  - When a BYOK AI key is configured: calls the user's AI provider with a structured JSON prompt to extract `profile` (`fullName`, `headline`, `location`, `phone`, `website`, `summary`), `skills[]`, `experiences[]`, `education[]`, `projects[]`, and `certifications[]`, and **automatically inserts non-duplicate entries** into the user's profile tables!
  - When no BYOK AI key is configured: uses an enhanced multi-section deterministic parser to extract contact info, skills, experiences, education, and projects automatically, and reports clearly whether AI or local parser extracted them.
  - Users can still manually add, edit, reorder, and delete all profile sections.

## 8. Unrestricted Full-Access AI Assistant
- Upgrade `apps/api/src/routes/ai.ts` & `apps/web/src/features/ai/AiAssistantModule.tsx`:
  - Remove mandatory restrictive `purpose`, `jobId`, and `companyId` dropdown gates from the main chat UX.
  - Default `user_consents` (`ai_profile`, `ai_cv`, `ai_applications`) to `1` for new users (still toggleable in Privacy Settings).
  - `buildFullWorkspaceContext` injects a compact, structured snapshot of the user's **entire workspace** (profile, experiences, education, skills, projects, certifications, goals, preferences, saved/recent jobs, applications, contacts, follow-ups, interviews, offers, latest uploaded CV text) so the user can ask anything across all modules in one natural conversation.

## 9. Admin Account & Admin Control Center (`/app/admin`)
- Schema & Auth:
  - `users.role` (`'user' | 'admin'`), `users.status` (`'active' | 'suspended'`), `site_documents` (`slug`, `title`, `content`, `updated_by`, `updated_at`), `admin_audit_logs`.
  - Auto-seed default Admin user on boot (`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`, defaulting in non-prod to `admin@opact.local` / `OpactAdmin!2026` with email verified & onboarding complete).
- Admin API (`/api/admin/*`) & UI (`/app/admin`):
  - Platform Analytics (users, verified, active apps, jobs, companies, AI usage)
  - User Management (search, verify, suspend/activate, promote/demote role, delete)
  - Notification Broadcaster (send system/announcement notifications to All Users or a selected user)
  - Legal & Policy Editor (live edit Terms & Conditions and Privacy Policy)
  - Platform Catalog Manager (create/delete platform jobs & companies)
  - Integration & Environment Health Inspector (live readiness of Postgres/SQLite, Encryption, Google OAuth, Gmail API, Resend, Adzuna)

---

## Live Execution Checklist
- [x] Read all existing `.md` files and audit current state
- [x] Create `OPACT_V2_MASTER_PLAN.md` master blueprint & checklist
- [x] Fix `supabase/migrations/0001_initial.sql` RLS syntax & `apps/api/src/db.ts` transaction pooler support + safe schema migrations (`users.role`, `users.status`, `profiles.discoverable`, `site_documents`, `admin_audit_logs`)
- [x] Implement Admin seed, `requireAdmin`, and `/api/admin/*` + `/api/public/legal/:slug` routes
- [x] Implement Google Sign-In OAuth + Gmail OAuth callback, sync & live send
- [x] Upgrade Multi-User People/Network discovery & peer connection requests
- [x] Implement Live Job Feeds (`Remotive`, `Arbeitnow`, `Adzuna`) sync endpoint
- [x] Implement Automatic AI + Enhanced Parser CV extraction into full profile (`skills`, `experiences`, `education`, `projects`, `certifications`, `contact`)
- [x] Upgrade AI Assistant backend to unrestricted full-workspace context
- [x] Build Vibrant Multi-Color Design System, Animations, and Custom SVG Characters
- [x] Build Full-Length Animated Landing Page (`/`) + Legal Pages (`/terms`, `/privacy`) + Google Sign-In UI
- [x] Build Admin Control Center UI (`/app/admin`)
- [x] Upgrade AI Assistant UI (full-access chat), Career Profile UI (one-click Auto-Extract CV), Opportunities UI (Sync Live Jobs), Network UI (real multi-user requests), and Inbox/Connections UI (detailed Gmail API setup guide + live sync)
- [x] Update tests (`@opact/api` + `@opact/web` + Playwright E2E) and run `lint`, `typecheck`, `build`, `test`
- [x] Update `OPACT_PROGRESS.md` and restart live dev server (`:5173` & `:8787`)
