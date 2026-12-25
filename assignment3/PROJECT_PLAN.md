# QueinB — Project Plan & Parallel Execution Blueprint

> **Purpose:** Lock architecture, contracts (`C1`–`C5`), the `session3/code5.py`-style Python Agent Engine with console iteration logging, and non-overlapping module boundaries for parallel development in `assignment3/`.

- **Upstream Sources:** [`PDP.md`](./PDP.md) (`APPROVED`) + [`UEP.md`](./UEP.md) (`APPROVED`) + [`UI_GUIDELINES.md`](./UI_GUIDELINES.md) (`APPROVED`)
- **Status:** `READY TO EXECUTE` *(Wave 0 → Wave 2)*

---

## 1. Confirmed Tech Stack & Modes

| Layer | Choice | Fit for PDP, UEP & Parallel Execution |
| :--- | :--- | :--- |
| **Monorepo & Contracts** | TypeScript 5.7 + `npm` Workspaces + Zod | Shared contracts (`@queinb/contracts`, `@queinb/ui-tokens`) across Extension, Web, and Backend |
| **Python Agent Engine (`M1`)** | Python 3.15 + `google-genai` + Pydantic v2 | Direct `session3/code5.py`-style bounded `run_agent` tool loops (`messages` memory, `tools` registry, defensive JSON parsing, error feedback, `max_iterations`), explicit **per-iteration console logging** of every LLM and tool response, Gemini Flash + Gemini 4 Hydrogen (503 Flash fallback) + 768d `gemini-embedding-001`, **no OpenRouter** |
| **Backend & Streaming API (`M2`)** | Next.js 15 Route Handlers + NDJSON Streaming | Defaults to **everyday, easy-to-understand seeded mock data** (`QUEINB_DATA_MODE=mock`, `QUEINB_AI_MODE=mock`) with realistic multi-step agent progress streaming; switches cleanly to `QUEINB_AI_MODE=python` spawning `services/ai-engine/cli_bridge.py` |
| **Chrome Extension (`M3`)** | Manifest V3 + Vite 6 + React 19 + Tailwind CSS | On-device **Local Wisdom Distiller** (Three Winds), **Intent-Aware Guard Bees** (fail closed), **Session Segmenter**, **Adaptive Attention Reader**, **Journey Tracer**, **Noise Curator**, and `S1` Popover with **Wisdom Ribbon** & **Comb Organizer** |
| **Web Dashboard (`M4A`–`M4D`)** | Next.js 15 (App Router) + React 19 + Tailwind CSS + Lucide | Four decoupled feature packages: `shell` (`S2` + 4 tabs + Catch Up btn), `cards` (`S2`/`S3` + Local Wisdom trails), `intelligence` (`S6` Understanding + Calibration, `S7` Queen Bee Catch-Up Brief, `S8` Wisdom Trace & Latent Themes), `governance` (`S4` Share/Roles + `S5` Guard Bees & Capture Coach) |
| **Testing & QA** | Vitest + Testing Library + Pytest | Contract & privacy isolation tests, Python agent loop & console-log trace tests, extension capture/Local-Wisdom tests, backend NDJSON tests, and UI feature tests |

---

## 2. Everyday Mock Data Theme (Easy for Anyone to Understand)

Per `PDP.md` Section 9, the seeded mock dataset uses **relatable, everyday topics** rather than niche jargon so any reviewer immediately grasps the full workflow:
- **4 Switchable Worker Bee Personas:**
  1. **Aarav Mehta** (`aarav@hive.demo`) — *Project Admin*, planning a **Family Solar & Home Energy Upgrade** (`Private [Email Groups]` shared hive with Priya & Rohan) + a `Personal` hive (**Weekend Sourdough & Kitchen Experiments**) + a `Public` hive (**Beginner Urban Balcony Gardening Guide**).
  2. **Priya Nair** (`priya@hive.demo`) — *Collaborator*, researching battery storage, inverter sizing, and monsoon solar output (her card subtly contradicts one claim in Aarav’s panel-payback card, demonstrating Queen Bee contradiction detection!).
  3. **Rohan Kulkarni** (`rohan@hive.demo`) — *Catch-Up Seeker*, just joined the Solar hive with 1 card on government rooftop subsidies; clicking **Catch Up** reveals the team’s Collective Understanding, unranked Member Standings, his gaps, and a clickable Suggested Reading Path (strictly excluding Aarav’s `Private` budget spreadsheet note!).
  4. **Meera Joshi** (`meera@open.demo`) — *External Public Visitor*, browsing the `Public` Urban Balcony Gardening hive read-only (`Cards` + read-only `Catch-Up Brief`; `Understanding` & `Wisdom Trace` hidden).
- **Decoded Latent Wisdom Theme (Unspoken Raga) Example:** Across Aarav’s Solar hive, his Sourdough personal hive, and an unbookmarked Sunday detour on rainwater harvesting, the **Wisdom Tracer** decodes a clear, relatable Latent Theme: **"Building a self-reliant, low-waste home"** (`Bridging` across 2 Projects + 1 unbookmarked detour!).

---

## 3. Python Agent Engine Architecture (`services/ai-engine/` — `code5.py` Pattern)

```text
services/ai-engine/
├── agent_core.py          # Reusable code5.py-style run_agent() loop + defensive JSON parser + 429/503 retry + structured console iteration logger
├── schemas.py             # Pydantic v2 validation schemas for all final answers (KnowledgeCard, CatchUpBrief, UnderstandingTab, WisdomTrace, SelectiveRefresh, CombSuggestion)
├── tools_registry.py      # Independently testable plain Python tools with code-enforced Private isolation & Guard-Bee checks
├── agents.py              # Five concrete agents built on run_agent():
│                          #   1. run_queen_bee_synthesis_agent (S7 Catch-Up Brief + Reinforcements/Contradictions)
│                          #   2. run_selective_synergy_agent (refreshes only affected cards, protects Pinned fields)
│                          #   3. run_wisdom_tracer_agent (Objective Trace + Latent Wisdom Themes from browsing + User Insights)
│                          #   4. run_understanding_calibration_agent (S6 corrections -> concept weight retuning)
│                          #   5. run_comb_organizer_agent (S1 real Theme/Project/Task matching)
├── cli_bridge.py          # NDJSON stdin/stdout bridge: prints full code5.py iteration logs to stderr (server console) and emits clean AiStreamEvent NDJSON lines to stdout!
└── tests/
    └── test_agents.py     # Pytest suite verifying multi-step tool loops, console log output, Private isolation, Pinned protection, and 503 Flash fallback
```

**Console Logging Contract (stderr -> server terminal, never leaked to UI):**
Every iteration of `run_agent()` prints:
- `--- Iteration {i}/{max_iterations} ---`
- `LLM Response: {raw_response}`
- `Calling tool: {tool_name}({tool_args})`
- `Tool Result: {tool_result}`
- And on completion: `Agent Final Validated Answer ({schema_name}) in {i} iteration(s).`

---

## 4. Modular Repository Layout & Parallel Waves

```text
assignment3/
├── PDP.md · UEP.md · UI_GUIDELINES.md · PROJECT_PLAN.md · README.md
├── package.json · tsconfig.base.json · requirements.txt · .env.example
├── packages/
│   ├── contracts/         # Wave 0: C1–C4 schemas (incl. LocalWisdom, WisdomTrace, LatentTheme, CaptureCoach, AgentStepTrace) + everyday mock seed & streaming client
│   └── ui-tokens/         # Wave 0: C5 M3 Saffron Hive CSS variables & Tailwind preset
├── services/
│   └── ai-engine/         # Wave 1A (M1): code5.py Python Agent Engine + console iteration logging + pytest
└── apps/
    ├── extension/         # Wave 1B (M3): MV3 Local Wisdom Distiller, Intent-Aware Guard Bees, Session/Attention/Journey/Noise engines & S1 Popover + Wisdom Ribbon
    └── web/
        └── src/
            ├── server/    # Wave 1C (M2): Scoped store, RBAC, NDJSON agent runner (mock + Python cli_bridge)
            ├── app/api/v1/# Wave 1C (M2): REST & NDJSON streaming routes (incl. /wisdom-trace, /calibrate, /comb-suggest)
            └── features/
                ├── shell/        # Wave 1D (M4A): Left rail, 4-tab Project Header (Catch-Up Brief | Cards | Understanding | Wisdom Trace) + Catch Up btn
                ├── cards/        # Wave 1D (M4B): Living Cards, S3 Local-Wisdom Trail Drawer, New Bookmark modal
                ├── intelligence/ # Wave 1D (M4C): S6 Understanding + Calibration, S7 Queen Bee Brief (Reinforcements/Contradictions), S8 Wisdom Trace & Latent Themes
                └── governance/   # Wave 1D (M4D): S4 Share/Roles Modal & S5 Guard-Bee Settings + Capture Coach
```

| Wave | Scope | Exit Gate |
| :--- | :--- | :--- |
| **Wave 0** | `packages/contracts` + `packages/ui-tokens` + workspace install | Contract, RBAC, Local Wisdom, Latent Theme & Pinning Vitest tests pass |
| **Wave 1A** | `M1` Python Agent Engine (`code5.py` loop + console logs) | `pytest` passes all multi-step tool loop, console log, and privacy tests |
| **Wave 1B** | `M2` Backend REST & NDJSON Streaming API | Backend Vitest tests pass (including agent step streaming & 403 isolation) |
| **Wave 1C** | `M3` Chrome Extension MV3 (`Local Wisdom`, Intent Guard Bees, `S1` Ribbon) | Extension Vitest + `tsc` + `vite build` pass |
| **Wave 1D** | `M4A`–`M4D` Web Dashboard (`S2`–`S8`) + Next.js pages | UI Vitest + `tsc` + `next build` pass cleanly |

---

## Launch Gate

- [x] `PDP.md`, `UEP.md`, and `UI_GUIDELINES.md` approved and aligned
- [x] Everyday relatable mock dataset specified for effortless demoing
- [x] `session3/code5.py` Python agent loop & per-iteration console logging specified
- [x] Ready to execute Wave 0 → Wave 1 in `assignment3/`
