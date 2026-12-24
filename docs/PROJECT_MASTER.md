# OPACT — Project Master (Source of Truth)

## 1. Product Vision
OPACT is an AI-powered Career and Professional Network Operating System. It unifies career identity management, explainable opportunity prioritization, company & workforce intelligence, relationship management, application lifecycle tracking, interview/offer decisioning, and BYOK AI guidance into one independent, editorial workspace.

## 2. Technical Stack (Preserved & Extended)
- **Monorepo**: npm workspaces (`packages/shared`, `apps/api`, `apps/web`).
- **Shared (`@opact/shared`)**: TypeScript, Zod request/domain schemas, explainable 6-dimension `scoreJob` engine.
- **Backend (`@opact/api`)**: Hono HTTP server (Node adapter locally, Cloudflare Workers compatible), dual SQL driver (`better-sqlite3` local / `postgres` Supabase Postgres), AES-256-GCM encryption for BYOK/OAuth secrets, `scrypt` passwords, `HttpOnly` cookie sessions (`opact_session`), CSRF header (`x-opact-client: web`), token-bucket rate limiting.
- **Frontend (`@opact/web`)**: React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, TanStack Query v5, Zustand, React Hook Form + Zod, Lucide icons.
- **Quality & Testing**: Biome (lint/format), TypeScript strict mode, Vitest (unit + API integration + UI), Playwright (E2E).

## 3. Core Architecture & Constraints
- **1 Screen = 1 Primary Purpose**: Independent workflows live on dedicated routes with contextual tabs and breadcrumbs; modals are only for focused quick actions.
- **Data Integrity & Honesty**: Sample catalog entries are marked `origin = 'sample'` (fictional companies/people/jobs); user-entered items are `origin = 'user'`; organizational reporting lines explicitly distinguish `verified` vs `illustrated` vs `inferred`. No fake live jobs, no fake sent emails, no arbitrary ungrounded percentages.
- **BYOK AI**: Modular `AIProvider` abstraction (`gemini`, `groq`, `openrouter`), AES-256-GCM encrypted key storage at rest, backend-proxied SSE streaming, per-user consent controls (`ai_profile`, `ai_cv`, `ai_applications`), minimal relevant context injection. Non-AI features work fully without any API key.
- **Security**: Every private resource query scopes by authenticated `user_id`; secrets never returned to frontend; `.env.example` holds variable names only.

## 4. Reference Docs
- [PROJECT_AUDIT.md](./PROJECT_AUDIT.md) | [ARCHITECTURE.md](./ARCHITECTURE.md) | [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | [API_REFERENCE.md](./API_REFERENCE.md) | [FEATURE_MATRIX.md](./FEATURE_MATRIX.md)
- [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) | [SECURITY.md](./SECURITY.md) | [TESTING_STATUS.md](./TESTING_STATUS.md) | [DEPLOYMENT.md](./DEPLOYMENT.md)
