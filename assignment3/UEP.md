# QueinB — User Experience Plan (UEP)

> **Purpose:** Translate the approved [`PDP.md`](./PDP.md) into a clear, end-to-end blueprint of how users experience QueinB as a **living, agentic research hive** — covering every surface (`S1`–`S8`), user journey, streaming/agent state, and developer console observability before visual tokens (`UI_GUIDELINES.md`) and engineering (`PROJECT_PLAN.md`).

- **Upstream Source:** [`PDP.md`](./PDP.md) (`APPROVED`)
- **Agent Execution Principle:** Backend AI agents run inside our Python AI engine using the bounded **`session3/code5.py`** tool-use loop (`messages` memory → `LLM decides` → `tool executes` → `result feeds back` → `repeat`), logging every iteration's LLM and tool responses clearly to the console while surfacing only calm, validated human progress to the UI.
- **Status:** `APPROVED` *(Signed off — ready for `UI_GUIDELINES.md` and `PROJECT_PLAN.md`)*

---

## 1. Experience Principles & Feel

1. **Zero-Friction Foraging & Gentle Intelligence:** Saving a bookmark with `User Insight` and **Comb Organizer** tag suggestions completes in under 10 seconds without interrupting reading. On-device **Local Wisdom** distillation, **Selective Synergy** refreshes, and **Wisdom Tracer** decoding happen quietly in the background.
2. **Privacy-First & Fail-Closed (Guard Bees):** Users always see live **Capture**, **Guard-Bee**, and **AI** status pills. Raw scroll/cursor telemetry stays inside Chrome. When Intent-Aware Guard Bees are unsure whether a page is sensitive, they **fail closed** (record nothing) and ask once.
3. **Human Progress in the UI, Full Iteration Trace on the Console:** End users never see raw JSON, tool names, or validation retries — only calm, progressive human step labels (*"Surveying shared hive concepts…"*, *"Comparing claims across 4 cards…"*) and validated cards. Developers/reviewers watching the Python AI engine console see every `--- Iteration N ---`, `LLM Response`, `Calling tool`, and `Tool Result` trace live.
4. **Detours Are Curiosity, Not Distraction:** Both `S1` (Wisdom Ribbon) and `S8` (Wisdom Trace) frame off-objective browsing neutrally as exploration toward **Latent Wisdom Themes** (*Unspoken Ragas*), never as lost focus.
5. **The Queen Serves, Never Watches:** `Local Wisdom`, `Understanding Tabs`, and `Wisdom Traces` are strictly private to the worker bee. Shared `Project Catch-Up Briefs` describe each member’s focus and surface reinforcements/contradictions — never scores or rankings.
6. **User Always Wins Over AI:** `User Insight` is never touched; user-edited card fields stay **Pinned**; `Understanding Corrections` trigger active weight calibration; and any decoded Latent Theme or Capture Coach adaptation can be renamed, merged, dismissed, or undone.

---

## 2. Entry Points & First-Time User Experience (FTUE)

- **Primary User (Worker Bee):** Installs the Chrome extension and signs in, or opens the full-tab dashboard directly.
- **Project Collaborator / Public Viewer:** Opens a `Private (Email Groups)` invite link or `Public` Project URL, signs in, sees a dismissible prompt to install the Chrome extension, and lands directly in the Project dashboard (`S2`).

### First 60 Seconds (Cold Start → First "Aha!" Moment)
1. **0–15s — Install & Guard-Bee Reassurance (`S1`):** Compact welcome card explains the deterministic privacy floor (**Incognito, Banking, Personal Email** excluded by default), **Intent-Aware Guard Bees** (fail-closed protection on sensitive pages), and on-device **Local Wisdom** distillation, with immediate **Capture On/Off** and **AI On/Off** toggles.
2. **15–40s — First In-Flow Bookmark with Comb Organizer (`S1`):** Opening `S1` on any research page shows the quiet **Wisdom Ribbon**, pre-attaches any highlight, pre-suggests the best-matching `Theme / Project / Task`, and lets the user add a `User Insight` and click **Save Bookmark** (`<1s` non-blocking acknowledgement).
3. **40–60s — Living Card & Local-Wisdom Trail Reveal (`S2` / `S3`):** Clicking **"Open in Dashboard"** reveals the `Bookmark Tile` streaming its validated Knowledge Card, an expandable trail where even unbookmarked visits carry **Local Wisdom** notes, and the user’s private **Understanding (`S6`)** and **Wisdom Trace (`S8`)** tabs beginning to populate.

---

## 3. Information Architecture & Surface Map (`S1`–`S8`)

| Surface ID | Name | Purpose | Reached From | Leads To | PDP Pillar Ref |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `S1` | **Extension Capture, Wisdom Ribbon & Quick-Bookmark Popover** | Live Capture, Guard-Bee (`Capturing` / `Paused` / `Excluded` / `Ask Once`), and AI status pills; single-line **Wisdom Ribbon** (Objective + Emerging Latent Theme); **Comb Organizer** pre-filled `Theme / Project / Task`; `User Insight` & smart visibility toggle | Chrome toolbar icon, shortcut, or right-click highlight | `S2`, `S3`, `S5` | Pillars 1, 2, 3, 5 |
| `S2` | **Full-Tab Project Dashboard ("The Hive")** | Left rail (`Themes` → `Projects` + quick views), Project title paired with direct **Catch Up** button, **Refresh Understanding** button (quiet Selective Synergy pill), and 4 Project tabs: **Catch-Up Brief \| Cards \| Understanding \| Wisdom Trace**. Renders Airtable-style Living Knowledge Card tiles | `S1` ("Open Dashboard"), direct URL, or invite link | `S3`, `S4`, `S5`, `S6`, `S7`, `S8` | Pillars 3, 4, 7 |
| `S3` | **Card Detail, Living Card & Local-Wisdom Trail Drawer** | Slide-over sheet for one bookmark: editable `User Insight`, Knowledge Card (**Page Part** vs. **Personal Part** with inline edit/`Pinned` badges + Regenerate), and the `±5` + **Click-Linked / Discovery Journey** trail where each event displays its distilled **Local Wisdom** packet & attention badge | Clicking any tile or trail in `S2`, or a linked card in `S6`/`S7`/`S8` | `S2`/`S6`/`S7`/`S8`, external URL | Pillars 1, 2, 4 |
| `S4` | **Project Sharing, Roles & Access Modal** | Admin control center for `Personal` / `Private (Email Groups)` / `Public`, share links, email invites, Admin promotion/demotion, and downgrade confirmation | "Share & Members" in `S2` header | `S2` | Pillar 3 |
| `S5` | **Guard-Bee Privacy & Capture Coach Settings** | Master **Capture** & **AI** toggles, deterministic + **Intent-Aware Guard-Bee** rules, custom excluded domains, unbookmarked Local Wisdom retention window (default 30 days), daily AI quota meter, and reversible weekly **Capture Coach** reflection | Gear icon in `S1` or Settings in `S2` rail | `S2` | Pillars 1, 8 |
| `S6` | **Private Understanding Tab** *(Pecha Folio)* | Strictly private plain-words narrative relative to Project goal (*Solid Grasp*, *Partial View*, *Not Yet Explored*) with inline **Confirm / Rewrite / Dispute** controls powered by the **Understanding Calibration Agent** | **Understanding** tab in `S2` (hidden for `Public` non-members) | `S3` (supporting cards) | Pillars 6, 8 |
| `S7` | **Project Catch-Up Brief** *(The Waggle Dance)* | Powered by the **Queen Bee Synthesis Agent**: streams calm agent step progress → **Collective Understanding** (with Reinforcements & Contradictions), unranked **Where Each Member Stands**, **Your Position & Gaps**, and clickable **Suggested Reading Path** | **Catch Up** button near `S2` title or **Catch-Up Brief** tab | `S3` (Reading Path cards) | Pillars 6, 8 |
| `S8` | **Wisdom Trace Tab** *(Private — Declared Paths & Unspoken Ragas)* | Strictly private dual view: **Objective Trace** timeline (showing alignment + neutral detour notes) and **Wisdom Theme Constellation** (declared + decoded **Latent Wisdom Themes** with `Emerging` / `Deepening` / `Bridging` / `Dormant` season pills, optional **"Pin a guiding question"**, and **Confirm / Rename / Merge / Dismiss / Promote to New Hive** controls) | **Wisdom Trace** tab in `S2` (hidden for `Public` non-members) | `S3` (evidence cards), `S2` (newly promoted Project hive) | Pillars 5, 8 |

### Navigation Model

```mermaid
flowchart LR
    S1["S1 Extension Popover + Wisdom Ribbon"] -->|"Open Dashboard"| S2["S2 Project Dashboard - Cards Tab"]
    S1 -->|"Settings"| S5["S5 Guard-Bee Settings + Capture Coach"]
    S2 -->|"Catch Up btn or tab"| S7["S7 Project Catch-Up Brief - Queen Bee Agent"]
    S2 -->|"Understanding tab"| S6["S6 Private Understanding Tab + Calibration"]
    S2 -->|"Wisdom Trace tab"| S8["S8 Private Wisdom Trace - Objectives + Latent Themes"]
    S2 -->|"Click tile or trail"| S3["S3 Card Detail + Local-Wisdom Trail Drawer"]
    S2 -->|"Share & Members"| S4["S4 Share & Roles Modal"]
    S6 & S7 & S8 -->|"Click evidence / reading path card"| S3
    S2 -->|"Settings"| S5
```

- **Project Header Tab Order (`S2`):** Strictly **`Catch-Up Brief` | `Cards` | `Understanding` | `Wisdom Trace`** (`Understanding` and `Wisdom Trace` carry subtle lock icons and are hidden for non-member `Public` visitors). A prominent **Catch Up** button sits directly beside the Project title when viewing **Cards**.

---

## 4. Core User Journeys (Step-by-Step)

### Journey 1: Agentic Capture, Local Wisdom Distillation & Intent-Aware Guard Bees (PDP Pillar 1)
1. **User** browses across research tabs, dwelling on dense sections, highlighting a key claim, and clicking an outbound citation → **Chrome Extension (Worker Bee)** groups the tabs by research intent, adapts reading depth to the page and user pace locally, drops 2-second bounces, and distills a compact **Local Wisdom** packet on *every* permitted visit using the **Three Winds** (*synced Honey digest + emergent trail concepts + current page*).
2. **User** opens an unlisted hospital portal or private HR document → **Intent-Aware Guard Bees** detect sensitive signals locally, **fail closed** (recording nothing), and show a quiet status badge in `S1` (*"Guard Bees paused this page — Capture anyway?"*).
3. **User** visits `S5` at week’s end → **Capture Coach** shows *"Guard Bees shielded 41 pages · Deep-read cadence tuned · 30-day Local Wisdom retention active"* with one-click Undo on any adaptation.

### Journey 2: Comb Organizer & Fast In-Flow Bookmarking (PDP Pillars 1, 2 & 3)
1. **User** opens `S1` (via icon, shortcut, or right-clicking a highlight) on a useful page → sees the single-line **Wisdom Ribbon** (*"Objective: Strong · Latent Theme: Emerging"*), pre-filled highlight, and **Comb Organizer**’s suggested real `Theme / Project / Task` with smart default visibility (`Project-level` on shared hives, `Private` on `Personal`).
2. **User** types a short `User Insight` and clicks **Save Bookmark** → saved immediately (`<1s`), while the Living Knowledge Card streams in cleanly in the background.

### Journey 3: Selective Synergy Refresh, Pinned Edits & Local-Wisdom Trails (PDP Pillars 2 & 4)
1. **User** returns to `S2` after more foraging (or clicks **Refresh Understanding**) → **Selective Synergy Agent** inspects the newly arrived Local Wisdom, identifies the **2–4 affected cards** (skipping untouched cards), checks `Pinned` fields, and updates only those cards’ `Personal Part` and cross-card connections while displaying a quiet status pill.
2. **User** opens a card in `S3`, edits a takeaway (automatically **Pinned**), and expands the trail → sees `±5` events + **Click-Linked / Discovery Journey** pages, each displaying its distilled **Local Wisdom** note (even for unbookmarked pages!).

### Journey 4: Exploring & Curating the Wisdom Trace (`S8`) (PDP Pillar 5)
1. **User** opens the private **Wisdom Trace** tab (`S8`) → sees the **"Private to you"** banner and two panels:
   - **Objective Trace:** Timeline of how recent Local Wisdom fed the Project objective, with neutral notes on detours.
   - **Wisdom Theme Constellation:** Declared themes alongside newly decoded **Latent Wisdom Themes** (decoded from both browsing activity and `User Insights` in bookmarks — e.g., an everyday curiosity emerging across 2 Projects and 1 unbookmarked detour).
2. **User** clicks **Rename**, **Confirm**, **Merge**, **Dismiss**, or **Promote to New Hive** (creating a new `Personal` Project seeded with that theme’s goal), or clicks **"Pin a guiding question"** → changes save immediately and guide future tracing.

### Journey 5: Private Understanding Tab & Active Calibration (`S6`) (PDP Pillar 6)
1. **User** opens **Understanding (`S6`)** → reads plain-words *Solid Grasp*, *Partial View*, and *Not Yet Explored* statements with clickable supporting card links.
2. **User** clicks **Dispute** or **Rewrite** on a statement → **Understanding Calibration Agent** runs a bounded tool loop (`get_supporting_cards` → `update_concept_weight` → `rewrite_statement`), shows calm inline calibration progress, marks the statement **User-corrected**, and aligns unpinned takeaways while never touching `Pinned` fields or `User Insight`.

### Journey 6: Queen Bee Catch-Up Brief & Reading Path (`S7`) (PDP Pillar 6)
1. **User** clicks **Catch Up** next to the Project title (or opens the **Catch-Up Brief** tab) → **Queen Bee Synthesis Agent** runs its bounded `code5.py`-style tool loop (`list_project_concepts` → `search_shared_cards` → `read_card_and_trail` → `detect_claim_conflicts`), streaming calm human step labels in `S7` (while logging full `Iteration / LLM / Tool` traces to the Python console!).
2. **S7** reveals **Collective Understanding** (including a **Reinforcements & Contradictions** callout where teammates’ findings converge or differ), equal-weight unranked **Where Each Member Stands** cards, **Your Position & Gaps**, and a clickable **Suggested Reading Path** opening teammate cards in `S3`.

### Journey 7 & 8: Project Sharing, Admin Roles (`S4`) & Read-Only Public Viewing (PDP Pillar 3)
- Identical strict governance: Admins switch `Personal` / `Email Groups` / `Public` (with downgrade confirmation), invite/promote members; `Public` signed-in non-member visitors browse `Project-level` cards and read **Collective Understanding** + **Where Each Member Stands** read-only in `S7` (`S6` Understanding Tab, `S8` Wisdom Trace, and write controls stay hidden).

---

## 5. State & Edge-Case Matrix (`S1`–`S8`)

| Surface | Empty State | Loading / Agent Streaming | Partial / Degraded | Error / Recovery | Destructive / Irreversible |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`S1` Extension Popover** | No hives yet: inline `Theme`/`Project` creator | `<1s` save ack; quiet Comb Organizer suggestion shimmer | Guard-Bee uncertain page: **fails closed** with *"Capture anyway?"*; AI `Off`: saves bookmark without AI | Offline/save failure keeps typed `User Insight` intact + **Retry Save** | Capture & AI toggles are instant and reversible |
| **`S2` Dashboard (Cards)** | Empty hive onboarding card with shortcut hint | Skeleton grid; live streaming shimmer on new cards; quiet header pill during **Selective Synergy** refresh | AI `Off`: shows `User Insight` + **"Generate Card"** button | Validation/503 retries run silently; if exhausted, shows **"Couldn't generate — Retry"** keeping bookmark & last-good card | Delete own card shows **8-second Undo** toast |
| **`S3` Detail & Local-Wisdom Trail** | Fewer than 5 events: shows available + *"Start/end of captured session"* | Skeleton rows for pagination; shimmer on Regenerate | Edited AI fields show **Pinned** badge and stay untouched during Selective Synergy refreshes | Failed "Browse earlier/later" or Regenerate preserves loaded events & last-good card + inline **Retry** | Unpinning or reverting insight supports single-step undo while drawer is open |
| **`S4` Share & Members** | `Personal` explainer card | Inline spinner on invite/role/visibility change | Non-Admin sees read-only member list | Invalid email highlights only that address | Downgrading shared hive → `Personal` warns how many members lose access and requires confirmation |
| **`S5` Privacy & Capture Coach** | No custom exclusions: lists built-in Guard Bees + input | Instant toggle feedback | Daily AI quota reached: *"Bookmarking works normally; AI resumes tomorrow"* | Invalid domain format shows inline example | Disabling Capture/AI or undoing a Capture Coach adaptation never deletes saved cards |
| **`S6` Understanding Tab** | No cards yet: explains narrative appears after first save | Calm calibration / streaming shimmer (*"Retuning concept weights…"*) | AI `Off`: shows last valid narrative + *"AI paused"* note | Failure preserves last valid narrative + **Retry** | Clearing a correction offers quick Undo toast |
| **`S7` Catch-Up Brief** | `Personal` or 0 `Project-level` cards: explains Queen needs shared cards | Progressive agent step labels (*"Iteration 2/5: Reading Maya's card…"*) — never raw JSON | `Public` visitor sees read-only Collective + Member Standings (no personal gaps) | Exhausted retries / max iterations reached preserves last valid brief + **Retry** | Refreshing replaces view only after new payload passes validation |
| **`S8` Wisdom Trace** | Not enough foraging yet: explains Latent Themes emerge across sessions + optional **"Pin a guiding question"** | Batched decoding shimmer (*"Checking unmapped Local Wisdom clusters…"*) | Objective Trace shown even before first Latent Theme emerges | Failure keeps last valid trace + **Retry** | Dismissing or merging a Latent Theme shows **8-second Undo** toast |

---

## 6. Agent Execution & Console Observability Spec (`code5.py` Pattern)

Every backend agent in the Python AI engine (`Queen Bee Synthesis`, `Selective Synergy`, `Wisdom Tracer`, `Comb Organizer`, `Understanding Calibration`) executes via a shared bounded loop modeled directly on `session3/code5.py`:

- **Working Memory & Bounded Loop:** Maintains a `messages` history (`user`, `assistant`, `tool`) capped at `max_iterations` (default `5` for Queen Bee, `3` for lightweight agents).
- **Tool Registry & Code-Enforced Privacy:** Every tool is a plain, independently testable Python function returning JSON strings (errors returned as `{"error": ...}` data, never crashes). Read tools enforce `visibility == "project_level"` and Guard-Bee domain checks **in Python code** before returning anything to the LLM.
- **Mandatory Console Iteration Logging:** On every agent run, the Python AI engine emits clear, structured console logs marking each iteration:
  ```text
  ============================================================
  [Agent: queen_bee_synthesis] Project: proj-hive-synthesis
  ============================================================
  --- Iteration 1/5 ---
  LLM Response: {"tool_name": "list_project_concepts", "tool_arguments": {"project_id": "proj-hive-synthesis"}}
  Calling tool: list_project_concepts({'project_id': 'proj-hive-synthesis'})
  Tool Result: {"concepts": ["Attention Pruning", "768d Matryoshka", "MV3 Partitioning"], "shared_card_count": 4}
  --- Iteration 2/5 ---
  LLM Response: {"tool_name": "read_card_and_trail", "tool_arguments": {"bookmark_id": "bm-maya-embeddings"}}
  Calling tool: read_card_and_trail({'bookmark_id': 'bm-maya-embeddings'})
  Tool Result: {"title": "Matryoshka Representation Learning...", "claims": [...]}
  --- Iteration 3/5 ---
  LLM Response: {"answer": {...validated ProjectCatchUpBrief JSON...}}
  [Agent: queen_bee_synthesis] Completed cleanly in 3 iterations.
  ```
- **UI Mapping:** While the console receives the full raw trace above, the web dashboard (`S2`, `S6`, `S7`, `S8`) receives only sanitized `AiStreamEvent` progress labels over NDJSON (`aria-live="polite"`) and renders the final payload **only after Pydantic validation passes**.

---

## 7. PDP-to-UEP Traceability Check

| PDP Capability | Covered By (UEP Surface & Journey) | Verified? |
| :--- | :--- | :---: |
| **Pillar 1:** Local Wisdom Distiller (Three Winds, 30-day local retention), Intent-Aware Guard Bees (fail closed), Session Segmenter, Adaptive Attention, Journey Tracer, Noise Curator & Capture Coach | `S1`, `S3`, `S5` · Journeys 1, 2, 3 | [x] |
| **Pillar 2:** `<10s` non-blocking bookmarking, `User Insight`, `±5` + Click-Linked Local-Wisdom trail, Comb Organizer suggestions | `S1`, `S2`, `S3` · Journeys 2 & 3 | [x] |
| **Pillar 3:** `Theme` / `Project` / `Task`, two-tier visibility, Admin & Member roles, `Public` read-only viewing | `S1`, `S2`, `S4` · Journeys 2, 7, 8 | [x] |
| **Pillar 4:** Living Knowledge Cards (Page + Personal), live streaming, `Pinned` edits, Selective Synergy Agent | `S2`, `S3` · Journeys 2 & 3 | [x] |
| **Pillar 5:** Wisdom Tracer (Objective Trace + Latent Wisdom Themes / Unspoken Ragas, seasons, `S1` Wisdom Ribbon, `S8` Wisdom Trace view) | `S1`, `S8`, `S3` · Journeys 2 & 4 | [x] |
| **Pillar 6:** Private Understanding Tab + Calibration Agent; Queen Bee Synthesis Agent (reinforcements/contradictions, unranked standings) | `S6`, `S7`, `S3` · Journeys 5 & 6 | [x] |
| **Pillar 7:** Full-tab dashboard with **Catch Up** button + 4 tabs (`Catch-Up Brief \| Cards \| Understanding \| Wisdom Trace`) | `S2`–`S8` · Journeys 3–8 | [x] |
| **Pillar 8 & Five Vows:** `code5.py` bounded Python agent loops, per-iteration console logging, tool-enforced privacy, validated streaming JSON, ₹0 prototype, no OpenRouter | Section 5 & Section 6 | [x] |

---

## Sign-Off Gate

- [x] Can I walk through all 8 surfaces (`S1`–`S8`) and journeys without ambiguity?
- [x] Does the separation between calm UI progress and full `code5.py`-style console iteration logging match my expectations?
- [x] Ready to create `assignment3/UI_GUIDELINES.md` and `assignment3/PROJECT_PLAN.md`
