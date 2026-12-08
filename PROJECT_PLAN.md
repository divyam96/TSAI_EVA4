# Queinb — Project Plan & Parallel Execution Blueprint

> **Purpose:** Lock technology/framework choices, define inter-module specifications (contracts), and organize Queinb into modular components that parallel coding agents can build and integrate cleanly.  
> **Upstream Sources:** [PDP.md](./PDP.md) + [UEP.md](./UEP.md)  
> **Status:** `DRAFT` *(change to `APPROVED` once frameworks, module boundaries, contracts, and execution waves are confirmed)*

---

## 1. Confirmed Tech Stack & Frameworks
*Confirm or override every layer before spawning implementation agents.*

| Layer | Choice | Rationale / Fit for PDP & UEP | Status |
| :--- | :--- | :--- | :--- |
| **Language / Runtime** | `[e.g., TypeScript / Node 22 / Python 3.12]` | `[Why]` | `PROPOSED` |
| **Frontend / UI** | `[e.g., Next.js / React / Vite / Tailwind]` | `[Why]` | `PROPOSED` |
| **Backend / API** | `[e.g., FastAPI / Hono / tRPC / Next Route Handlers]` | `[Why]` | `PROPOSED` |
| **Database / Storage** | `[e.g., Postgres + Drizzle / SQLite / LocalStorage]` | `[Why]` | `PROPOSED` |
| **Auth / Identity** | `[e.g., None (local) / Clerk / BetterAuth / Supabase]` | `[Why]` | `PROPOSED` |
| **AI / External Services** | `[e.g., Gemini API / Stripe / None]` | `[Why]` | `PROPOSED` |
| **Testing & QA** | `[e.g., Vitest + Playwright / Pytest]` | `[Why]` | `PROPOSED` |
| **Package / Monorepo Tooling** | `[e.g., pnpm workspaces / uv / single repo]` | `[Why]` | `PROPOSED` |

---

## 2. Repository & Architecture Overview
```text
queinb/
├── PDP.md
├── UEP.md
├── PROJECT_PLAN.md
├── packages/ or src/
│   ├── contracts/        # Shared domain types, API schemas, event payloads (Wave 0)
│   ├── [module-a]/       # Owned by Agent A
│   ├── [module-b]/       # Owned by Agent B
│   └── [module-c]/       # Owned by Agent C
└── tests/
    └── e2e/              # Cross-module integration & UEP journey tests
```

### Cross-Cutting Conventions
- **Error Format:** `[e.g., { code, message, details, retryable }]`
- **Validation:** `[e.g., Runtime schema validation at all module/network boundaries]`
- **Config / Secrets:** `[e.g., .env.example + typed config loader, zero hardcoded secrets]`
- **Logging / Observability:** `[e.g., structured JSON logs / request IDs]`

---

## 3. Inter-Module Contracts & Specifications (Contract-First)
*Parallel agents build against these exact interfaces. Changes here require coordinator sign-off and updates across producer/consumer modules.*

### Contract C1: `[e.g., Shared Domain Models & Validation Schemas]`
- **Location:** `[e.g., src/contracts/domain.ts]`
- **Producer / Owner:** `Wave 0 (Foundation)`
- **Consumers:** `[Module A, Module B, Module C]`
- **Schema / Interface Summary:**
  ```ts
  // Define exact types, DTOs, enums, or JSON schemas here
  ```

### Contract C2: `[e.g., Core Service / REST / RPC / Event API]`
- **Boundary:** `[Module A (Server)]` ⇄ `[Module B (Client)]`
- **Transport:** `[HTTP JSON / tRPC / IPC / Function interface]`
- **Endpoints / Methods:**
  - `[METHOD /path]` — Request: `[Schema]` → Response: `[Schema]` | Errors: `[Codes]`
- **Mockability:** `[How Module B mocks C2 to run independently before Module A finishes]`

---

## 4. Parallelizable Module Specifications
Each module is scoped so one agent can develop, test, and verify it independently against Section 3 contracts.

### Module M1: `[Module Name — e.g., Core Domain & Persistence]`
- **Agent Role:** `[e.g., Backend / Domain Engineer]`
- **PDP & UEP Coverage:** `[PDP Pillars / UEP Journeys]`
- **Owned Paths (Write Scope):** `[e.g., src/server/**, db/**]` *(other modules must not edit)*
- **Exposes Contracts:** `[C1, C2]`
- **Consumes Contracts:** `[None / Env config]`
- **Standalone Verification (DoD):**
  - `[Unit tests with in-memory/test DB]`
  - `[Contract conformance tests verifying C2 responses & error shapes]`

### Module M2: `[Module Name — e.g., Primary UI & User Journeys]`
- **Agent Role:** `[e.g., Frontend Experience Engineer]`
- **PDP & UEP Coverage:** `[UEP Surfaces S1, S2; Journeys 1, 2; State Matrix]`
- **Owned Paths (Write Scope):** `[e.g., src/web/**]`
- **Exposes Contracts:** `[UI Routes / Component Props]`
- **Consumes Contracts:** `[C1, C2]`
- **Mock / Isolation Strategy:** `[Uses typed mock adapter implementing C2 until M1 integrates]`
- **Standalone Verification (DoD):**
  - `[Component & state tests covering Empty, Loading, Error, Success states]`
  - `[Build + typecheck passes cleanly]`

### Module M3: `[Module Name — e.g., Integrations / Auth / Async Jobs]`
- **Agent Role:** `[e.g., Platform / Integration Engineer]`
- **PDP & UEP Coverage:** `[...]`
- **Owned Paths (Write Scope):** `[...]`
- **Exposes Contracts:** `[...]`
- **Consumes Contracts:** `[...]`
- **Standalone Verification (DoD):**
  - `[...]`

---

## 5. Editable Execution Sequence (Waves & Dependencies)
*Reorder, merge, or split waves as needed before execution begins.*

```text
Wave 0 (Sequential Foundation)
  └─ Repo scaffold, tooling, shared contracts (C1, C2), CI/test harness
       │
       ├──► Wave 1A (Parallel): Module M1 (Core Backend / Persistence)
       ├──► Wave 1B (Parallel): Module M2 (Frontend UI via C2 Mock Adapter)
       └──► Wave 1C (Parallel): Module M3 (Integrations / Auth)
                │
                ▼
Wave 2 (Integration & Wiring)
  └─ Swap mock adapters for live M1/M3 implementations; cross-module E2E tests
       │
       ▼
Wave 3 (UEP Polish & Release Gate)
  └─ State matrix audit, accessibility, performance, full regression pass
```

| Wave | Work Items | Depends On | Parallelizable? | Exit Gate |
| :--- | :--- | :--- | :--- | :--- |
| **Wave 0** | `[Scaffold + Contracts C1/C2]` | `None` | No (Foundation) | `Typecheck + contract package builds` |
| **Wave 1** | `[M1, M2, M3]` | `Wave 0` | **Yes (3 agents)** | `Each module passes standalone unit/contract tests` |
| **Wave 2** | `[Integration + E2E Journeys]` | `Wave 1` | Partial | `All UEP happy paths & error paths pass E2E` |
| **Wave 3** | `[UEP Audit + Hardening]` | `Wave 2` | Partial | `All PDP/UEP sign-offs & tests green` |

---

## 6. Agent Execution & Merge Rules
1. **Strict Ownership:** Agents only edit files inside their assigned `Owned Paths` plus their own tests.
2. **Contract Freeze During Waves:** If a module discovers a needed change to `C1/C2`, it flags the coordinator rather than silently editing shared contracts.
3. **Definition of Done per Module:** Code compiles, lints, passes module tests, and includes a concise integration note.

---

## Launch Gate
- [ ] Frameworks in Section 1 confirmed?
- [ ] Module boundaries & file ownership non-overlapping?
- [ ] Contracts in Section 3 concrete enough for independent builds?
- [ ] Execution sequence in Section 5 ordered the way I want?
