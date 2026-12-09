# Queinb — Project Plan & Parallel Execution Blueprint

> **Purpose:** Lock technology/framework choices, define inter-module specifications (contracts), and organize Queinb into modular components that parallel coding agents can build and integrate cleanly.

- **Upstream Sources:** `PDP.md` (`APPROVED`) + `UEP.md` (`APPROVED`) + `UI_GUIDELINES.md` (Material Design 3 · Laotech-inspired palette on `#FFFFFF`)
- **Status:** `DRAFT` *(Pending Phase A framework confirmation and Launch Gate approval)*

---

## 1. Confirmed Tech Stack & Frameworks (Phase A — Proposed)

*Please confirm or override any layer below before we lock contracts or begin Wave 0.*

| Layer | Choice | Rationale / Fit for PDP & UEP | Status |
| --- | --- | --- | --- |
| **Language / Runtime** | TypeScript 5.x (Node 22 LTS + Browser/MV3) | Single type-safe contract layer (`C1`/`C2`) shared across Chrome extension, web dashboard, and backend API | `PROPOSED` |
| **Monorepo / Tooling** | `pnpm` workspaces | Lightweight multi-package workspace (`apps/extension`, `apps/web`, `packages/contracts`, `packages/integrations`) with minimal config | `PROPOSED` |
| **Chrome Extension (`S1`, Capture)** | Vite + `@crxjs/vite-plugin` + React 19 + Tailwind CSS (Manifest V3) | Fast HMR for `S1` popover UI and clean MV3 service worker + content script bundling for partitioned `Browsing Event` capture | `PROPOSED` |
| **Web Dashboard (`S2`–`S6`)** | Next.js 15 (App Router) + React 19 + Tailwind CSS | Full-tab Airtable-Card grid (`S2`), shareable `Private (Email Groups)` & `Public` URLs, SSR auth gates, and API Route Handlers in one deployable app | `PROPOSED` |
| **Backend / API** | Next.js Route Handlers + Zod validation | Zero extra service hop for `S2`–`S5` and clean REST endpoints (`C2`) for the Chrome extension (`M2`) | `PROPOSED` |
| **Database & Auth** | Supabase (PostgreSQL + Row-Level Security + Supabase Auth) | Free tier, relational schema for `Theme → Project → Task → Bookmark → BrowsingEvent`, email-group/Admin/Public access rules, and unified Auth across Web & Extension | `PROPOSED` |
| **AI Summary Drafting (Free)** | Google Gemini API Free Tier (`gemini-2.5-flash`) via adapter | Satisfies free-AI preference for auto-drafting 3–5 line summaries (`PDP`/`UEP`), isolated behind `AiSummarizer` interface with manual fallback | `PROPOSED` |
| **Notion Export (`S5`)** | Notion OAuth 2.0 + `@notionhq/client` | Official SDK for creating Notion Cards inside user-selected workspaces/databases with per-card status tracking | `PROPOSED` |
| **Testing & QA** | Vitest + Playwright | Vitest for unit/contract conformance and mock-adapter UI tests; Playwright for E2E web journeys and extension smoke checks | `PROPOSED` |

---

## 2. Repository & Architecture Overview

```text
queinb/
├── PDP.md
├── UEP.md
├── UI_GUIDELINES.md
├── PROJECT_PLAN.md
├── PROMPTS.md
├── package.json
├── pnpm-workspace.yaml
├── packages/
│   ├── contracts/              # Wave 0: Shared Zod schemas, TS types, API contracts (C1, C2, C3)
│   └── integrations/           # Module M4: Free AI summary adapter + Notion OAuth/Card exporter
├── apps/
│   ├── extension/              # Module M2: Chrome MV3 capture engine, exclusions, S1 popover
│   └── web/
│       ├── src/server/         # Module M1: API route handlers, DB/RLS queries, RBAC, context window
│       ├── src/app/            # Module M3: Full-tab dashboard S2, Public sign-in gate, S6 settings
│       └── src/components/     # Module M3: Card grid, S3 drawer, S4 share modal, S5 export modal
├── supabase/
│   └── migrations/             # Module M1: Postgres tables, indexes, RLS policies
└── tests/
    └── e2e/                    # Wave 2/3: Cross-module UEP journey tests
```

### Cross-Cutting Conventions

- **Error Format:** `{ code: string, message: string, details?: Record<string, unknown>, retryable: boolean }`
- **Validation:** Runtime Zod schemas defined in `packages/contracts` validated at every API route and extension-to-backend boundary.
- **Config / Secrets:** `.env.example` at repo/app roots + typed env loader (`GEMINI_API_KEY`, `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET`, `SUPABASE_*`); zero hardcoded secrets.
- **Auth & Privacy Boundary:** Incognito tabs, built-in sensitive domains (banking, personal email), and custom excluded domains are filtered inside `M2` *before* any `BrowsingEvent` is persisted or transmitted.
- **Visual System (Material Design 3):** All UI surfaces in `M2` (`S1`, `S6`) and `M3` (`S2`–`S6`) must use the pure-white (`#FFFFFF`) Notion/Google-style canvas, Laotech Labs-inspired tonal CSS variables, typography scale, and accessible icon+text badges defined in `UI_GUIDELINES.md`.

---

## 3. Inter-Module Contracts & Specifications (Contract-First)

*Parallel agents build against these exact interfaces. Changes require coordinator approval and synced updates across producer/consumer modules.*

### Contract C1: Shared Domain Models & Validation Schemas

- **Location:** `packages/contracts/src/domain.ts`
- **Producer / Owner:** `Wave 0 (Foundation)`
- **Consumers:** `M1 (Backend)`, `M2 (Extension)`, `M3 (Web Dashboard)`, `M4 (Integrations)`
- **Schema / Interface Summary:**

```typescript
export type ProjectVisibility = 'personal' | 'private_group' | 'public';
export type BookmarkVisibility = 'private' | 'project_level';
export type ProjectRole = 'admin' | 'member';

export interface BrowsingEvent {
  id: string;
  userId: string;
  domain: string;
  url: string;
  title: string;
  startedAt: string; // ISO 8601 partition start
  endedAt: string;   // ISO 8601 partition end (continuous time interval)
  dwellMs: number;
  highlights: string[];
  pageExcerpt?: string; // Sanitized text snippet for attention/summary drafting
}

export interface BookmarkEntry {
  id: string;
  creatorId: string;
  url: string;
  title: string;
  userInsight: string;
  summaryText: string; // 3–5 line context summary
  summaryStatus: 'drafting' | 'drafted' | 'edited' | 'failed';
  visibility: BookmarkVisibility;
  themeId: string;
  projectId: string;
  taskId?: string | null;
  anchorEventId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContextWindow {
  bookmarkId: string;
  shortTrailSummary: string; // 1-line summary shown on collapsed card
  beforeEvents: BrowsingEvent[]; // Default up to 5
  afterEvents: BrowsingEvent[];  // Default up to 5
  hasMoreBefore: boolean;
  hasMoreAfter: boolean;
}

export interface Theme { id: string; ownerId: string; name: string; }
export interface Project {
  id: string;
  themeId: string;
  name: string;
  visibility: ProjectVisibility;
  createdBy: string;
}
export interface ProjectMember {
  projectId: string;
  userId?: string | null;
  email: string;
  role: ProjectRole;
}
export interface Task { id: string; projectId: string; name: string; }
```

### Contract C2: Core HTTP JSON API & Typed Mock Adapter

- **Location:** `packages/contracts/src/api.ts` (+ `packages/contracts/src/mock-client.ts`)
- **Boundary:** `M1 (Server)` ⇄ `M2 (Extension)` & `M3 (Web Dashboard)`
- **Transport:** HTTPS JSON (`/api/v1/*`) authenticated via Bearer session token (Extension) or session cookie (Web)
- **Endpoints / Methods:**
  - `POST /api/v1/events/batch` — Persist partitioned `BrowsingEvent[]` (from `M2`) → `{ acceptedIds: string[] }`
  - `GET /api/v1/workspaces` — Fetch user's `Themes`, owned/invited `Projects`, and `Tasks` (used by `S1` selector & `S2` rail)
  - `POST /api/v1/themes` / `POST /api/v1/projects` / `POST /api/v1/tasks` — Inline tag creation from `S1` or `S2`
  - `POST /api/v1/bookmarks` — Create `BookmarkEntry` (`S1`/`S2`), link `-5` events, trigger `M4` immediate background summary draft → `201 { bookmark, contextWindow }`
  - `PATCH /api/v1/bookmarks/:id` — Edit `userInsight`, `summaryText`, `visibility`, or tags (creator-only; optional `redraftSummary: boolean`)
  - `DELETE /api/v1/bookmarks/:id` — Delete bookmark (creator-only; supports client 8s undo window before commit or soft-delete restore)
  - `GET /api/v1/projects/:id/cards` — Fetch visible `BookmarkEntry[]` + `shortTrailSummary` (`Project-level` + requester's `Private`; enforces `Personal`/`Email Group`/`Public` sign-in rules)
  - `GET /api/v1/bookmarks/:id/context?beforeCursor=&afterCursor=&limit=5` — Fetch `±5` `ContextWindow` and paginate earlier/later events
  - `PATCH /api/v1/projects/:id/sharing` & `POST /api/v1/projects/:id/members` & `PATCH /api/v1/projects/:id/members/:memberId` — Admin-only visibility switch, email invites, and Admin promotion/demotion (`S4`)
  - `POST /api/v1/projects/:id/export/notion` & `GET /api/v1/integrations/notion/status` — Trigger Notion export (`S5`; defaults to `Project-level` on shared projects, `includePrivate` boolean opt-in)
  - `GET / PUT /api/v1/settings/exclusions` — Sync user's custom excluded domains (`S6`)
- **Mockability:** `packages/contracts/src/mock-client.ts` exports a stateful in-memory `QueinbApiClient` implementing every endpoint above so `M3` (and `M2` UI) can run and test all Empty/Loading/Error/Success states before `M1` finishes.

### Contract C3: Integration & Extension Bridge Interfaces

- **Location:** `packages/contracts/src/integrations.ts`
- **Interfaces:**
  - `AiSummarizer.draftBookmarkSummary({ url, title, pageExcerpt, highlights, userInsight, beforeEvents }) => Promise<{ summaryText: string }>` (enforces 3–5 line formatting; never throws uncaught errors—returns typed fallback signal so `M1` marks `summaryStatus: 'failed'` and keeps manual editing open).
  - `NotionExporter.exportProjectCards({ accessToken, destinationId, project, cards }) => Promise<{ exportedCount, failedCards, notionUrl }>`.
  - **Extension Detection Ping (`S2`):** `M2` exposes a lightweight `window.postMessage` / externally-connectable check so `S2` knows whether the Chrome extension is active when deciding how prominently to show the post-sign-in install prompt.

---

## 4. Parallelizable Module Specifications

### Module M1: Core Backend, Persistence, Auth & Access Control

- **Agent Role:** Backend & Database Engineer
- **PDP & UEP Coverage:** Pillars 1–5 backend persistence, two-tier access control, Admin/Member RBAC, `±5` context window queries, Journey 1–6 APIs
- **Owned Paths (Write Scope):** `apps/web/src/server/**`, `apps/web/src/app/api/**`, `supabase/**`
- **Exposes Contracts:** `C2` HTTP endpoints
- **Consumes Contracts:** `C1`, `C3` (`AiSummarizer`, `NotionExporter`)
- **Standalone Verification (DoD):**
  - Unit & integration tests verifying RBAC boundaries (creator-only card edit/delete, Admin-only sharing/promotion, `Public` read-only sign-in enforcement, `Private` isolation on shared projects and Notion exports).
  - Contract conformance tests validating all `C2` request/response Zod schemas and `{ code, message, retryable }` error payloads.

### Module M2: Chrome Extension MV3 (Capture Engine & `S1` Quick-Bookmark Popover)

- **Agent Role:** Browser Extension Engineer
- **PDP & UEP Coverage:** `S1` Popover, `S6` capture toggle & domain exclusion shortcuts; Journeys 1 & 2; FTUE welcome card; Material Design 3 tokens per `UI_GUIDELINES.md`
- **Owned Paths (Write Scope):** `apps/extension/**`
- **Exposes Contracts:** Extension detection ping (`C3`)
- **Consumes Contracts:** `C1`, `C2` (`QueinbApiClient`)
- **Mock / Isolation Strategy:** Uses `C2` mock client for standalone `S1` tests and simulated Chrome tab/storage mocks for capture partitioning tests.
- **Standalone Verification (DoD):**
  - Unit tests verifying continuous website + time-interval partitioning, incognito skip, built-in banking/email exclusion, custom exclusion matching, and capture On/Off halt.
  - Component tests for `S1` (default `Project-level` on shared projects vs `Private` on `Personal`, inline `Theme`/`Project`/`Task` creation, non-blocking save).

### Module M3: Full-Tab Web Dashboard & User Journeys (`S2`–`S6`)

- **Agent Role:** Frontend Experience Engineer
- **PDP & UEP Coverage:** `S2` Card Grid, `S3` Detail & `±5` Context Drawer, `S4` Share & Members Modal, `S5` Export UI, `S6` Privacy Settings, `Public` Sign-In + Extension Install Prompt; Journeys 3–6; Full State Matrix; Material Design 3 tokens per `UI_GUIDELINES.md`
- **Owned Paths (Write Scope):** `apps/web/src/app/(dashboard)/**`, `apps/web/src/app/p/**`, `apps/web/src/app/login/**`, `apps/web/src/components/**`, `apps/web/src/lib/client/**`
- **Exposes Contracts:** Web routes (`/`, `/projects/[id]`, `/p/[slug]`, `/settings`)
- **Consumes Contracts:** `C1`, `C2`, `C3` (Extension detection ping)
- **Mock / Isolation Strategy:** Runs against `packages/contracts/src/mock-client.ts` implementing `C2` until `M1` is wired in Wave 2.
- **Standalone Verification (DoD):**
  - Component/UI tests covering every State Matrix cell (Empty, Loading skeletons, AI summary fallback/manual edit, Error retry, 8s Delete Undo toast, Read-only `Public` & non-Admin views).
  - Production Next.js build + `tsc --noEmit` passes cleanly.

### Module M4: Free AI Summarizer & Notion Exporter

- **Agent Role:** Integrations Engineer
- **PDP & UEP Coverage:** Pillar 4 auto-drafted 3–5 line context summaries (free AI); Pillar 5 Export into Notion as Notion Cards
- **Owned Paths (Write Scope):** `packages/integrations/**`
- **Exposes Contracts:** `C3` (`AiSummarizer`, `NotionExporter`)
- **Consumes Contracts:** `C1`
- **Mock / Isolation Strategy:** Tests run against mocked Gemini HTTP responses and mocked `@notionhq/client` APIs (plus optional live smoke check with env keys).
- **Standalone Verification (DoD):**
  - Unit tests guaranteeing 3–5 line formatting, deterministic fallback on rate-limit/timeout/missing API key, and partial-failure reporting on Notion batch exports.

---

## 5. Editable Execution Sequence (Waves & Dependencies)

```text
Wave 0 (Sequential Foundation)
  └─ Monorepo scaffold (pnpm, TS), packages/contracts (C1, C2, C3 + Mock Adapter), test setup
       │
       ├──► Wave 1A (Parallel): M1 (Backend / Supabase / RLS / API)
       ├──► Wave 1B (Parallel): M2 (Chrome Extension MV3 + S1 + Capture)
       ├──► Wave 1C (Parallel): M3 (Next.js Dashboard S2–S6 via C2 Mock)
       └──► Wave 1D (Parallel): M4 (Free AI Summarizer + Notion Exporter)
                │
                ▼
Wave 2 (Integration & Wiring)
  └─ Wire M3 to live M1+M4; wire M2 extension auth & event/bookmark sync to M1; E2E Journeys 1–6
       │
       ▼
Wave 3 (UEP Polish & Release Gate)
  └─ Full State Matrix audit, accessibility/keyboard pass, privacy/exclusion verification, regression
```

| Wave | Work Items | Depends On | Parallelizable? | Exit Gate |
| --- | --- | --- | --- | --- |
| **Wave 0** | Scaffold + `packages/contracts` (`C1`, `C2`, `C3`, Mock Client) | `None` | No (Foundation) | `pnpm typecheck` & contract schema tests pass |
| **Wave 1** | `M1`, `M2`, `M3`, `M4` | `Wave 0` | **Yes (4 agents)** | Each module passes standalone unit/contract/UI tests |
| **Wave 2** | Live integration + Cross-module E2E (Journeys 1–6) | `Wave 1` | Partial | All UEP happy paths, permissions & Notion export pass E2E |
| **Wave 3** | State Matrix audit, a11y, rate-limit/offline hardening | `Wave 2` | Partial | `PDP.md` + `UEP.md` Sign-Offs & full test suite green |

---

## 6. Agent Execution & Merge Rules

1. **Strict Ownership:** Agents only edit files inside their assigned `Owned Paths` plus their own unit tests.
2. **Contract Freeze During Waves:** If a module needs a change to `C1`/`C2`/`C3`, it flags the coordinator rather than editing `packages/contracts` silently.
3. **Definition of Done per Module:** Code compiles, lints, passes standalone tests, and reports an integration note.

---

## Launch Gate

- [ ] Frameworks in Section 1 confirmed?
- [ ] Module boundaries & file ownership non-overlapping?
- [ ] Contracts in Section 3 concrete enough for independent builds?
- [ ] Execution sequence in Section 5 ordered the way I want?
