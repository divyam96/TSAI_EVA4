# QueinB — Agentic Research Hive (v3 · Assignment 3)

QueinB v3 evolves the Tibetan-Naturalist research hive with **on-device Worker-Bee intelligence** (Three-Winds **Local Wisdom**, fail-closed **Intent-Aware Guard Bees**, **Wisdom Ribbon**, and **Comb Organizer**) and a **`session3/code5.py`-modeled Python Agent Engine** that logs every bounded LLM + tool iteration (`--- Iteration N/M ---`, `LLM Response`, `Calling tool`, `Tool Result`) directly to the console.

---

## Monorepo Architecture

- `packages/ui-tokens` — Tibetan-Naturalist Lokta-parchment & Golden Honey CSS variables and Tailwind preset
- `packages/contracts` — Shared Zod v3 schemas, everyday multi-persona seed dataset, and `MockQueinbApiClient`
- `services/ai-engine` — Python 3.12+ Gemini Agent Engine (`agent_core.py`, `tools_registry.py`, `agents.py`, `cli_bridge.py`, `demo_agent_loop.py`) using direct `google-genai` SDK calls (`gemini-3.5-flash-lite` with automatic 404/503 lightweight model fallback across `gemini-3.5-flash` → `gemini-3.8-flash` → `gemini-3.1-flash-lite`, `gemini-4-hydrogen`, and `gemini-embedding-001` @ 768 dims; no OpenRouter)
- `apps/extension` — Chrome MV3 Worker-Bee extension (`S1` Popover, Intent-Aware Guard Bees, Three-Winds Local Wisdom Distiller with 30-day rolling retention, Adaptive Attention Reader, Noise Curator, Session Segmenter & Journey Tracer)
- `apps/web` — Next.js 15 App Router dashboard (`S2`–`S8`) + `/api/v1/*` NDJSON streaming backend on port `3003`

---

## Quick Start (Mock-First Out of the Box)

No API keys or external database required by default (`QUEINB_DATA_MODE=mock`, `QUEINB_AI_MODE=mock`):

```bash
cd assignment3
npm run dev:web
```

Open **http://localhost:3003** and switch between the 4 everyday Worker-Bee personas from the left rail:
- **Aarav Mehta (`AM`)** — Homeowner & Admin across *Family Rooftop Solar & Battery Plan* (`private_group`), *Weekend Sourdough & Zero-Waste Kitchen* (`personal`), and *Beginner Urban Balcony Gardening Guide* (`public`), with decoded Latent Wisdom Theme *"Building a self-reliant, low-waste home"*
- **Priya Nair (`PN`)** — Electrical Engineer Cousin sharing LFP battery & monsoon sizing cards
- **Rohan Kulkarni (`RK`)** — Neighbor joining late, using **Catch-Up Brief** (`S7`) to resolve subsidy vs. battery contradictions
- **Meera Joshi (`MJ`)** — Public community visitor viewing `/p/beginner-urban-balcony-gardening-guide` (where private `Understanding` and `Wisdom Trace` tabs are automatically hidden)

---

## Inspecting the `session3/code5.py`-Style Agent Loop Console Logs

### 1. Standalone Python Agent Loop Demo
Run the bounded tool-use agent loop offline (`--mock`) or live against Gemini (`GEMINI_API_KEY=...`):

```bash
cd assignment3
.venv/bin/python services/ai-engine/demo_agent_loop.py --mock
```

To run live with Gemini:

```bash
GEMINI_API_KEY="your_key" .venv/bin/python services/ai-engine/demo_agent_loop.py
```

### 2. Live Gemini Mode in the Web App
Copy `.env.example` to `.env` (or export variables) and start the web app:

```bash
QUEINB_AI_MODE=python GEMINI_API_KEY="your_key" npm run dev:web
```

Every agent operation (`Re-Synthesize Brief`, `Refresh Understanding`, `Recalibrate Understanding`, `Decode Latent Themes`, `Comb Organizer`) streams live `--- Iteration N/M ---` LLM and tool responses to the Next.js server terminal while progressively updating the UI via NDJSON.

### 3. Sample Live Console Trace (Tool Invocation, Self-Correction & Card Extraction)

Below is a real live run captured while browsing **Auroville Earth Institute** (`https://dev.earth-auroville.com/`) with the Chrome extension connected to `http://localhost:3003` (`QUEINB_AI_MODE=python`):
- **Iteration 1:** `comb_organizer` invokes `list_user_hives_and_tasks({})` to inspect real Projects & Tasks.
- **Iterations 2–3:** When the LLM returns raw fields without the required `{"answer": ...}` envelope, `agent_core.py` catches the invalid envelope and prompts a clean self-correction.
- **Iteration 4:** The LLM emits a valid `{"answer": ...}` envelope and passes strict Pydantic validation (`CombOrganizerPayload`).
- **Bookmark Save:** `POST /api/v1/bookmarks` invokes `gemini-3.5-flash-lite` to extract a structured Living Knowledge Card and immediately serves the new card in the promoted Project hive.

```text
GET /api/v1/workspace 200 in 11ms

============================================================
[Agent: comb_organizer] Query: Match webpage: Home - Auroville Earth Institute (https://dev.earth-auroville.com/)
============================================================

--- Iteration 1/5 ---
LLM Response: {"tool_name": "list_user_hives_and_tasks", "tool_arguments": {}}
Calling tool: list_user_hives_and_tasks({})
Tool Result: {"projects": [{"id": "proj-family-solar", "themeId": "theme-home-energy", "name": "Family Rooftop Solar & Battery Plan", "slug": "family-rooftop-solar-battery-plan", "goal": "Choose a reliable 5 kW rooftop solar + backup battery setup that pays back within 5 years and handles monsoon power cuts.", "visibility": "private_group", "createdBy": "user-aarav", "memberCount": 3, "lastRefreshedAt": "2026-12-24T10:15:00.000Z", "createdAt": "2026-12-10T09:15:00.000Z", "myRole": "member"}, {"id": "proj-public-gardening", "themeId": "theme-kitchen-garden", "name": "Beginner Urban Balcony Gardening Guide", "slug": "beginner-urban-balcony-gardening-guide", "goal": "Share practical, pesticide-free container gardening tips for sunny apartment balconies.", "visibility": "public", "createdBy": "user-aarav", "memberCount": 2, "lastRefreshedAt": "2026-12-24T08:00:00.000Z", "createdAt": "2026-12-11T11:00:00.000Z", "myRole": "member"}, {"id": "proj-1798215811326-t982", "themeId": "theme-home-energy", "name": "Building a Self-Reliant, Low-Waste Home Energy & Asset Resilience", "slug": "building-a-self-reliant-low-waste-home-energy-asset-resilience-t982", "goal": "Balancing practical household resource independence (solar/battery) with long-term financial security and asset planning.", "visibility": "personal", "createdBy": "user-priya", "myRole": "admin", "memberCount": 1, "lastRefreshedAt": "2026-12-25T16:23:31.326Z", "createdAt": "2026-12-25T16:23:31.326Z"}], "tasks": [{"id": "task-panels", "projectId": "proj-family-solar", "name": "Panel Sizing & Payback", "createdAt": "2026-12-10T09:30:00.000Z"}, {"id": "task-battery", "projectId": "proj-family-solar", "name": "Battery & Monsoon Backup", "createdAt": "2026-12-11T09:30:00.000Z"}, {"id": "task-subsidy", "projectId": "proj-family-solar", "name": "City Net-Metering & Subsidies", "createdAt": "2026-12-12T09:30:00.000Z"}, {"id": "task-soil", "projectId": "proj-public-gardening", "name": "Compost & Soil Health", "createdAt": "2026-12-12T10:00:00.000Z"}]}

--- Iteration 2/5 ---
LLM Response: {
  "objectiveAlignment": "moderate",
  "objectiveLabel": "Sustainable and Earth-conscious Construction",
  "latentThemeLabel": "Eco-friendly Building and Sustainable Architecture",
  "suggestedThemeId": "theme-home-energy",
  "suggestedProjectId": "proj-1798215811326-t982",
  "suggestedTaskId": null,
  "combReason": "The Auroville Earth Institute focuses on sustainable earth architecture and low-impact building technologies, which aligns moderately with the user's broader theme of self-reliant home resilience and asset resource planning."
}
Invalid envelope (missing 'tool_name' or 'answer') — prompting retry.

--- Iteration 3/5 ---
LLM Response: {"tool_name": "list_user_hives_and_tasks", "tool_arguments": {}}
Calling tool: list_user_hives_and_tasks({})
Tool Result: {"projects": [{"id": "proj-family-solar", "themeId": "theme-home-energy", "name": "Family Rooftop Solar & Battery Plan", "slug": "family-rooftop-solar-battery-plan", "goal": "Choose a reliable 5 kW rooftop solar + backup battery setup that pays back within 5 years and handles monsoon power cuts.", "visibility": "private_group", "createdBy": "user-aarav", "memberCount": 3, "lastRefreshedAt": "2026-12-24T10:15:00.000Z", "createdAt": "2026-12-10T09:15:00.000Z", "myRole": "member"}, {"id": "proj-public-gardening", "themeId": "theme-kitchen-garden", "name": "Beginner Urban Balcony Gardening Guide", "slug": "beginner-urban-balcony-gardening-guide", "goal": "Share practical, pesticide-free container gardening tips for sunny apartment balconies.", "visibility": "public", "createdBy": "user-aarav", "memberCount": 2, "lastRefreshedAt": "2026-12-24T08:00:00.000Z", "createdAt": "2026-12-11T11:00:00.000Z", "myRole": "member"}], "tasks": [{"id": "task-panels", "projectId": "proj-family-solar", "name": "Panel Sizing & Payback", "createdAt": "2026-12-10T09:30:00.000Z"}, {"id": "task-battery", "projectId": "proj-family-solar", "name": "Battery & Monsoon Backup", "createdAt": "2026-12-11T09:30:00.000Z"}, {"id": "task-subsidy", "projectId": "proj-family-solar", "name": "City Net-Metering & Subsidies", "createdAt": "2026-12-12T09:30:00.000Z"}, {"id": "task-soil", "projectId": "proj-public-gardening", "name": "Compost & Soil Health", "createdAt": "2026-12-12T10:00:00.000Z"}]}

--- Iteration 2/5 ---
LLM Response: {
  "objectiveAlignment": "moderate",
  "objectiveLabel": "Sustainable and Earth-conscious Construction",
  "latentThemeLabel": "Eco-friendly Building and Sustainable Architecture",
  "suggestedThemeId": "theme-home-energy",
  "suggestedProjectId": "proj-1798215811326-t982",
  "suggestedTaskId": null,
  "combReason": "The Auroville Earth Institute focuses on sustainable earth architecture and low-impact building technologies, which aligns moderately with the user's broader theme of self-reliant home resilience and asset resource planning."
}
Invalid envelope (missing 'tool_name' or 'answer') — prompting retry.

--- Iteration 4/5 ---
 POST /api/v1/comb-suggest 200 in 6004ms
LLM Response: {
  "objectiveAlignment": "detour",
  "objectiveLabel": "Auroville Earth Institute sustainable architecture and building training",
  "latentThemeLabel": "Sustainable Architecture and Construction",
  "suggestedThemeId": "theme-home-energy",
  "suggestedProjectId": "proj-family-solar",
  "suggestedTaskId": null,
  "combReason": "The Auroville Earth Institute website focuses on earthen architecture, sustainable building technologies, and vaults/domes construction, which does not directly align with the user's active solar energy or urban gardening projects."
}
Invalid envelope (missing 'tool_name' or 'answer') — prompting retry.

--- Iteration 3/5 ---
LLM Response: {"answer": {"objectiveAlignment": "moderate", "objectiveLabel": "Sustainable and Earth-conscious Construction", "latentThemeLabel": "Eco-friendly Building and Sustainable Architecture", "suggestedThemeId": "theme-home-energy", "suggestedProjectId": "proj-1798215811326-t982", "suggestedTaskId": null, "combReason": "The Auroville Earth Institute focuses on sustainable earth architecture and low-impact building technologies, which aligns moderately with the user's broader theme of self-reliant home resilience and asset resource planning."}}

============================================================
[Agent: comb_organizer] Validated CombOrganizerPayload in 4 iteration(s).
============================================================
LLM Response: {"objectiveAlignment": "detour", "objectiveLabel": "Auroville Earth Institute sustainable architecture and building training", "latentThemeLabel": "Sustainable Architecture and Construction", "suggestedThemeId": "theme-home-energy", "suggestedProjectId": "proj-family-solar", "suggestedTaskId": null, "combReason": "The Auroville Earth Institute website focuses on earthen architecture, sustainable building technologies, and vaults/domes construction, which does not directly align with the user's active solar energy or urban gardening projects."}
Invalid envelope (missing 'tool_name' or 'answer') — prompting retry.

--- Iteration 4/5 ---
LLM Response: {"answer": {"objectiveAlignment": "detour", "objectiveLabel": "Auroville Earth Institute sustainable architecture and building training", "latentThemeLabel": "Sustainable Architecture and Construction", "suggestedThemeId": "theme-home-energy", "suggestedProjectId": "proj-family-solar", "suggestedTaskId": null, "combReason": "The Auroville Earth Institute website focuses on earthen architecture, sustainable building technologies, and vaults/domes construction, which does not directly align with the user's active solar energy or urban gardening projects."}}

============================================================
[Agent: comb_organizer] Validated CombOrganizerPayload in 4 iteration(s).
============================================================
 POST /api/v1/events/batch 200 in 8ms

[KnowledgeCard Extractor] Calling gemini-3.5-flash-lite for 'Home - Auroville Earth Institute'
LLM Response: {
  "aiSummary": "The Auroville Earth Institute showcases various earthen construction techniques, with a primary focus on Compressed Stabilized Earth Block (CSEB) technology. They provide educational resources, images, videos, and training courses to promote sustainable building methods.",
  "keyClaims": [
    "The Auroville Earth Institute specializes in earthen construction techniques.",
    "They prominently feature Compressed Stabilized Earth Block (CSEB) work.",
    "Training courses and educational activities are offered for those interested in learning more."
  ],
  "personalTakeaways": [
    "Earthen construction offers viable, sustainable alternatives to modern building materials.",
    "Compressed Stabilized Earth Blocks (CSEB) are a key focus for practical applications.",
    "Hands-on training is essential for mastering earthen architecture techniques."
  ],
  "concepts": [
    {
      "name": "Earthen Construction",
      "weight": 0.95
    },
    {
      "name": "Compressed Stabilized Earth Block (CSEB)",
      "weight": 0.9
    },
    {
      "name": "Sustainable Architecture",
      "weight": 0.85
    }
  ],
  "readingDepth": "deep",
  "connections": [
    "Sustainable building design",
    "Vernacular architecture",
    "Eco-friendly construction materials"
  ],
  "aiTrailSummary": "Explored the Auroville Earth Institute's focus on earthen construction and CSEB technologies."
}
 POST /api/v1/bookmarks 200 in 4469ms
 GET /projects/proj-1798215811326-t982 200 in 38ms
 GET /api/v1/projects/proj-1798215811326-t982/cards 200 in 11ms
 GET /api/v1/projects/proj-1798215811326-t982/cards 200 in 7ms
 POST /api/v1/events/batch 200 in 27ms
 GET /api/v1/projects/proj-1798215811326-t982/catch-up 200 in 27ms
 GET /api/v1/projects/proj-1798215811326-t982/catch-up 200 in 5ms
 GET /api/v1/projects/proj-1798215811326-t982/wisdom-trace 200 in 19ms
 GET /api/v1/projects/proj-1798215811326-t982/wisdom-trace 200 in 9ms
 POST /api/v1/projects/proj-1798215811326-t982/wisdom-trace/pin 200 in 26ms
```

---

## Loading the Chrome MV3 Extension (`S1`)

1. Build the extension bundle:
   ```bash
   npm --workspace @queinb/extension run build
   ```
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `assignment3/apps/extension/dist`.

---

## Running All Tests, Typechecks & Production Builds

```bash
cd assignment3
npm test
npm run typecheck
npm run build
```
