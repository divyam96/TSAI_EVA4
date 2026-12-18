# QueinB — Research Hive & Collective Understanding

**QueinB** *(pronounced "Queen Bee")* is a collaborative Chrome extension (Manifest V3) and full-tab project workspace that captures goal-oriented browsing context and section-level reading attention, turns bookmarks into **living AI Knowledge Cards**, maintains a private plain-words **Understanding Tab** per researcher, and synthesizes a team-wide **Project Catch-Up Brief** (*"The Waggle Dance"*).

---

## Specification Lineage

- [PDP.md](./PDP.md) — Product Description Page (`APPROVED`: Naturalist Beehive metaphor, 7 Pillars, ₹0 direct Python Gemini prototype strategy, zero OpenRouter)
- [UEP.md](./UEP.md) — User Experience Plan (`APPROVED`: Surfaces `S1`–`S7`, Journeys 1–7, State Matrix, **Catch-Up Brief | Cards | Understanding** tab order + title-level **Catch Up** button)
- [UI_GUIDELINES.md](./UI_GUIDELINES.md) — Material Design 3 **"Saffron Hive & Mandala Editorial"** (*Tibetan Five-Element mineral pigments × Naturalist Beehive* in Light & Butter-Lamp Obsidian Dark modes)
- [PROJECT_PLAN.md](./PROJECT_PLAN.md) — Contract-first modular architecture (`C1`–`C5`) for parallel agentic and team development

---

## Modular Architecture

```text
assignment2/
├── packages/
│   ├── contracts/                # C1–C4: Zod schemas, API client contract, Extension bridge, Seed data & Mock engine
│   └── ui-tokens/                # C5: Shared M3 Saffron Hive CSS custom properties & Tailwind preset
├── services/
│   └── ai-engine/                # M1: Direct Python google-genai streaming JSON, code-frame validator, self-correction & 503 fallback
├── apps/
│   ├── extension/                # M3: Chrome MV3 Guard Bees, Attention-Weighted Context Pruner, Click-Link partitioner & S1 Popover
│   └── web/
│       └── src/
│           ├── server/           # M2: Scoped Hive store, RBAC, pinned-field protection & NDJSON streaming AI runner
│           ├── app/api/v1/       # M2: REST & NDJSON streaming Next.js 15 Route Handlers
│           └── features/
│               ├── shell/        # M4A: Lokta-parchment Left Rail, Persona Switcher, Project Header & Undo Snackbar
│               ├── cards/        # M4B: S2 Airtable-style Living Card Grid, S3 Detail & ±5 + Click-Linked Trail Drawer
│               ├── intelligence/ # M4C: S6 Private Understanding Tab (Pecha Folio) & S7 Project Catch-Up Brief (Mandala Waggle Dance)
│               └── governance/   # M4D: S4 Share & Roles Modal & S5 Guard-Bee Capture/AI/Privacy Settings
└── gemini_json_stream.py         # Standalone Gemini 4 Hydrogen streaming JSON validation & repair script
```

---

## Quick Start (Out-of-the-Box Mock & Progressive Streaming Mode)

By default (`QUEINB_DATA_MODE=mock`, `QUEINB_AI_MODE=mock`), QueinB runs with **zero external setup** using seeded multi-member Hive data and progressive NDJSON streaming shimmer.

```zsh
cd /Users/divyam/Code/TSAI_EVA4/assignment2

# 1. Start the full-tab Web Dashboard (http://localhost:3002)
npm run dev:web
```

Open **http://localhost:3002** (or **http://localhost:3002/login**) and switch instantaneously between the **4 seeded Worker Bee personas** (from the left rail or `/login`):

| Persona | Role / Showcase |
| :--- | :--- |
| **Tenzin Dorje** (`tenzin@hive.research`) | **Project Admin** — owns *Attention-Weighted Hive Synthesis* (`Email Group`), *Personal Contemplative Reading Notes* (`Personal`), and *Open Himalayan Apis Cerana Atlas* (`Public`). Has a `Private` diary card inside the shared hive (isolated from teammates), a `Pinned` takeaway, `±5` + `Click-linked` trails, and saved `Understanding Corrections`. |
| **Maya Lin** (`maya@hive.research`) | **Collaborator** — contributes 768-dim Matryoshka concept embedding cards; read-only on Tenzin's & Arjun's cards. |
| **Arjun Rao** (`arjun@hive.research`) | **Catch-Up Seeker** — late joiner who clicks **Catch Up** next to the Project title (or the **Catch-Up Brief** tab) to view the team's Collective Understanding, unranked Member Standings, his gaps, and a clickable **Suggested Reading Path** (strictly excluding Tenzin's `Private` card). |
| **Kiran Sharma** (`kiran@open-atlas.org`) | **External Public Visitor** — views the `Public` hive read-only (`Cards` + read-only `Catch-Up Brief`, with `Understanding Tab` and write controls hidden). |

---

## Enabling Live Direct Python Gemini Streaming (`QUEINB_AI_MODE=python`)

To switch AI generation from simulated streaming to live **Google Gemini Flash** (cards, trails, batched project refreshes) and **Gemini 4 Hydrogen** (Understanding Tab & Project Catch-Up Brief, with automatic Flash fallback on `503`):

```zsh
cd /Users/divyam/Code/TSAI_EVA4/assignment2
export GEMINI_API_KEY="your-google-ai-studio-key"
export QUEINB_AI_MODE="python"
npm run dev:web
```

---

## Loading the Chrome Extension (`S1` & Capture Engine)

1. Build the extension bundle (already built at `apps/extension/dist`):
   ```zsh
   npm run build:ext
   ```
2. Open `chrome://extensions` in Google Chrome, enable **Developer mode**, click **Load unpacked**, and select:
   `/Users/divyam/Code/TSAI_EVA4/assignment2/apps/extension/dist`

---

## Running Verification & Tests

```zsh
cd /Users/divyam/Code/TSAI_EVA4/assignment2

# Run all TypeScript (Vitest) + Python (Pytest) test suites
npm test

# Type-check all workspaces
npm run typecheck

# Production build (Packages + Next.js Web + Chrome MV3 Extension)
npm run build
```
