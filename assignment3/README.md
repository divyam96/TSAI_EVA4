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
