# OPACT Project Audit

**Audit Date:** 2026-12-11
**Repository State:** Partially initialized monorepo (Shared schemas/scoring complete, Backend foundation ~25% complete, Frontend 0% complete, Docs 0% complete).

## 1. Current Project Architecture

Monorepo managed by npm workspaces (`apps/*`, `packages/*`) with TypeScript 5.9, Biome 2.2, Vitest 3.2, and Playwright 1.55:

- `packages/shared` (`@opact/shared`): Shared Zod validation schemas (`src/schemas.ts`), explainable 6-dimension job compatibility scorer (`src/score.ts`), and unit tests (`src/score.test.ts`).
- `apps/api` (`@opact/api`): Hono REST API server with dual database support (`better-sqlite3` for local zero-dependency execution + `postgres` for Supabase PostgreSQL), `db/schema.sql` (45 normalized tables), AES-256-GCM secret encryption (`src/crypto.ts`), cookie session auth + CSRF header check (`src/auth.ts`, `src/http.ts`), BYOK AI provider streaming adapters for Gemini, Groq, and OpenRouter (`src/ai/providers.ts`), sample catalog seeding (`src/seed.ts`), and two route modules (`src/routes/auth.ts`, `src/routes/career.ts`).
- `apps/web` (`@opact/web`): Directory skeleton exists (`src/{app,components,features,lib,styles}`), no `package.json`, source files, or dependencies installed yet.
- `docs/` & `agent-memory/`: Empty directories awaiting permanent project memory.
- `supabase/migrations/`: Empty directory; `apps/api/db/schema.sql` holds the canonical SQL schema.

## 2. Existing Implementation Inventory

| Component | Status | Notes |
|---|---|---|
| Root config (`package.json`, `biome.json`, `tsconfig.base.json`, `.env.example`) | Complete | `node_modules` not yet installed. |
| `@opact/shared` (`schemas.ts`, `score.ts`, `score.test.ts`) | Complete | Covers all 15 modules' Zod schemas and weighted compatibility scoring. |
| `apps/api/db/schema.sql` | Complete | 45 tables with foreign keys, unique constraints, and indexes. |
| `apps/api/src/{db,crypto,auth,http,present,career-data,seed}.ts` | Complete | Clean helpers; `db.ts` supports SQLite and Postgres `?` -> `$n` translation. |
| `apps/api/src/ai/providers.ts` | Complete | Streaming SSE + key validation for Gemini, Groq, OpenRouter. |
| `apps/api/src/routes/auth.ts` | Complete | Register, verify, resend, login, logout, me, forgot/reset/change password, delete account. |
| `apps/api/src/routes/career.ts` | Complete | Profile, onboarding, CRUD + reorder for experiences/education/skills/certifications/projects, preferences, goals, CV preview/apply, local file upload/download. |
| `apps/api/src/index.ts` | Missing | App entrypoint, middleware wiring, route mounting, dev encryption key bootstrap, health check. |
| Remaining API routes (Opportunities, Companies/People, Network/Relationships, Applications, AI, Inbox, Development, Interviews/Offers, Notifications, Settings/Subscriptions, Dashboard/Search) | Missing | Needs full implementation and integration tests. |
| `@opact/web` | Missing | Needs Vite + React + TS + Tailwind + Router + TanStack Query + Design System + all 15 module screens. |
| Supabase Postgres RLS & migrations / Cloudflare Workers adapter | Missing | `schema.sql` uses SQLite-friendly types (`integer` booleans, `text` timestamps) compatible with Postgres, needs Postgres migration + RLS SQL and deployment docs. |

## 3. Technical Debt & Observations

1. **Dependencies not installed**: `node_modules` is absent; `npm install` needed after creating `apps/web/package.json`.
2. **Postgres compatibility in `db.ts` & `schema.sql`**: `db.ts` replaces `?` with `$n`, which works for standard parameterized queries, though `run()` returns `rows.length` as `changes` in Postgres unless `returning id` is used or `result.count` is read from `postgres.js`. We should ensure Postgres `run()` checks `(rows as unknown as { count?: number }).count ?? rows.length` so `PATCH`/`DELETE` `if (!result.changes)` works accurately on Postgres too!
3. **File storage boundary**: `career.ts` writes uploaded files to local `data/uploads/`; `.env.example` also defines `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`. We should document local disk storage vs. Supabase Storage adapter boundary cleanly.
4. **CV Preview `userId` call**: In `career.ts:302` (`requireUser(c)` called twice), harmless but clean. Also `career.ts:337` has a no-op `set avatar_file_id = avatar_file_id` when saving CV fileId—we can optionally record CV attachment cleanly or leave as non-destructive.
5. **Security posture (strong baseline)**: Passwords use `scrypt` + `timingSafeEqual`; sessions use random 256-bit tokens stored as SHA-256 hashes in `HttpOnly; SameSite=Lax` cookies; state-changing requests enforce `x-opact-client: web`; BYOK keys use AES-256-GCM. Needs: CORS origin validation in `src/index.ts`, security headers, strict ownership checks on every new route, and no secret leakage.

## 4. Recommended Implementation Sequence

1. **Foundation & Memory**: Write `docs/*`, `agent-memory/*`, fix Postgres `changes` count in `db.ts`, create `supabase/migrations/0001_initial.sql` (including RLS policies), create `apps/web/package.json`, run `npm install`.
2. **Complete Backend (`apps/api`)**: Implement `src/index.ts` and route modules for Dashboard/Search, Jobs, Companies/People, Network/Relationships, Applications, AI, Inbox, Development, Interviews/Offers, Notifications, Settings/Subscriptions, plus comprehensive Vitest API integration tests.
3. **Frontend Shell & Design System (`apps/web`)**: Configure Vite, Tailwind, fonts, Warm Ivory / Deep Forest design tokens, reusable UI primitives (Button, Input, Select, Card, Badge, Tabs, Modal, Drawer, Table, Toast, CommandPalette, Charts, Empty/Loading/Error states), and responsive Sidebar + Breadcrumb shell.
4. **Frontend Modules (Phases 2–10)**: Implement dedicated screens for every workflow across all 15 modules, keeping **1 Screen = 1 Primary Purpose**.
5. **QA & Deployment Readiness**: Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, Playwright E2E suite against running dev servers, and inspect live rendered UI.
