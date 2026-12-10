# Queinb

**Queinb** is a collaborative, goal-oriented browsing Chrome extension paired with a full-tab Project & Card Workspace. It continuously captures partitioned browsing activity, preserves the surrounding `±5` browsing trail and your written `User Insight` around every bookmark, and organizes research under **Themes**, **Projects**, and optional **Tasks** with granular two-tier access control.

---

## V1 Capabilities

- **Continuous Partitioned Browsing Capture & Privacy Controls:** Records browsing events partitioned by website and continuous active time interval (dwell/focus, highlights, sanitized excerpt). Automatically skips **Incognito**, **Banking**, and **Personal Email** domains, supports custom excluded domains, and provides an instant Capture On/Off toggle.
- **Context-Preserved In-Flow Bookmarking (`S1`):** Save any page or highlighted quote in seconds from the Chrome extension popover (`Alt+Shift+Q` or right-click menu), attaching your `User Insight`, `Theme` / `Project` / optional `Task` tags, and the `±5` surrounding browsing events.
- **Two-Tier Access Control & Roles:**
  - **Bookmark Entry Level:** `Private` (creator-only) or `Project-level` (visible to the Project audience; default on shared Projects).
  - **Project Level:** `Personal` (default), `Private (Email Groups)`, or `Public` (read-only after sign-in; only explicitly added members can contribute).
  - **Roles:** Project creators are default **Admins** and can promote other members to Admin. Added members can add, edit, and delete their own bookmarks without modifying others'.
- **Full-Tab Material Design 3 Dashboard (`S2`–`S5`):** Pure-white (`#FFFFFF`) workspace with Airtable-style cards displaying each bookmark's link, `User Insight`, and an expandable `±5` context trail (with **"Browse earlier / later"** pagination), Share & Members modal (`S4`), and Capture & Privacy Settings (`S5`).

> **Scope Note:** AI-drafted card summaries and Notion exports are intentionally deferred to **V2+** (see [PDP.md](./PDP.md)).

---

## Documentation

- [PDP.md](./PDP.md) — Product Description Page (V1 scope, glossary, constraints)
- [UEP.md](./UEP.md) — User Experience Plan (surfaces `S1`–`S5`, journeys 1–5, state matrix)
- [UI_GUIDELINES.md](./UI_GUIDELINES.md) — Material Design 3 system & color tokens
- [PROJECT_PLAN.md](./PROJECT_PLAN.md) — Tech stack, inter-module contracts (`C1`–`C3`), and execution waves

---

## Repository Structure

```text
queinb/
├── packages/
│   └── contracts/          # @queinb/contracts — Shared Zod schemas, TS types, API client, mock adapter, privacy rules
├── apps/
│   ├── web/                # @queinb/web — Next.js 15 App Router dashboard (S2–S5) + /api/v1/* Route Handlers
│   └── extension/          # @queinb/extension — Chrome MV3 extension (partitioned capture engine + S1 popover)
├── supabase/
│   └── migrations/         # PostgreSQL schema, indexes, and Row-Level Security (RLS) policies
└── tests/
    └── e2e/                # Cross-module live HTTP end-to-end journey suite (Journeys 1–5)
```

---

## Prerequisites

- **Node.js 22 LTS** (e.g. `nvm use 22`) and **npm 10+**
- **Google Chrome** (for loading the MV3 extension)
- *(Optional)* A **Supabase** project if running with persistent PostgreSQL & Supabase Auth instead of the built-in local memory mode

---

## Quick Start (Local Development)

### 1. Install Dependencies

```bash
npm install --legacy-peer-deps
```

### 2. Build All Packages (Contracts, Web App & Chrome Extension)

```bash
npm run build
```

This compiles `@queinb/contracts`, builds the Next.js 15 production app, and outputs the Chrome MV3 extension bundle to `apps/extension/dist/`.

### 3. Run the Full-Tab Web Dashboard (`S2`–`S5`)

```bash
npm run dev:web
```

Open **`http://localhost:3000/login`**.

By default (`QUEINB_DATA_MODE=memory`), Queinb runs with zero external setup and seeded demo data (`Personal`, `Private (Email Groups)`, and `Public` projects with `±5` browsing events). On `/login`, you can sign in with any email or use the one-click demo accounts:
- **Divyam (`divyam@queinb.app`)** — Project Admin
- **Alice Chen (`alice@queinb.app`)** — Collaborator on shared project
- **Guest Viewer (`guest@example.com`)** — Non-member signed-in viewer for testing read-only `Public` links (`/p/browser-extension-patterns`)

### 4. Load the Chrome Extension (`S1` + Continuous Capture)

1. Ensure the extension is built (`npm run build:ext` or `npm run dev:ext`).
2. Open **`chrome://extensions`** in Google Chrome.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select **`apps/extension/dist`**.
5. Pin **Queinb** to your toolbar and click its icon (or press **`Alt+Shift+Q`**) on any webpage.

---

## Running with Supabase (Production Persistence & Auth)

1. Copy [.env.example](./.env.example) to `apps/web/.env.local`:
   ```bash
   cp .env.example apps/web/.env.local
   ```
2. Update `apps/web/.env.local`:
   ```env
   QUEINB_DATA_MODE=supabase
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-publishable-key
   SUPABASE_SECRET_KEY=sb_secret_your-secret-key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
3. Apply the SQL schema and RLS policies in **`supabase/migrations/0001_initial_queinb_v1.sql`** via the Supabase SQL Editor or Supabase CLI (`supabase db push`).
4. Rebuild and start the web app (`npm run build:web && npm --workspace @queinb/web run start`).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev:web` | Start Next.js web dashboard & `/api/v1/*` API on `http://localhost:3000` |
| `npm run dev:ext` | Start Vite + CRXJS dev server for the Chrome extension |
| `npm run build` | Build `@queinb/contracts`, `@queinb/web`, and `@queinb/extension` |
| `npm run build:web` | Build only the Next.js web app |
| `npm run build:ext` | Build only the Chrome MV3 extension bundle (`apps/extension/dist/`) |
| `npm run typecheck` | Run TypeScript (`tsc --noEmit`) across all workspaces |
| `npm run test` | Run Vitest unit, RBAC, component, and extension tests across all workspaces |
| `npm run test:e2e` | Boot the compiled Next.js server and run live HTTP E2E tests for UEP Journeys 1–5 |

---

## Key Web Routes

| Route | Surface | Description |
| --- | --- | --- |
| `/login` | Auth | Sign-in screen (and demo account switcher in `memory` mode) |
| `/` | `S2` | Full-tab Project & Card Dashboard (all bookmarks & personal/shared projects) |
| `/projects/[id]` | `S2` / `S3` / `S4` | Project card grid, `±5` context detail drawer, and Admin Share & Members modal |
| `/p/[slug]` | `S2` (Public) | Signed-in read-only view of a `Public` Project with extension install prompt |
| `/settings` | `S5` | Capture On/Off toggle, built-in privacy protections, custom excluded domains, Light/Dark theme |
