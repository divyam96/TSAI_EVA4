# QueinB — User Experience Plan (UEP)

> **Purpose:** Translate `PDP.md` into a clear, end-to-end blueprint of how users experience QueinB — every surface, journey, state, and piece of feedback — before defining visual tokens (`UI_GUIDELINES.md`) or implementation modules.

- **Upstream Source:** [`PDP.md`](./PDP.md) *(Status: `APPROVED` — every surface and flow here traces directly to a PDP pillar)*
- **Rule:** Focus on user perception, surfaces, flows, states, and feedback — not implementation frameworks or databases.
- **Status:** `APPROVED` *(Section 8 UX clarifications integrated and signed off)*

---

## 1. Experience Principles & Feel

### Experience Tenets
1. **Zero-Friction Foraging & In-Flow Capture:** Saving a bookmark with a `User Insight` and `Theme / Project / Task` tags completes in under 10 seconds without pulling the user out of their active tab. Background capture, AI Knowledge Card streaming, and batched project refreshes never interrupt reading.
2. **Privacy-First & Transparent (Guard Bees):** Users can see at a glance whether **Capture** and **AI Processing** are `On`, `Off`, or `Excluded` on the current site. Raw scroll/cursor attention never leaves the browser. New Projects default to `Personal`, `Private` cards stay private, and `Understanding Tabs` are strictly private to their owner.
3. **Scannable First, Living & Deep on Demand:** Bookmark tiles stay calm and scannable — surfacing the `User Insight` and AI Summary upfront — while streaming updates smoothly and keeping the full Knowledge Card, `±5` trail, and click-linked pages collapsed until expanded.
4. **The Queen Serves, Never Watches:** `QueinB Intelligence` surfaces `Collective Understanding` and where each member stands in the `Project Catch-Up Brief` to help teammates learn from one another — never to score, rank, or surveil workers.
5. **User Always Wins Over AI:** `User Insight` is never touched by AI. Any Knowledge Card field the creator edits is **pinned** so later project-wide refreshes never overwrite it. Corrections on the `Understanding Tab` always override AI assumptions in future updates.
6. **Clean Data, Resilient Recovery:** No broken or half-parsed AI output is ever shown. Validation, auto-correction retries, and transient busy waits happen gracefully; if AI still fails, the bookmark and the last good version of the card remain intact with a clear **Retry** action.

### Tone & Interaction Personality
- **Calm editorial clarity with subtle hive warmth:** Clean, uncluttered workspace inspired by Notion, Google Workspace, and Airtable Cards, with quiet visual cues for the hive metaphor (a subtle nectar/honey accent for AI-synthesized insights, unmistakable shield cues for privacy guard bees) — never gimmicky or noisy.
- **Progressive, non-blocking feedback:** Inline streaming states, quiet status pills, keyboard-friendly flows, and undo toasts instead of disruptive blocking modals.

---

## 2. Entry Points & First-Time User Experience (FTUE)

### How a User Arrives
- **Goal-Oriented Browser (Primary / Worker Bee):** Installs the Chrome extension and signs in, or opens the dashboard directly.
- **Project Collaborator / Catch-Up Seeker:** Clicks a `Private (Email Groups)` invite link or `Public` Project URL, signs in, and lands in the shared Project dashboard (`S2`). On sign-in, a dismissible prompt invites them to install the Chrome extension so their own foraging can feed the hive. Shared Projects automatically appear in their `S1` extension tagger.

### First 60 Seconds (Cold Start → First "Aha!" Moment)
1. **0–15s — Install & Guard-Bee Reassurance:** Extension opens a compact welcome card explaining continuous capture, section attention, and on-device pruning (raw scroll/cursor data stays on the device; **Incognito, Banking, and Personal Email** are excluded by default). Displays immediate **Capture On/Off** and **AI Processing On/Off** switches + Sign In.
2. **15–40s — First In-Flow Bookmark (`S1`):** On any normal webpage, clicking the QueinB icon (or pressing the shortcut) opens `S1` pre-filled with the page title/URL and any highlighted snippet. The user jots a quick `User Insight`, picks or inline-creates a `Theme` + `Project` (`Personal` by default), and clicks **Save Bookmark**.
3. **40–60s — Live Knowledge Card Reveal (`S2`):** A non-blocking confirmation offers **"Open in Dashboard"** (`S2`). There, the user watches their first **AI Knowledge Card** stream in live next to their `User Insight`, sees the 1-line **AI Trail Summary** (expandable to `±5` + click-linked pages in `S3`), and notices their private **Understanding Tab** (`S6`) begin to form.

### Returning User Experience
- Passive capture runs silently with a subtle toolbar indicator (active / paused / excluded).
- Opening `S1` pre-selects the user's most recently used `Theme` and `Project`.
- Opening `S2` resumes the last viewed Project, shows any newly saved cards and quiet project-wide refresh timestamps, and highlights when the `Project Catch-Up Brief` (`S7`) has new team insights available.

---

## 3. Information Architecture & Surface Map

| Surface ID | Name | Purpose | Reached From | Leads To | PDP Pillar Ref |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `S1` | **Extension Capture & Quick-Bookmark Popover** | Shows live Capture (`On`/`Off`/`Excluded`/`Incognito`) and AI (`On`/`Off`) status pills, one-click domain exclusion, and fast in-flow bookmarking with `User Insight`, `Theme / Project / Task`, and `Private` vs `Project-level` toggle | Chrome toolbar icon, keyboard shortcut, or right-click page/highlight menu | `S2` (Open Dashboard), `S3` (Open saved card), `S5` (Settings) | Pillars 1, 2, 3 |
| `S2` | **Full-Tab Project Dashboard ("The Hive")** | Primary workspace with left rail (`Themes` → `Projects`), a prominent **Catch Up** button next to the Project title, and Project tabs (**Catch-Up Brief**, **Cards**, **Understanding**). Displays Airtable-Card-style `Bookmark Tiles` with link, `User Insight`, live-streaming AI Summary, "AI-drafted" + "Last updated" metadata, and collapsed 1-line AI Trail Summary | `S1` ("Open Dashboard"), browser bookmark/tab, or shared Project invite link | `S3` (Card Detail), `S4` (Share & Members), `S5` (Settings), `S6` (Understanding Tab), `S7` (Catch-Up Brief) | Pillars 3, 4, 6 |
| `S3` | **Card Detail, Knowledge Card & Extended Trail Drawer** | Slide-over detail view for a single bookmark: editable `User Insight`, full Knowledge Card (**Page Part**: Summary & Key Claims; **Personal Part**: Takeaways, Concepts, Reading Depth, Connections) with inline edit/pinning and Regenerate, plus the expandable `±5` trail with 1-line AI summaries, **Click-Linked Pages**, and "Browse earlier/later" | Clicking any card or "Expand trail" in `S2`, clicking a card in `S7`'s Reading Path, or "Open Card" from `S1` toast | `S2` / `S7` (close drawer), external source URL (new tab) | Pillars 2, 4, 7 |
| `S4` | **Project Sharing, Roles & Access Modal** | `Project Admin` control center to switch Project visibility (`Personal`, `Private [Email Groups]`, `Public`), invite/remove members, promote/demote Admins, and copy share links | "Share & Members" button in `S2` Project header (Admin controls; read-only roster for non-Admins) | `S2` | Pillar 3 |
| `S5` | **Capture, AI & Privacy Settings** | Master **Capture On/Off** and **AI Processing On/Off** toggles, built-in guard-bee exclusions (Incognito, Banking, Personal Email), custom excluded domains list, on-device pruning transparency note, prototype free-tier privacy notice, and daily AI quota indicator | Gear icon in `S1` or Settings link in `S2` left rail | `S2` | Pillars 1, 7 |
| `S6` | **Understanding Tab** *(Private, per-user, per-project)* | Plain-words narrative of what the user has understood so far relative to the project goal (solid grasp, partial view, unexplored areas), with inline **Understanding Correction** controls (Confirm, Dispute, Rewrite) that persist across future updates | **Understanding** tab in `S2` Project header (visible only to the signed-in user for their own view) | `S2` (Cards tab), `S3` (linked cards referenced in the narrative) | Pillars 5, 7 |
| `S7` | **Project Catch-Up Brief** *(Shared Project tab — "The Waggle Dance")* | Streams the team's **Collective Understanding** ("honey"), **Where Each Member Stands** (descriptive, never ranked), **Your Position & Gaps**, and a clickable **Suggested Reading Path** of teammates' `Project-level` cards | **Catch Up** button next to Project title in `S2` or **Catch-Up Brief** tab in `S2` Project header | `S3` (clicking any card in the Reading Path), `S2` (Cards tab) | Pillars 5, 7 |

### Navigation Model

```mermaid
flowchart LR
    S1["S1 Extension Popover"] -->|"Open Dashboard"| S2["S2 Project Dashboard - Cards Tab"]
    S1 -->|"Settings"| S5["S5 Capture, AI and Privacy Settings"]
    S2 -->|"Click card or trail"| S3["S3 Card Detail and Trail Drawer"]
    S2 -->|"Share and Members"| S4["S4 Share and Roles Modal"]
    S2 -->|"Understanding tab"| S6["S6 Private Understanding Tab"]
    S2 -->|"Catch-Up Brief tab"| S7["S7 Project Catch-Up Brief"]
    S7 -->|"Click Reading Path card"| S3
    S6 -->|"Click referenced card"| S3
    S2 -->|"Settings"| S5
```

- **In-Browser (`S1`):** Single-level floating popover anchored to the toolbar; never navigates away from the active reading tab unless the user clicks **Open Dashboard (`S2`)**.
- **Full-Tab Dashboard (`S2`):** Two-pane layout:
    - **Left Navigation Rail:** Quick views (`All My Bookmarks`, `Private Only`), collapsible `Themes` → `Projects` tree (with `Personal` / `Email Group` / `Public` badges and `+ New Theme / Project`), and `Settings (S5)`.
    - **Main Canvas:** Breadcrumb (`Theme > Project`), Project title paired with a direct **Catch Up** button (when viewing cards), Project-level mode tabs ordered **Catch-Up Brief** | **Cards** | **Understanding**, quiet **Refresh Understanding** button + background refresh status pill, Admin **Share & Members (`S4`)** button, Task & visibility filters (`All Visible` / `Private` / `Project-level`), and the responsive card grid.
    - **Overlays (`S3`, `S4`):** Slide-over drawer and modal keep the user anchored in their current tab without losing scroll position.

---

## 4. Core User Journeys (Step-by-Step)

### Journey 1: Continuous Capture, Section Attention, Click-Links & Privacy (PDP Pillar 1)
- **Actor:** Goal-Oriented Browser (Worker Bee)
- **Trigger:** User browses across web pages during a research session.
- **Preconditions:** Extension installed; Capture toggle is `On`.
- **Happy Path:**
    1. **User:** Reads a non-excluded page — lingers on two sections, highlights a paragraph, skims the rest, and clicks an outbound link to a related paper → **QueinB:** Silently records a `Browsing Event` for the site and continuous time interval, classifies section engagement (**Deep Read**, **Skimmed**, **Skipped**) locally on the device, and records a **Click-Link** between the first page and the clicked page. Toolbar icon shows a subtle active dot.
    2. **User:** Opens an incognito window, a banking site, personal email, or a custom-excluded domain → **QueinB:** Guard bees block capture completely — nothing is recorded or sent. Opening `S1` shows `Not Capturing (Excluded / Incognito)`.
    3. **User:** Toggles **Capture Off** or **AI Processing Off** in `S1` or `S5` → **QueinB:** Immediately pauses recording (or halts cloud AI calls while keeping local bookmarking active) and updates the status pill.
- **Exit / Success State:** Rich attention and click-link context is captured silently only on permitted pages; raw scroll/cursor telemetry never leaves the browser.
- **Shortcut:** One-click **"Exclude this domain"** inside `S1` adds the current site to custom exclusions immediately.

### Journey 2: Fast In-Flow Bookmarking & Live-Streaming Knowledge Card (PDP Pillars 2, 3, 4 & 7)
- **Actor:** Goal-Oriented Browser
- **Trigger:** User finds a valuable page (or highlights a passage) and saves it mid-flow.
- **Preconditions:** User is signed in on a non-excluded webpage.
- **Happy Path:**
    1. **User:** Clicks the QueinB icon (or presses shortcut / right-clicks highlighted text → *"Save to QueinB"*) → **QueinB:** Opens `S1` pre-filled with title, URL, highlighted quote (if any), and last-used `Theme` / `Project`.
    2. **User:** Types a short `User Insight`, confirms or inline-creates `Theme`, `Project`, and optional `Task`, and confirms visibility (`Project-level` default on shared Projects; `Private` default on `Personal` Projects) → **QueinB:** Validates `Theme` + `Project` inline.
    3. **User:** Clicks **Save Bookmark** → **QueinB:** Saves the bookmark immediately (<1s acknowledgement) so the user keeps reading uninterrupted. In the background, the browser runs **Attention-Weighted Context Pruning** on-device, attaches the `-5` preceding events + click-linked pages (linking `+5` events as browsing continues), and invokes the streaming JSON AI pipeline.
    4. **User:** Clicks **"Open Card in Dashboard"** (or visits `S2` later) → **QueinB:** Displays the `Bookmark Tile` with the user's `User Insight` already visible while the **AI Knowledge Card** streams in progressively and settles once JSON validation passes, labeled **AI-drafted**.
- **Exit / Success State:** Bookmark is saved instantly; Knowledge Card streams in cleanly without ever blocking browsing or touching `User Insight`.

### Journey 3: Living Cards, Project-Wide Refresh, Pinned Edits & Expanding the Trail (PDP Pillars 2, 4, 6 & 7)
- **Actor:** Goal-Oriented Browser or Project Collaborator
- **Trigger:** User revisits a Project in `S2` after additional browsing, edits a card, or inspects a trail.
- **Preconditions:** Project has one or more saved bookmarks.
- **Happy Path:**
    1. **User:** Continues browsing related pages (or click-linked pages) and later opens the Project in `S2` → **QueinB:** Runs a batched **Project-Wide Card Refresh** in the background (indicated by a quiet *"Refreshing project understanding…"* pill in the header). Only the **Personal Part** of the user's cards updates together for consistency (takeaways, concepts, reading depth, connections); the **Page Part** is reused without duplicate work, and each updated card shows a fresh **"Last updated"** timestamp.
    2. **User:** Opens a card in `S3`, edits a `Personal Takeaway` or `User Insight`, and saves → **QueinB:** Saves optimistically and marks the edited AI field as **Pinned** so future refreshes never overwrite it.
    3. **User:** Clicks **Expand trail** on a card in `S2` (or scrolls to the trail in `S3`) → **QueinB:** Reveals the `±5` surrounding `Browsing Events` (each with a 1-line **AI Trail Summary** and attention badge) plus any **Click-Linked Pages** outside the `±5` window, with **"Browse earlier / later"** controls.
- **Exit / Success State:** Cards stay alive and mutually consistent as research evolves, user edits are strictly protected, and surrounding context is one click away.

### Journey 4: Reviewing & Correcting Your Private Understanding Tab (PDP Pillar 5)
- **Actor:** Goal-Oriented Browser / Project Member
- **Trigger:** User wants to check what QueinB thinks they understand in a Project, or correct a misunderstanding.
- **Preconditions:** User has at least one Knowledge Card in the Project and AI Processing is `On`.
- **Happy Path:**
    1. **User:** Clicks the **Understanding** tab (`S6`) in the `S2` Project header → **QueinB:** Displays a clear **"Private to you"** banner and presents a plain-words narrative of the user's understanding relative to the Project goal (*Solid grasp*, *Partial view*, *Not yet explored*), with clickable links back to the supporting cards (`S3`).
    2. **User:** Spots an inaccurate statement (e.g., *"Partial view of vector indexing"* when they know it well) and clicks **Rewrite** (or **Confirm ✓** / **Dispute ✗**) → **QueinB:** Saves the **Understanding Correction** inline, visibly marks the statement as **User-corrected**, and includes this correction in all future AI updates for that user so the Understanding Tab adapts over time.
- **Exit / Success State:** User has an accurate, plain-English mirror of their own learning that respects their corrections and remains strictly private.

### Journey 5: Project Catch-Up Brief & Reading Path ("The Waggle Dance") (PDP Pillar 5)
- **Actor:** Catch-Up Seeker or Project Collaborator
- **Trigger:** A member joins a shared Project late, returns after a break, or wants to see where the team stands.
- **Preconditions:** Shared Project (`Private [Email Groups]` or `Public`) with at least one `Project-level` Knowledge Card.
- **Happy Path:**
    1. **User:** Clicks the **Catch Up** button next to the Project title (while viewing cards) or selects the **Catch-Up Brief** tab (`S7`) in the `S2` Project header → **QueinB:** Streams the Project Catch-Up Brief live (showing a privacy note: *"Built only from Project-level cards"*):
        - **Collective Understanding:** What the team understands as a whole.
        - **Where Each Member Stands:** Each contributor's focus area and recent understanding progress (descriptive, never ranked or scored).
        - **Your Position & Gaps:** How the viewer's understanding compares to the hive's collective understanding.
        - **Suggested Reading Path:** Ordered list of teammates' `Project-level` cards to read first.
    2. **User:** Clicks the first recommended card in the Reading Path → **QueinB:** Opens that teammate's card in `S3` (read-only) so the user can inspect the insight, Knowledge Card, and trail, or open the source link.
    3. **User:** Clicks **Refresh Brief** after new team cards arrive → **QueinB:** Streams an updated brief without losing the previous brief until the new JSON validates.
- **Exit / Success State:** Member grasps the team's collective state and knows exactly what to read next in under 2 minutes, with zero leakage of anyone's `Private` cards or `Understanding Tab` corrections.

### Journey 6: Project Sharing, Admin Promotion & Member Contributions (PDP Pillar 3)
- **Actor:** Project Admin & Added Member
- **Trigger:** Admin turns a `Personal` Project into a shared hive or updates roles.
- **Preconditions:** Project exists (defaults to `Personal`).
- **Happy Path:**
    1. **User (Admin):** Clicks **Share & Members** in `S2` → **QueinB:** Opens `S4` showing current visibility, member roster, and Admin controls.
    2. **User (Admin):** Switches visibility to `Private (Email Groups)` (adds collaborator emails) or `Public`, and optionally promotes a member to **Project Admin** → **QueinB:** Updates permissions immediately; `Project-level` cards become visible to the audience and feed `Collective Understanding`, while `Private` cards remain visible only to their creators.
    3. **User (Added Member):** Opens the shared Project in `S2` (automatically added to their rail and `S1` tagger) and saves a new bookmark → **QueinB:** Displays the member's card with edit/delete/pin controls only for that member; teammates' cards remain strictly read-only.
- **Exit / Success State:** Shared Project functions as a collaborative hive with strict per-card ownership and Admin governance.

### Journey 7: Read-Only Viewing of a Public Project (PDP Pillar 3)
- **Actor:** External / Non-Member Viewer
- **Trigger:** Viewer opens a shared `Public` Project URL.
- **Preconditions:** Project visibility is `Public`.
- **Happy Path:**
    1. **User:** Opens the `Public` Project link → **QueinB:** Prompts sign-in; after sign-in, shows a dismissible banner to install the Chrome extension and opens `S2` in read-only mode showing `Project-level` cards (`User Insight`, AI Knowledge Cards, expandable trails).
    2. **User:** Switches to the **Catch-Up Brief** tab (`S7`) → **QueinB:** Shows **Collective Understanding** and **Where Each Member Stands** read-only (hiding `S6` Understanding Tab and all Add/Edit/Delete/Share controls).
- **Exit / Success State:** Signed-in visitors can learn from public research safely without modifying anything and are invited to install the extension.

---

## 5. State & Edge-Case Matrix

| Surface | Empty State | Loading / Streaming | Partial / Degraded | Error / Recovery | Destructive / Irreversible |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`S1` Extension Popover** | No `Theme`/`Project` yet: inline creator right inside `S1` | Instant save acknowledgement (<1s); background save + AI generation continue if popover closes | Excluded/Incognito tab: status badge shows `Excluded` and warns before manual save; AI `Off`: saves bookmark without queuing AI | Offline or save failure keeps typed `User Insight` intact and shows **"Retry Save"** | Switching Capture or AI `Off` is instant and reversible; closing with unsaved typed text prompts only if text was entered |
| **`S2` Project Dashboard (Cards)** | Empty Project: friendly hive onboarding card explaining how to save the first bookmark from `S1` + shortcut hint | Skeleton grid while loading Project; newly saved card shows `User Insight` immediately + live streaming pulse for AI Summary; quiet header pill during batched project-wide refresh | Bookmark saved with AI `Off` or no `User Insight`: displays link, tags, and subtle **"Add insight"** / **"Generate card"** prompt for creator | Project fetch error keeps left rail intact with inline **Retry**. AI validation failure or model busy (503) retries automatically; if exhausted, card shows **"Couldn't generate — Retry"** while keeping bookmark & last good card | Deleting own Bookmark Card shows an 8-second **Undo** toast before permanent removal |
| **`S3` Card Detail & Trail** | Fewer than 5 prior/post events: shows available events + *"Start/end of captured session"* and *"No click-linked pages"* if none | Skeleton rows for trail pagination; live streaming state when creator clicks **Regenerate** | Edited AI fields show **Pinned** badge and stay untouched during Regenerate/Refresh unless explicitly unpinned | Failed "Browse earlier/later" preserves loaded events with inline **Retry**; failed Regenerate keeps previous valid Knowledge Card intact | Unpinning an edited AI field or reverting `User Insight` offers a single-step undo while drawer is open |
| **`S4` Share & Members Modal** | `Personal` Project: clear 3-option explainer (`Personal` vs `Private [Email Groups]` vs `Public`) | Inline spinner on invite, role change, or visibility switch | Non-Admin sees read-only member list (no invite/promote controls) | Invalid email highlights only the offending address without clearing others | Downgrading from `Public` / `Email Groups` to `Personal` warns how many members lose access and requires confirmation |
| **`S5` Capture, AI & Privacy Settings** | No custom excluded domains: lists built-in guard-bee protections + domain input | Instant toggle feedback for Capture and AI switches | Daily free-tier AI quota reached: shows reset window + *"Bookmarking still works normally; AI resumes tomorrow"* | Invalid domain format shows inline example (`e.g., intranet.company.com`) | Disabling Capture or AI never deletes existing bookmarks, cards, or Understanding Tabs |
| **`S6` Understanding Tab (Private)** | No Knowledge Cards in Project yet: explains that your Understanding Tab appears after your first saved bookmark | Streams updated narrative progressively after a project card refresh, never showing raw JSON | AI `Off`: shows last generated narrative with *"AI paused — turn on to refresh"* banner | Validation or API failure preserves the last valid narrative and shows **"Couldn't refresh — Retry"** | Clearing a saved **Understanding Correction** asks for quick inline confirmation or offers Undo toast |
| **`S7` Project Catch-Up Brief** | `Personal` Project or zero `Project-level` cards: explains that the Queen needs `Project-level` cards from members to build Collective Understanding | Streams brief sections live (Collective → Members → Your Position → Reading Path) only as validated content arrives | Single-member shared Project: shows Collective Understanding without teammate comparison; `Public` non-member viewer sees read-only Collective + Member sections | API busy / validation error after auto-retries keeps last valid brief visible with **"Couldn't refresh brief — Retry"** | Refreshing the brief replaces the view only after the new payload validates cleanly |

---

## 6. Interaction, Feedback & Responsiveness Specs

- **Latency & Streaming Behavior:**
    - **Optimistic UI (<100ms):** Capture/AI toggles, `User Insight` edits, visibility switches (`Private` ↔ `Project-level`), pinning/editing card fields, Understanding Corrections, and card deletion (with 8s Undo toast).
    - **Live Progressive Streaming:** Knowledge Cards (`S2`/`S3`), Understanding Tab (`S6`), and Project Catch-Up Brief (`S7`) show a calm streaming indicator and reveal clean human-readable sections as validated JSON arrives — raw JSON syntax, validation errors, and self-correction retries are never exposed to the user.
    - **Batched Background Refreshes:** Project-wide card refreshes run asynchronously after a browsing session settles, signaled by a non-blocking status pill in `S2` so the user is never interrupted.
- **Feedback Channels:**
    - Persistent Chrome toolbar dot + `S1` status pills (`Capturing`, `Paused`, `Excluded`, `Incognito`, `AI On/Off`).
    - Clear card metadata badges: **AI-drafted**, **Pinned** (on user-edited AI fields), **Last updated**, **Private** / **Project-level**, and **Read-only** (on teammates' cards).
    - Bottom-corner toasts in `S2` for save, edit, visibility change, correction saved, and undoable delete.
    - Inline validation for `Theme`/`Project` creation, domain exclusions, and email invites.
- **Device / Viewport & Input Targets:**
    - `S1` Popover: compact desktop browser width (~380–420px), full keyboard Tab/Enter flow.
    - `S2` Dashboard: desktop/laptop viewports (`1–3` responsive card columns), collapsible left rail on narrower windows, comfortable reading measure (~680–760px max line width) inside `S6` (Understanding Tab) and `S7` (Catch-Up Brief).
- **Accessibility Baseline:**
    - Full keyboard navigation across `S1`, `S2` tabs/cards, `S3`/`S4` overlays, and `S6` correction buttons (`Esc` closes drawers/modals; visible focus rings).
    - ARIA `live="polite"` regions for streaming Knowledge Cards, Understanding Tab updates, and Catch-Up Briefs.
    - Semantic landmarks (`nav`, `main`, `tablist`, `dialog`) and text/icon pairings so no status (Capture, Visibility, Reading Depth, Pinned) relies on color alone.

---

## 7. PDP-to-UEP Traceability Check

| PDP Capability | Covered By (UEP Surface & Journey) | Verified? |
| :--- | :--- | :---: |
| **Pillar 1:** Partitioned browsing events, section attention (Deep/Skimmed/Skipped), click-links, on-device pruning, guard-bee exclusions, Capture & AI toggles | `S1`, `S5` · Journey 1 | [x] |
| **Pillar 2:** Fast bookmarking, `User Insight`, `±5` Context Window + click-linked events, browse more, non-blocking save | `S1`, `S2`, `S3` · Journeys 2 & 3 | [x] |
| **Pillar 3:** `Theme` / `Project` / optional `Task`, `Private` / `Project-level`, `Personal` / `Email Groups` / `Public`, Admin & Member roles | `S1`, `S2`, `S4` · Journeys 2, 6, 7 | [x] |
| **Pillar 4:** Living AI Knowledge Cards (Page Part + Personal Part), live streaming, batched project-wide refresh, pinned edits, AI Trail Summaries | `S2`, `S3` · Journeys 2 & 3 | [x] |
| **Pillar 5:** Private `Understanding Tab` with `Understanding Corrections`; `Collective Understanding` & `Project Catch-Up Brief` with Reading Path | `S6`, `S7`, `S3` · Journeys 4 & 5 | [x] |
| **Pillar 6:** Full-tab Project Dashboard with Airtable-style tiles, ownership/visibility cues, and dedicated tabs | `S2`, `S3`, `S4`, `S5`, `S6`, `S7` · Journeys 3–7 | [x] |
| **Pillar 7:** Validated streaming JSON, silent self-correction, transient busy retries, daily quota grace, last-good-state preservation | `S2`, `S3`, `S5`, `S6`, `S7` · State Matrix (Sec. 5) | [x] |
| **Non-Goals Guard:** No export/PM sync, no OpenRouter, no overwriting `User Insight`/pinned edits, no `Private` card leakage, no ranking/surveillance of workers, no chatbot | Enforced across `S1`–`S7` | [x] |

---

## 8. Targeted UX Clarifications (Resolved)

All UX clarifications are confirmed and integrated into Sections 3–6 above:

1. **Project Header Tabs & Quick Catch-Up Action (`S2`, `S6`, `S7`):** Project-level tabs are ordered **Catch-Up Brief** | **Cards** | **Understanding**, and a dedicated **Catch Up** button sits right next to the Project title when cards are displayed so teammates can jump straight into the brief in one click.
2. **Streaming JSON Presentation (`S2`, `S3`, `S6`, `S7`):** Raw JSON syntax is never shown. Surfaces display a clean live-streaming shimmer/progress per section and reveal readable text progressively as validated fields complete.
3. **Manual & Automatic Project-Wide Refresh (`S2`):** Automatic batched background refreshes are paired with a quiet **"Refresh Understanding"** button in the `S2` Project header for immediate on-demand updates.
4. **`Public` Project Visitor Access to `S7` (`Catch-Up Brief`):** Signed-in non-member visitors on `Public` Projects can read **Collective Understanding** and **Where Each Member Stands** read-only, while `S6` (`Understanding Tab`) and personalized gaps remain hidden.
5. **Default Bookmark Visibility (`S1`):** Saving into an already-shared Project (`Email Groups` or `Public`) defaults to `Project-level`; saving into a `Personal` Project defaults to `Private` — both remain one-click toggleable.

---

## Sign-Off Gate

- [x] Section 8 UX clarifications confirmed
- [x] Can I walk through every core user journey end-to-end without ambiguity?
- [x] Are all empty, streaming, degraded, and error states clearly defined?
- [x] Ready to create `UI_GUIDELINES.md` and `PROJECT_PLAN.md` from this UEP
