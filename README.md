# OPACT

**One workspace for career identity, opportunity discovery, professional relationships, applications, and AI-assisted decisions.**

> OPACT combines the parts of a career toolkit that usually live in separate apps. It helps a person build a career profile, find opportunities, track applications, manage relationships, prepare for interviews, and use AI with context from their own workspace.

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Hono](https://img.shields.io/badge/Hono-E36002?logo=hono&logoColor=white)](https://hono.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=black)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![Tests](https://img.shields.io/badge/Tests-Vitest%20%7C%20Playwright-6E9F18)](#testing)

---

## Why OPACT?

### In plain English

Imagine an organized digital desk for your career.

1. **You add your experience.** Upload a CV or enter your skills, education, and work history.
2. **OPACT organizes the details.** Your profile becomes a structured career record.
3. **You discover opportunities.** Browse saved, recommended, fictional catalog, or live jobs.
4. **You manage the process.** Move applications through stages, add notes, plan follow-ups, and prepare for interviews.
5. **You stay connected.** Save contacts, view professional networks, and send peer connection requests.
6. **You ask the AI assistant for help.** The assistant can use the information you choose to share and help with CV feedback, application preparation, and career decisions.

### What makes it different

- **One connected workspace** instead of disconnected spreadsheets and tools
- **One main purpose per screen**, keeping complex workflows clear
- **Explainable job matching** across six dimensions instead of an unexplained score
- **BYOK AI**: bring your own Gemini, Groq, or OpenRouter key
- **Automatic CV extraction** with AI or a local parser
- **Real live job feeds** from public authorized sources
- **Real peer networking**, not only invented sample profiles
- **Admin controls** for users, content, integrations, and platform analytics
- **Clear source labels** for live, user-created, and fictional sample records

---

## How the System Works

```mermaid
flowchart LR
    U["👤 User"] --> W["🌐 React Web App"]
    W -->|HTTP / SSE| A["⚙️ Hono API"]
    A --> D[("🗄️ SQLite or PostgreSQL")]
    A --> S["📦 Supabase Storage"]
    A --> J["🌍 Live Job APIs"]
    A --> G["🔐 Google OAuth"]
    A --> M["✉️ Gmail API"]
    A --> AI["🤖 AI Providers"]

    J -->|"Remotive / Arbeitnow / Adzuna"| A
    G -->|"Sign-in / mailbox consent"| A
    AI -->|"Gemini / Groq / OpenRouter"| A
```

### The request flow

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant API
    participant Database
    participant ExternalService as External Service

    User->>Browser: Opens a page or submits an action
    Browser->>API: Sends an authenticated request
    API->>Database: Reads or updates the user's data
    API->>ExternalService: Uses Google, Gmail, jobs, or AI when requested
    ExternalService-->>API: Returns authorized results
    API-->>Browser: Returns JSON or a streaming response
    Browser-->>User: Updates the workspace
```

### Monorepo architecture

```mermaid
flowchart TB
    subgraph Root["OPACT Monorepo"]
        WEB["apps/web<br/>React + Vite"]
        API["apps/api<br/>Hono REST API"]
        SHARED["packages/shared<br/>Zod schemas + job scoring"]
        MIG["supabase/migrations<br/>PostgreSQL schema"]
    end

    WEB --> SHARED
    API --> SHARED
    API --> MIG
```

---

## Feature Map

| Area | What it does | Typical screen |
|---|---|---|
| **Career Profile** | Organize contact details, experience, education, skills, projects, certifications, preferences, and goals | `/app/career` |
| **CV Extraction** | Upload PDF, DOCX, TXT, or Markdown and extract profile data automatically | `/app/career/profile` |
| **Opportunities** | Discover, save, compare, prepare for, and track opportunities | `/app/opportunities` |
| **Live Job Feeds** | Sync jobs from Remotive and Arbeitnow; optionally enable Adzuna | `/app/opportunities/discover` |
| **Companies** | Explore companies, departments, people, jobs, and saved organizations | `/app/companies` |
| **Professional Network** | Discover members, send and respond to requests, and view a network graph | `/app/network` |
| **Relationships** | Maintain contacts, interaction history, follow-ups, categories, and notes | `/app/relationships` |
| **Applications** | Track applications in a list, calendar, analytics view, or Kanban board | `/app/applications` |
| **AI Assistant** | Chat across the full workspace using profile and career context | `/app/ai` |
| **Inbox** | Compose messages, manage drafts, sync Gmail, and send email | `/app/inbox` |
| **Development** | Assess gaps, build a roadmap, find resources, and track milestones | `/app/development` |
| **Interviews & Offers** | Schedule practice and interviews, prepare, compare offers, and decide | `/app/interviews` |
| **Notifications** | Review account and workspace notifications | `/app/notifications` |
| **Settings** | Manage account, privacy, connections, AI, appearance, and subscription preferences | `/app/settings` |
| **Admin Center** | Manage users, content, analytics, jobs, and integration readiness | `/app/admin` |

---

## A Typical Career Journey

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Register
    Register --> VerifyEmail
    VerifyEmail --> Onboard
    Onboard --> UploadCV
    UploadCV --> BuildProfile
    BuildProfile --> DiscoverJobs
    DiscoverJobs --> SaveOrApply
    SaveOrApply --> TrackApplication
    TrackApplication --> PrepareInterview
    PrepareInterview --> CompareOffers
    CompareOffers --> [*]
```

<details>
<summary><strong>Application stages</strong></summary>

```mermaid
flowchart LR
    I["Interested"] --> P["Preparing"]
    P --> A["Applied"]
    A --> S["Screening"]
    S --> X["Interview"]
    X --> O["Offer"]
    O --> AC["Accepted"]
    X --> R["Rejected"]
    O --> D["Declined"]
```

</details>

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 6 | Interactive interface |
| Styling | Tailwind CSS v4, custom design tokens | Responsive, accessible visual system |
| Client State | TanStack Query, Zustand | Server data and local UI state |
| Forms | React Hook Form, Zod | Validated forms and user input |
| Backend | Hono, Node.js | REST API and server-side routes |
| Validation | Zod, shared package | Consistent schemas across frontend and backend |
| Database | SQLite for local use; PostgreSQL/Supabase for production | Persistent workspace data |
| Storage | Local files or Supabase Storage | CV and uploaded document storage |
| Authentication | Scrypt passwords, HttpOnly sessions | Secure local account sessions |
| Integrations | Google OAuth, Gmail, job feeds | Sign-in, mailbox, and live job data |
| AI | Gemini, Groq, OpenRouter | Optional streaming AI assistance |
| Testing | Vitest, Testing Library, Playwright | Unit, integration, UI, and browser tests |
| Deployment | Vercel + Supabase | Serverless full-stack deployment |

---

## Project Structure

```text
opact/
├── api/
│   └── index.ts                 # Vercel serverless API entry
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── routes/          # Feature-specific API endpoints
│   │   │   ├── ai/              # AI providers and streaming
│   │   │   ├── db.ts            # SQLite/PostgreSQL driver
│   │   │   ├── app.ts           # Hono application
│   │   │   └── bootstrap.ts     # Shared server bootstrap
│   │   └── db/schema.sql        # Relational database schema
│   └── web/
│       └── src/
│           ├── components/      # Shared UI and layout
│           ├── features/        # Career, jobs, AI, network, etc.
│           └── styles/          # Design tokens and global styles
├── packages/
│   └── shared/
│       ├── schemas.ts           # Shared Zod schemas
│       └── score.ts             # Explainable job matching
├── supabase/
│   └── migrations/              # Supabase/PostgreSQL migrations
├── docs/                        # Detailed technical documentation
├── e2e/                         # Playwright browser tests
├── vercel.json                  # Vercel build and routing
└── package.json                 # npm workspace commands
```

---

## Quick Start

### Requirements

- **Node.js 20 or newer**
- **npm 10 or newer**
- A terminal

No external database is required for local development. OPACT can use local SQLite automatically.

### 1. Clone and install

```bash
git clone https://github.com/mujeebchaudhary9010/opact.git
cd opact
npm install
```

### 2. Create a local environment file

```bash
cp .env.example .env
```

For a basic local setup, leave the optional values empty. The web app and API use:

| URL | Purpose |
|---|---|
| `http://localhost:5173` | OPACT web interface |
| `http://localhost:8787` | OPACT API |

### 3. Start the application

```bash
npm run dev
```

Open **http://localhost:5173**.

The default local database is created at `data/opact.sqlite`, unless `OPACT_DB_PATH` is configured.

### 4. Create an account

You can register from the web interface. In local development, verification and password-reset links may be returned directly by the API instead of being sent by email.

---

## Environment Configuration

Copy `.env.example` to `.env` and configure only the integrations you need.

| Variable | Required | Purpose |
|---|---:|---|
| `DATABASE_DRIVER` | No | Use `local` or `postgres` |
| `DATABASE_URL` | For PostgreSQL | Supabase or PostgreSQL connection string |
| `OPACT_DB_PATH` | No | Local SQLite file location |
| `ENCRYPTION_KEY` | Production | 64 hex characters; encrypts AI keys and OAuth tokens |
| `PUBLIC_WEB_ORIGIN` | Production | Public web URL used for redirects |
| `PORT` | No | API port; defaults to `8787` |
| `NODE_ENV` | No | `development` or `production` |
| `ADMIN_EMAIL` | Production | Initial administrator email |
| `ADMIN_PASSWORD` | Production | Initial administrator password |
| `RESEND_API_KEY` | No | Sends verification and reset emails |
| `EMAIL_FROM` | With Resend | Sender identity |
| `SUPABASE_URL` | No | Supabase Storage URL |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Supabase Storage server credential |
| `SUPABASE_STORAGE_BUCKET` | No | Upload bucket name |
| `GOOGLE_CLIENT_ID` | No | Google Sign-In and Gmail OAuth |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth secret |
| `GOOGLE_REDIRECT_URI` | Optional | Gmail redirect override |
| `GOOGLE_AUTH_REDIRECT_URI` | Optional | Google Sign-In redirect override |
| `ADZUNA_APP_ID` | No | Optional Adzuna job feed |
| `ADZUNA_APP_KEY` | No | Optional Adzuna job feed |

### Local OAuth redirect values

- **Google Sign-In:** `http://localhost:8787/api/auth/google/callback`
- **Gmail mailbox access:** `http://localhost:8787/api/settings/connections/google/callback`

Add both authorized redirect URIs to the Google OAuth client in Google Cloud Console.

---

## Database Options

```mermaid
flowchart TD
    A{"Which database?"}
    A -->|No setup needed| B["SQLite"]
    A -->|Hosting or production| C["Supabase PostgreSQL"]
    B --> D["Fast local development"]
    C --> E["Run SQL migration"]
    E --> F["Set DATABASE_DRIVER=postgres"]
    F --> G["Set DATABASE_URL"]
    G --> H["Enable SSL through the Supabase pooler"]
```

For local development, SQLite is the simplest option.

For Supabase:

1. Open the Supabase SQL Editor.
2. Run `supabase/migrations/0001_initial.sql`.
3. Set `DATABASE_DRIVER=postgres`.
4. Set `DATABASE_URL` to a Supabase pooler connection:
   - Transaction pooler: port `6543`
   - Session pooler: port `5432`

> Replace the placeholder database password with a real URL-encoded password. Do not commit database credentials.

---

## AI, Privacy, and BYOK

OPACT's AI assistant is optional.

- A Gemini, Groq, or OpenRouter API key can be stored through the AI settings.
- Keys are encrypted at rest with AES-256-GCM.
- Users can control profile, CV, and application data consent.
- The assistant receives a workspace snapshot when a request needs context.
- Core features continue to work without an AI provider.
- CV extraction falls back to a local deterministic parser when no AI key is configured.

**A user should review and choose consent settings before enabling AI features.**

---

## Job and Company Data

OPACT distinguishes different kinds of records:

| Label | Meaning |
|---|---|
| `live_api` | Imported from an authorized live job source |
| `user` | Added by an OPACT user |
| `sample` | Fictional or demonstration catalog data |

Remotive and Arbeitnow can be synchronized without API keys. Adzuna can be enabled with `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`.

Live jobs provide source and application information, so users can continue to the original application destination. OPACT should not be described as the final hiring authority for those listings.

---

## Deployment

OPACT is designed for a Vercel + Supabase deployment.

```mermaid
flowchart LR
    G["GitHub Repository"] --> V["Vercel Project"]
    V --> W["Static React App"]
    V --> A["Hono API Serverless Function"]
    A --> P["Supabase PostgreSQL"]
    A --> O["Object Storage"]
```

### Vercel setup

1. Import the repository into Vercel.
2. Set `DATABASE_DRIVER=postgres`.
3. Set `DATABASE_URL` to the Supabase pooler connection.
4. Set `NODE_ENV=production`.
5. Generate an encryption key:

   ```bash
   openssl rand -hex 32
   ```

6. Set `ENCRYPTION_KEY` to the generated 64-character value.
7. Set `PUBLIC_WEB_ORIGIN` to the deployed HTTPS URL.
8. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
9. Optionally configure email, Google, Gmail, Supabase Storage, or Adzuna.
10. Deploy.

The API health endpoint is:

```text
GET /api/health
```

Before the first Supabase deployment, execute `supabase/migrations/0001_initial.sql` in the Supabase SQL Editor. The application also runs safe schema migrations and core seeding during startup.

See [Deployment documentation](docs/DEPLOYMENT.md) for the complete operational guide.

---

## Development Commands

| Command | Description |
|---|---|
| `npm run dev` | Start API and web development servers |
| `npm run build` | Build the web app and API |
| `npm run typecheck` | Check all TypeScript workspaces |
| `npm run lint` | Run Biome checks |
| `npm test` | Run shared, API, and web unit/integration tests |
| `npm run test:e2e` | Run Playwright browser tests |

Useful workspace-specific commands:

```bash
npm run dev -w @opact/web
npm run dev -w @opact/api
npm run test -w @opact/api
npm run test -w @opact/web
```

---

## Testing

The repository includes:

- **Vitest** tests for shared logic
- **Vitest** integration tests for the API
- **Vitest + Testing Library** tests for the web application
- **Playwright** end-to-end browser tests

Run the complete suite:

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

Playwright expects the web and API development servers to be available, as configured in `playwright.config.ts`.

---

## API Overview

The API uses modular Hono routers. Major route groups include:

| Route group | Responsibility |
|---|---|
| `/api/auth/*` | Registration, login, email verification, password recovery, Google Sign-In |
| `/api/career/*` | Career profile, CV upload, extraction, experience, skills, education |
| `/api/dashboard/*` | Overview dashboard and priority information |
| `/api/jobs/*` | Job discovery, saved jobs, and live synchronization |
| `/api/companies/*` | Company and organization data |
| `/api/network/*` | People discovery, connection requests, graph |
| `/api/applications/*` | Application lifecycle and calendar |
| `/api/ai/*` | Conversation, streaming AI, preferences, usage |
| `/api/inbox/*` | Inbox, drafts, Gmail synchronization, sending |
| `/api/development/*` | Assessments and career-development planning |
| `/api/interviews/*` | Interviews and practice |
| `/api/notifications/*` | In-app notifications |
| `/api/settings/*` | Account settings and connected integrations |
| `/api/admin/*` | Admin analytics, user management, content, and health |
| `/api/public/*` | Public content such Terms and Privacy information |

Mutating web requests use the `x-opact-client: web` header as CSRF defense. Private resources are scoped to the authenticated user unless an administrator is explicitly performing an authorized operation.

See [API Reference](docs/API_REFERENCE.md) for route details.

---

## Security Summary

- Private records are scoped to authenticated users.
- Passwords use Scrypt hashing.
- Sessions use HttpOnly cookies.
- Mutating API requests require the web client header.
- BYOK AI keys and OAuth tokens are encrypted at rest.
- OAuth and AI secrets are never intended to be returned to the browser.
- Administrator access is separate from normal user access.
- Production should use HTTPS and unique credentials.

Read [Security documentation](docs/SECURITY.md) before production deployment.

---

## Documentation

| Document | Audience | Purpose |
|---|---|---|
| [Project Master](docs/PROJECT_MASTER.md) | Everyone | Product vision and source-of-truth summary |
| [Architecture](docs/ARCHITECTURE.md) | Developers | System and request architecture |
| [Feature Matrix](docs/FEATURE_MATRIX.md) | Product and QA | Screens and routes |
| [Database Schema](docs/DATABASE_SCHEMA.md) | Developers | Tables and relationships |
| [API Reference](docs/API_REFERENCE.md) | Developers and integrators | API route overview |
| [Design System](docs/DESIGN_SYSTEM.md) | Designers and developers | Visual language and components |
| [Deployment](docs/DEPLOYMENT.md) | Operators | Vercel and Supabase deployment |
| [Security](docs/SECURITY.md) | Operators and developers | Security model |
| [Testing Status](docs/TESTING_STATUS.md) | QA and developers | Test coverage and verification |
| [Changelog](docs/CHANGELOG.md) | Everyone | Recent project changes |
| [Project Progress](OPACT_PROGRESS.md) | Project team | Current implementation progress |
| [Master Plan](OPACT_V2_MASTER_PLAN.md) | Project team | V2 specification and continuation checklist |

---

## Contributing

1. Create a focused branch from `main`.
2. Keep changes consistent with the existing monorepo structure.
3. Follow the existing TypeScript, React, Hono, and Zod patterns.
4. Add or update focused tests for changed behavior.
5. Run lint, typecheck, tests, and build before opening a pull request.

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

---

## Repository

- **GitHub:** https://github.com/mujeebchaudhary9010/opact
- **Primary branch:** `main`
- **License:** No license file is currently included in this repository.
