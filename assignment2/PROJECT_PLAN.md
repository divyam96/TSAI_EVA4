# QueinB — Project Plan & Parallel Execution Blueprint

> **Purpose:** Lock technology/framework choices, define strict inter-module contracts (`C1`–`C5`), and partition QueinB into fine-grained, non-overlapping modules for parallel agentic and team software development.

- **Upstream Sources:** [`PDP.md`](./PDP.md) (`APPROVED`) + [`UEP.md`](./UEP.md) (`APPROVED`) + [`UI_GUIDELINES.md`](./UI_GUIDELINES.md) (M3 *"Saffron Hive & Mandala Editorial"*)
- **Status:** `APPROVED` *(Executing Wave 0 → Wave 3)*

---

## 1. Confirmed Tech Stack & Prototype Modes

| Layer | Choice | Fit for PDP, UEP & Parallel Development |
| :--- | :--- | :--- |
| **Monorepo & Contracts** | TypeScript 5.7 + `npm` Workspaces + Zod | Shared strict runtime/compile-time contracts (`@queinb/contracts`, `@queinb/ui-tokens`) across Extension, Web, and Backend |
| **Design Tokens (`C5`)** | `@queinb/ui-tokens` (CSS Variables + Tailwind Preset) | Single source of truth for *Saffron Hive & Mandala Editorial* Light (`#FFFFFF` + Lokta-Beeswax) and Dark (*Butter-Lamp Obsidian*) tokens |
| **Python AI Engine (`M1`)** | Python 3.15 + `google-genai` + Pydantic v2 | Direct Gemini API functions (Gemini Flash for cards/trails/refresh, Gemini 4 Hydrogen with Flash fallback for Understanding Tab & Catch-Up Brief, `gemini-embedding-001` 768-dim), streaming JSON validation, self-correction, and 503 backoff — **no OpenRouter** |
| **Backend & Streaming API (`M2`)** | Next.js 15 Route Handlers + NDJSON Streaming + Pluggable Store | Defaults to rich seeded in-memory mock data (`QUEINB_DATA_MODE=mock`) and simulated progressive JSON streaming (`QUEINB_AI_MODE=mock`); switches cleanly to `QUEINB_AI_MODE=python` invoking `services/ai-engine` |
| **Chrome Extension (`M3`)** | Manifest V3 + Vite 6 + React 19 + Tailwind CSS | Isolated `capture/` engine (partitioned events, section attention, click-links, on-device pruning via Chrome Built-in AI / local fallback, guard-bee exclusions) + `S1` Quick-Bookmark Popover |
| **Web Dashboard (`M4A`–`M4D`)** | Next.js 15 (App Router) + React 19 + Tailwind CSS + Lucide | Partitioned into four independent feature modules (`shell`, `cards`, `intelligence`, `governance`) covering `S2`–`S7` |
| **Testing & QA** | Vitest + Testing Library + Pytest | Contract conformance, RBAC/privacy isolation, Python JSON validation/repair, extension capture/pruning, and UI component tests |

---

## 2. Modular Repository Layout (Strict Disjoint Ownership)

```text
assignment2/
├── PDP.md
├── UEP.md
├── UI_GUIDELINES.md
├── PROJECT_PLAN.md
├── README.md
├── gemini_json_stream.py         # Standalone Gemini 4 Hydrogen streaming JSON prototype
├── requirements.txt
├── package.json                  # npm workspaces root
├── tsconfig.base.json
├── packages/
│   ├── contracts/                # [Wave 0] C1 Domain, C2 API, C3 Bridge, C4 AI Stream, Seed Data & Mock Client
│   └── ui-tokens/                # [Wave 0] C5 M3 Saffron Hive CSS Variables & Tailwind Preset
├── services/
│   └── ai-engine/                # [Module M1] Python Gemini streaming, Pydantic validation & self-correction
├── apps/
│   ├── extension/                # [Module M3] Chrome MV3 capture, attention pruner, guard bees & S1 popover
│   └── web/
│       └── src/
│           ├── server/           # [Module M2] Store, RBAC, pinned-field merge, NDJSON AI stream runner
│           ├── app/api/v1/       # [Module M2] REST & streaming Route Handlers
│           ├── lib/              # [Wave 0/M4] Client state & typed API client adapter
│           ├── features/
│           │   ├── shell/        # [Module M4A] Left Rail, Project Header (Catch Up btn + Catch-Up Brief | Cards | Understanding tabs), Auth/Persona bar
│           │   ├── cards/        # [Module M4B] S2 Bookmark Card Grid, Streaming Tile, S3 Detail & Extended Trail Drawer, 8s Undo Delete
│           │   ├── intelligence/ # [Module M4C] S6 Private Understanding Tab (Pecha Folio + Corrections) & S7 Project Catch-Up Brief (Mandala Waggle Dance)
│           │   └── governance/   # [Module M4D] S4 Share & Roles Modal + S5 Capture, AI & Privacy Settings
│           └── app/              # Thin route composition (/login, /, /projects/[id], /p/[slug], /settings)
└── tests/
```

---

## 3. Inter-Module Contracts (`C1`–`C5`)

### `C1` — Domain Models & Zod Schemas (`packages/contracts/src/domain.ts`)
- **Privacy & Roles:** `ProjectVisibility` (`personal` | `private_group` | `public`), `BookmarkVisibility` (`private` | `project_level`), `ProjectRole` (`admin` | `member`), `SectionEngagement` (`deep_read` | `skimmed` | `skipped`), `ReadingDepth` (`skimmed` | `moderate` | `deep`).
- **Capture & Attention:**
  - `SectionAttentionSummary`: aggregated counts/excerpts after on-device **Attention-Weighted Context Pruning** (raw cursor/scroll coordinates never enter `C1`).
  - `BrowsingEvent`: `id`, `userId`, `domain`, `url`, `title`, `startedAt`, `endedAt`, `dwellMs`, `highlights`, `prunedExcerpt`, `readingDepth`, `clickSourceEventId`, `aiTrailSummary`.
- **Living Knowledge Card (`KnowledgeCard`):**
  - `pagePart` (generated once per URL+content hash): `aiSummary`, `keyClaims: string[]`, `contentHash`.
  - `personalPart` (refreshed per user/project): `personalTakeaways: string[]`, `concepts: { name: string; weight: number }[]`, `readingDepth`, `connections: string[]`.
  - `pinnedFields: ('aiSummary' | 'keyClaims' | 'personalTakeaways' | 'readingDepth' | 'connections')[]` — user-edited fields protected during refreshes.
  - `status`: `'idle' | 'streaming' | 'ready' | 'error'`, `lastUpdatedAt`.
- **Bookmark & Trail:** `BookmarkEntry`, `BookmarkCardView` (combines entry + `KnowledgeCard` + 1-line `shortTrailSummary` + counts + `canEdit`), `ContextWindow` (`beforeEvents`, `afterEvents`, `clickLinkedEvents`, `hasMoreBefore`, `hasMoreAfter`).
- **Hive Intelligence (`S6` & `S7`):**
  - `UnderstandingStatement` (`id`, `category`: `'solid_grasp' | 'partial_view' | 'unexplored'`, `text`, `supportingBookmarkIds`, `correction?: { action: 'confirmed' | 'disputed' | 'rewritten'; userText?: string; updatedAt: string }`).
  - `UnderstandingTab` (strictly private to `userId` + `projectId`).
  - `ProjectCatchUpBrief` (`projectId`, `collectiveUnderstanding`, `memberStandings: { userId; displayName; focusSummary; recentActivity }[]` — unranked, `viewerGaps?: string[]`, `readingPath: { step: number; bookmarkId; title; creatorName; reason }[]`, `lastUpdatedAt`).
- **Privacy & Quota Settings (`PrivacySettings`):** `captureEnabled`, `aiEnabled`, `builtInExclusions`, `customExcludedDomains`, `dailyAiUsed`, `dailyAiLimit`.

### `C2` — Typed API & Streaming Client (`packages/contracts/src/api.ts`)
- Workspace & Tags: `getWorkspace()`, `createTheme()`, `createProject()`, `createTask()`
- Capture & Bookmarks: `ingestEvents()`, `createBookmark()`, `updateBookmark()`, `deleteBookmark()`, `restoreBookmark()`
- Cards & Trails: `getProjectCards()`, `getContextWindow()`, `updateKnowledgeCardField()` (auto-pins edited field), `unpinKnowledgeCardField()`, `streamRegenerateCard()`, `streamProjectRefresh()`
- Understanding & Catch-Up: `getUnderstandingTab()`, `saveUnderstandingCorrection()`, `clearUnderstandingCorrection()`, `streamRefreshUnderstandingTab()`, `getCatchUpBrief()`, `streamCatchUpBrief()`
- Sharing & Settings: `updateProjectSharing()`, `inviteProjectMember()`, `updateProjectMemberRole()`, `removeProjectMember()`, `getPrivacySettings()`, `updatePrivacySettings()`

### `C3` — Extension Bridge (`packages/contracts/src/bridge.ts`)
- Message types for `S2` extension-installed check and active capture/AI status sync.

### `C4` — Validated Streaming JSON Protocol (`packages/contracts/src/ai-contracts.ts`)
- `AiStreamEvent`: `{ type: 'start' | 'progress' | 'retrying' | 'complete' | 'error'; section?: string; partialLabel?: string; payload?: T; message?: string }` — guarantees raw unvalidated JSON never reaches UI text nodes.

### `C5` — Shared M3 Design Tokens (`packages/ui-tokens/`)
- CSS custom properties and Tailwind utility mappings for *Saffron Hive & Mandala Editorial* (Light & Dark).

---

## 4. Parallel Module Specifications & Execution Waves

| Wave | Module | Scope | Depends On | Verification Gate |
| :--- | :--- | :--- | :--- | :--- |
| **Wave 0** | Foundation | `package.json`, `packages/contracts` (incl. rich Hive mock data & streaming mock client), `packages/ui-tokens` | Specs | Contract & mock RBAC/pinning unit tests pass |
| **Wave 1A** | **`M1` Python AI Engine** | `services/ai-engine/**` (Flash + Hydrogen + Embedding direct functions, JSON code-frame validator, self-correction, CLI bridge) | Wave 0 | `pytest` passes all schema, repair, and backoff tests |
| **Wave 1B** | **`M2` Backend & Streaming API** | `apps/web/src/server/**`, `apps/web/src/app/api/v1/**` | Wave 0 | Vitest RBAC, `Private` isolation, pinned-refresh & NDJSON stream tests pass |
| **Wave 1C** | **`M3` Chrome Extension MV3** | `apps/extension/**` (capture partitioner, attention classifier, click-links, on-device pruner, guard bees, `S1` popover) | Wave 0 | Vitest capture/pruner/exclusion & `S1` tests + `vite build` pass |
| **Wave 1D** | **`M4A`–`M4D` Web Feature Modules** | `apps/web/src/features/{shell,cards,intelligence,governance}/**` + Next.js pages | Wave 0 | Vitest UI feature tests + `next build` + `tsc --noEmit` pass |
| **Wave 2** | Integration & Live Verification | End-to-end wiring across Mock & Python AI modes, full build, live dashboard smoke check, `README.md` | Wave 1 | All JS + Python test suites green & builds clean |

---

## Launch Gate

- [x] Upstream `PDP.md`, `UEP.md`, and `UI_GUIDELINES.md` approved and aligned
- [x] Strict disjoint module boundaries (`packages/*`, `services/ai-engine`, `apps/extension`, `apps/web/src/server`, `apps/web/src/features/*`)
- [x] Mock-first seeded dataset + live simulated streaming JSON ready out-of-the-box, with seamless Python Gemini engine integration
