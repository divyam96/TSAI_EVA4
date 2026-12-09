# Queinb — User Experience Plan (UEP)

> **Purpose:** Translate the approved `PDP.md` into a concrete blueprint of how Queinb is experienced end-to-end by users.
> 
- **Upstream Source:** `PDP.md` *(Status: `APPROVED` — every flow here traces back to an MVP capability in the PDP)*
- **Rule:** Focus on user perception, surfaces, states, flows, and feedback — not implementation frameworks.
- **Status:** `APPROVED` *(Section 8 UX clarifications resolved and signed off)*

---

## 1. Experience Principles & Feel

- **Experience Tenets:**
    1. **Zero-Friction In-Flow Capture:** Bookmarking a page with an insight and `Theme / Project / Task` tags must complete in under 10 seconds without forcing the user out of their active reading tab. The 10 second process can go on in the background without disturbing the user’s browsing experience
    2. **Privacy-First & Transparent:** Users always see at a glance whether capture is active, paused, or excluded on the current site; new Projects default to `Personal`, and incognito/sensitive domains are never recorded. The users have the choice to change it  and add `Theme` + `Project` in the dashboard. 
    3. **Scannable First, Deep on Demand:** Project cards surface a crisp 3–5 line context summary by default, keeping the dashboard calm and Airtable-Card-like while letting users expand the `±5` event trail only when needed.
    4. **Clear Ownership Boundaries:** Collaborators immediately see which cards are theirs (editable) versus teammates' (read-only), and Admins have unmistakable controls for membership and visibility.
    5. **Reversible & Resilient:** Capturing, tagging, summary editing, and deleting prioritize non-blocking feedback, inline recovery, and undo over disruptive modals.
- **Tone & Visual/Interaction Personality:** Calm, high-clarity editorial utility on a crisp pure-white (`#FFFFFF`) canvas inspired by Notion and Google Workspace, accented with restrained cobalt-azure, sage-emerald, warm saffron, and rose-crimson Material Design 3 tokens inspired by Laotech Labs (see `UI_GUIDELINES.md`) — lightweight floating capture popover in the browser, spacious Airtable-Card-inspired grid in the full-tab dashboard, keyboard-friendly shortcuts, and zero clutter.

---

## 2. Entry Points & First-Time User Experience (FTUE)

- **How a User Arrives:**
    - **Primary User (Researcher/Builder):** Installs the Chrome extension from the browser store or clicks a shared Queinb Project invite link and signs in.
    - **Project Collaborator / Public Viewer:** Opens a `Private (Email Groups)` invite link or a `Public` Project URL in the full-tab dashboard (requires sign-in; on every sign-in, displays a prompt to install the Chrome extension). Collaborating members see the shared Project in their workspace and can select/tag it directly in the Chrome extension.
- **First 60 Seconds (Cold Start → First "Aha!" Moment):**
    1. **0–15s (Install & Privacy Reassurance):** Extension opens a compact welcome card explaining continuous partitioned capture, showing that **Incognito, Banking, and Personal Email** are excluded by default, and offering an immediate **Capture On/Off** switch + sign-in prompt.
    2. **15–40s (First In-Flow Bookmark):** On any normal webpage, clicking the Queinb extension icon (or pressing the shortcut) opens `S1` pre-filled with the active page, lets the user jot a quick `User Insight`, pick or create a `Theme` + `Project` (`Personal` by default), and click **Save Bookmark**.
    3. **40–60s (Card Reveal):** A toast offers **"Open in Dashboard"** (`S2`), where the user sees their first Airtable-style `Bookmark Tile` with an auto-drafted 3–5 line summary and an expandable trail showing the surrounding browsing events.
- **Returning User Experience:**
    - Passive capture runs silently in the background with a subtle toolbar status indicator.
    - Opening `S1` defaults to the user's most recently used `Theme` / `Project` to minimize repeat tagging.
    - Opening `S2` resumes the last viewed `Theme` / `Project` (or `My Private Cards`), showing newly captured cards and updated `+5` post-bookmark trails.

---

## 3. Information Architecture & Surface Map

| Surface / View ID | Name | Purpose | Reached From | Leads To | PDP Pillar Ref |
| --- | --- | --- | --- | --- | --- |
| `S1` | **Extension Capture & Quick-Bookmark Popover** | Shows live capture state (`On` / `Off` / `Excluded`), quick domain exclusion, and fast in-flow bookmarking with `User Insight`, `Theme / Project / Task`, and `Private` vs `Project-level` toggle | Chrome toolbar icon, keyboard shortcut, or right-click page/highlight menu | `S2` (Open Dashboard), `S6` (Settings) | Pillars 1, 2, 3 |
| `S2` | **Full-Tab Project & Card Dashboard** | Primary workspace to browse `Private` and `Project-level` Bookmark Cards organized by `Theme`, `Project`, and optional `Task` in an Airtable-Card-inspired grid, and create/manage `Theme` & `Project` visibility | `S1` ("Open Dashboard"), new-tab/bookmark shortcut, or shared Project link | `S3` (Card Detail & Context), `S4` (Share & Members), `S5` (Export to Notion), `S6` (Settings) | Pillars 3, 4 |
| `S3` | **Card Detail & Extended Context Drawer** | Expanded view for editing the 3–5 line summary and `User Insight`, viewing full page signals, and browsing the `±5` `Context Window` (with "Load earlier/later" browsing) | Clicking expand or card detail on any tile in `S2`, or "Edit card" from `S1` save toast | `S2` (close drawer), external source URL (new tab) | Pillars 2, 4 |
| `S4` | **Project Sharing, Roles & Access Modal** | `Project Admin` control center to switch Project visibility (`Personal`, `Private [Email Groups]`, `Public`), invite/remove email members, promote/demote Admins, and copy share links | "Share / Members" button in `S2` Project header (Admin only; read-only member count for non-admins) | `S2` | Pillar 3 |
| `S5` | **Export to Notion Modal** | Guided export of a Project's Bookmark Cards into Notion as Notion Cards with visibility scope selection and per-card status | "Export to Notion" action in `S2` Project header | `S2`, external Notion page link | Pillar 5 |
| `S6` | **Capture & Privacy Settings** | Manage master capture toggle, view built-in sensitive exclusions (incognito, banking, personal email), add/remove custom excluded domains, and manage account/Notion connection | Gear icon in `S1` or Settings nav in `S2` | `S2` | Pillar 1 |

### Navigation Model

- **In-Browser Flow (`S1`):** Single-level popover anchored to the toolbar; never navigates the user's active reading tab away unless they explicitly click **Open Dashboard (`S2`)**.
- **Dashboard Flow (`S2`):** Two-pane full-tab layout:
    - **Left Navigation Rail:** Quick view (`All My Bookmarks` / `Private Only`), collapsible `Themes` → `Projects` tree (with `Personal` / `Email Group` / `Public` badges and `+ New Theme / Project` controls), and `Settings (S6)`.
    - **Main Canvas:** Breadcrumb (`Theme > Project`), `Task` filter pills, search/visibility filter (`All Visible` / `Private` / `Project-level`), Admin actions (`S4`, `S5`), and responsive Bookmark Card grid.
    - **Overlay Context (`S3`, `S4`, `S5`):** Drawers/modals keep the user anchored in their current Project view.

---

## 4. Core User Journeys (Step-by-Step)

### Journey 1: Continuous Browsing Event Capture & Privacy Exclusion (PDP Pillar 1)

- **Actor:** Goal-Oriented Browser
- **Trigger:** User browses across websites during a research session.
- **Preconditions:** Extension installed; Capture toggle is `On`.
- **Happy Path:**
    1. **User:** Opens and reads a non-excluded webpage (dwells, focuses, scrolls, or highlights text) → **Queinb:** Silently records a `Browsing Event` partition for that website and continuous time interval, capturing engagement signals (dwell/focus, highlights, page content) while showing an active status dot on the extension icon.
    2. **User:** Switches to an incognito window, a banking site, personal email, or a domain on their custom exclusion list → **Queinb:** Automatically skips capture, records nothing, and updates `S1` status badge to `Not Capturing (Excluded / Incognito)` if opened.
    3. **User:** Clicks the Capture On/Off toggle in `S1` (or `S6`) to switch capture `Off` → **Queinb:** Immediately halts new `Browsing Event` recording across all tabs and displays `Capture Paused` badge until toggled back `On`.
- **Exit / Success State:** Continuous context history is built only from permitted research browsing, with transparent user control.
- **Alternate / Shortcut Paths:** User clicks **"Exclude this domain"** directly inside `S1` to add the current site to their custom exclusion list in one click.

### Journey 2: Fast In-Flow Bookmarking & Inline Tagging (PDP Pillars 2 & 3)

- **Actor:** Goal-Oriented Browser
- **Trigger:** User finds a useful page (or highlights a key passage) and wants to save it without losing reading momentum.
- **Preconditions:** User is on a webpage; signed in.
- **Happy Path:**
    1. **User:** Clicks the Queinb extension icon (or triggers keyboard shortcut / right-click "Bookmark with Queinb") → **Queinb:** Opens `S1` with the current page title/URL, any highlighted text pre-attached as draft context, and the last-used `Theme` / `Project` preselected.
    2. **User:** Types a short `User Insight` (e.g., *"Strong pricing benchmark for Q3"*), selects or inline-creates `Theme`, `Project`, and optional `Task`, and confirms visibility (defaults to `Project-level` when saving into an already-shared Project, or `Private` in a `Personal` Project, with an instant toggle to override) → **Queinb:** Validates required `Theme` + `Project` inline (creating new tags on the spot if typed).
    3. **User:** Clicks **Save Bookmark** → **Queinb:** Immediately acknowledges the save so the user can keep browsing without interruption while background processing persists the `Bookmark Entry`, attaches the `-5` preceding `Browsing Event`s (linking `+5` events as browsing continues), and immediately auto-drafts the 3–5 line context summary (from page content + `-5` prior events + `User Insight`), showing a non-blocking confirmation with **"Open Card in Dashboard"** (`S2`/`S3`).
- **Exit / Success State:** Bookmark is saved in seconds; user remains on the page and keeps researching while the trailing `+5` context window completes naturally.
- **Alternate / Shortcut Paths:** Highlighting text on a page and selecting **"Save Highlight to Queinb"** pre-populates `User Insight` with the quote.

### Journey 3: Browsing Cards, Editing Summaries & Expanding `±5` Context (PDP Pillars 2 & 4)

- **Actor:** Goal-Oriented Browser or Project Collaborator
- **Trigger:** User opens the full-tab dashboard (`S2`) to review saved research or pick up where a teammate left off.
- **Preconditions:** User has access to at least one `Personal`, `Private (Email Groups)`, or `Public` Project.
- **Happy Path:**
    1. **User:** Selects a `Theme` or `Project` in the `S2` left rail (and optionally filters by `Task` or `Private` / `Project-level`) → **Queinb:** Displays Airtable-Card-inspired `Bookmark Tile`s showing title/link, contributor, tags, `User Insight`, an auto-drafted 3–5 line context summary, and a 1-line expandable summary of surrounding browsing events.
    2. **User:** Clicks **Expand trail** on a Bookmark Card → **Queinb:** Expands inline (or in `S3`) to reveal the `±5` surrounding `Browsing Event`s (website, continuous time interval, and engagement/attention summary) plus **"Browse earlier"** / **"Browse later"** controls to inspect additional events around that period.
    3. **User:** Clicks **Edit** on a card they created and refines the `User Insight`, tags, or 3–5 line summary (with an optional **Re-draft Summary** action after editing the bookmark) → **Queinb:** Saves changes optimistically, marks manual edits, and preserves collaborator read-only boundaries on other members' cards.
- **Exit / Success State:** User grasps what the link is, why it mattered, and the surrounding research path in seconds.

### Journey 4: Project Sharing, Admin Promotion & Member Contributions (PDP Pillar 3)

- **Actor:** Project Admin (creator or promoted member) & Added Member
- **Trigger:** Admin wants to share a Project with teammates or open it publicly.
- **Preconditions:** Project exists (defaults to `Personal`).
- **Happy Path:**
    1. **User (Admin):** Clicks **Share & Members** in `S2` Project header → **Queinb:** Opens `S4` showing current visibility (`Personal`), current members, and Admin role controls.
    2. **User (Admin):** Switches visibility to `Private (Email Groups)` (adds collaborator emails) or `Public`, and optionally promotes an added member to `Project Admin` → **Queinb:** Updates permissions immediately and makes `Project-level` cards visible to the selected audience (keeping `Private` entries hidden to their respective creators).
    3. **User (Added Member):** Opens the shared Project in `S2` (which automatically adds it to their Project list and `S1` extension tagger) and adds a new `Project-level` (or `Private`) Bookmark Entry via `S1` or `S2` → **Queinb:** Displays the member's card inside the Project for the audience; edit/delete controls appear only on the member's own cards, never on other members' cards.
- **Exit / Success State:** Collaborative Project board populated by multiple members with strict per-card ownership and Admin governance.

### Journey 5: Exporting Project Cards to Notion (PDP Pillar 5)

- **Actor:** Project Member or Project Admin
- **Trigger:** User wants to move or archive a Project's curated Bookmark Cards into Notion.
- **Preconditions:** Project has at least one exportable Bookmark Card.
- **Happy Path:**
    1. **User:** Clicks **Export to Notion** in the `S2` Project header → **Queinb:** Opens `S5`, checks Notion authorization, and previews exportable cards (defaulting to `Project-level` cards only on shared Projects with an opt-in checkbox to include the exporter's own `Private` cards; all cards on `Personal` Projects).
    2. **User:** Selects target Notion workspace/database/page and clicks **Export Cards** → **Queinb:** Shows per-batch progress while creating Notion Cards containing link, tags (`Theme`, `Project`, `Task`), `User Insight`, and 3–5 line context summary.
    3. **User:** Sees completion summary → **Queinb:** Displays count of exported Notion Cards and a direct link to open them in Notion.
- **Exit / Success State:** Project Bookmark Cards are cleanly mirrored as Notion Cards without exposing other members' `Private` entries.

### Journey 6: Read-Only Viewing of a Public Project (PDP Pillar 3)

- **Actor:** External / Non-Member Viewer
- **Trigger:** Viewer opens a shared `Public` Project link.
- **Preconditions:** Project visibility is set to `Public`.
- **Happy Path:**
    1. **User:** Opens the `Public` Project link → **Queinb:** Prompts the viewer to sign in; upon sign-in, displays a prompt to install the Chrome extension (dismissible if viewing read-only in the browser) and renders the `S2` full-tab card grid in read-only mode showing `Project-level` cards, their 3–5 line summaries, and expandable `±5` browsing context summaries.
    2. **User:** Clicks links or expands card trails → **Queinb:** Opens resources or reveals the `±5` trail cleanly while hiding Add/Edit/Delete/Share/Export controls reserved for added members/Admins.
- **Exit / Success State:** Signed-in viewers can inspect curated `Public` research safely without being able to alter or inject cards, and are guided to install the Chrome extension.

---

## 5. State & Edge-Case Matrix

| Surface / Journey | Empty State | Loading / In-Progress | Partial / Degraded | Error / Recovery | Destructive / Irreversible |
| --- | --- | --- | --- | --- | --- |
| **`S1` Quick-Bookmark Popover** | First-time user with no `Theme`/`Project`: inline prompt to create first `Theme` + `Project` directly inside `S1` | Non-blocking save; background capture/summary drafting continues cleanly if user closes popover | If current tab is excluded/incognito, capture badge shows `Excluded`, while manual bookmarking remains clearly disabled or warns before saving | If save fails (e.g., offline), keep form text intact and show **"Retry Save"** banner | Switching Capture `Off` is instantly reversible; discarding unsaved insight asks only if text was typed |
| **`S2` Full-Tab Dashboard** | Empty Project: Airtable-style placeholder card showing how to save the first bookmark from `S1` + quick capture shortcut hint | Skeleton grid of 3–4 card placeholders while loading Project cards; sign-in gate + extension install prompt on sign-in for `Public` links | If AI auto-draft summary is still generating or unavailable, card shows `User Insight` + page link + **"Drafting summary…"** or **"Add summary manually"** CTA | Failed project fetch shows non-blank retry banner with cached/visible navigation rail preserved | Deleting own Bookmark Card shows 8-second **Undo** toast before permanent removal |
| **`S3` Card Detail & `±5` Context** | Fewer than 5 prior/post events captured (e.g., first page of session): shows available events + note *"Start/end of captured session"* | Skeleton rows for `±5` events and **"Drafting 3–5 line summary…"** indicator on newly saved cards | If auto-draft fails, summary box remains immediately editable for manual writing + **"Retry Auto-Draft"** / **"Re-draft Summary"** action | Failed "Load more before/after" preserves already-loaded `±5` events and shows inline **"Retry loading older/newer events"** | Reverting or overwriting an edited summary keeps a single-step undo while drawer is open |
| **`S4` Share & Members Modal** | `Personal` Project: shows clear explanation of `Personal` vs `Private (Email Groups)` vs `Public` | Spinner on invite / role update / visibility switch | Non-Admin members see read-only member roster (no invite/promote controls) | Invalid email or invite delivery issue highlights the specific address without clearing other members | Downgrading from `Public` / `Private (Email Groups)` back to `Personal` warns how many external viewers/members will lose access and requires confirmation |
| **`S5` Export to Notion** | Project has `0` exportable cards: **Export** button disabled with tooltip explaining why | Progress indicator (`Exported X of Y cards…`); defaults to `Project-level` only on shared Projects with opt-in for own `Private` cards | Partial card failure: exports successful cards, lists failed card titles with **"Retry Failed"** | Expired/revoked Notion authorization prompts one-click **Reconnect Notion** without losing selected Project context | Duplicate export warning if Project was already exported recently (user chooses **Create New Cards** or **Cancel**) |
| **`S6` Capture & Privacy Settings** | Empty custom exclusions list: shows built-in protections (Incognito, Banking, Personal Email) + input to add custom domains | Instant toggle feedback | If user pauses capture, existing saved cards and dashboard browsing remain 100% functional | Invalid domain pattern shows inline format example (`e.g., intranet.company.com`) | Removing a custom excluded domain updates immediately; clearing/disabling capture does not delete previously saved bookmarks |

---

## 6. Interaction, Feedback & Responsiveness Specs

- **Latency & Perceived Speed:**
    - Optimistic UI for toggling Capture `On/Off`, editing `User Insight` or 3–5 line summaries, changing card visibility (`Private` ↔ `Project-level`), and deleting cards (with Undo toast).
    - Non-blocking asynchronous indicator for operations `>300ms` (AI 3–5 line summary auto-drafting, loading extended `Browse more` context events, and Notion batch export).
- **Feedback Channels:**
    - Persistent extension icon state + `S1` status pill (`Capturing`, `Paused`, `Excluded Domain`, `Incognito`).
    - Inline validation on `Theme` / `Project` creation and email invites.
    - Bottom-corner Undo/status toasts in `S2` for save, edit, visibility change, delete, and Notion export completion.
- **Device / Viewport & Input Targets:**
    - `S1` Popover optimized for compact desktop browser width (~380–420px) with full keyboard tab/Enter flow.
    - `S2` Full-Tab Dashboard optimized for desktop/laptop viewports (`1–3` responsive card columns depending on width), collapsing left rail cleanly on narrower windows.
- **Accessibility Baseline:**
    - Full keyboard navigation across `S1` form fields, `S2` card grid, and `S3`/`S4`/`S5` drawers/modals (visible focus rings, `Esc` to close drawers/modals).
    - Semantic landmarks (`nav`, `main`), screen-reader labels for visibility badges (`Private`, `Project-level`, `Public`) and capture status indicators, and accessible color contrast independent of color-only cues.

---

## 7. PDP-to-UEP Traceability Check

| PDP V1 Capability | Covered By (UEP Surface & Journey) | Verified? |
| --- | --- | --- |
| **Pillar 1:** Partitioned continuous capture (visits, dwell/focus, highlights, page content) + incognito/banking/email + custom domain exclusions + capture toggle | `S1`, `S6` · Journey 1 | [x] |
| **Pillar 2:** Low-friction bookmarking + `User Insight` + `±5` Context Window + browse more around period | `S1`, `S2`, `S3` · Journeys 2 & 3 | [x] |
| **Pillar 3:** `Theme` / `Project` / optional `Task` tagging while saving + `Private`/`Project-level` + `Personal`/`Email Groups`/`Public` + Admin & Member permissions | `S1`, `S2`, `S4` · Journeys 2, 4, 6 | [x] |
| **Pillar 4:** Full-tab dashboard + Airtable-style tiles + auto-drafted editable 3–5 line summary + expandable `±5` event summary | `S2`, `S3` · Journey 3 | [x] |
| **Pillar 5:** Export Project cards into Notion as Notion Cards | `S5` · Journey 5 | [x] |
| **Non-Goals Guard:** No external two-way PM sync, no per-event session AI digests, no default exposure of private browsing | Enforced across `S1`–`S6` | [x] |

---

## 8. Targeted UX Clarifications (Resolved)

1. **Default Visibility on Shared Projects (`S1`):** When saving a new bookmark into an already-shared Project (`Private [Email Groups]` or `Public`), default to **`Project-level`** (while `Personal` Projects default to `Private`; both remain toggleable per entry).
2. **Timing of the Auto-Drafted Summary (`S1` → `S2`):** Generate the 3–5 line summary **immediately on save** in the background (from page content + `-5` prior events + `User Insight`). If the bookmark is later edited, offer an optional re-draft of the summary.
3. **Notion Export Scope (`S5`):** Shared Projects default to exporting **`Project-level` cards only** with an opt-in checkbox to include the exporter's own `Private` cards; `Personal` Projects export all cards.
4. **`Public` Project Visitor Access (`S2`):** Viewers opening a `Public` Project link **must sign in** and are **prompted to install the Chrome extension every time they sign in** (dismissible so they can still read `Project-level` cards in the dashboard).

---

## Sign-Off Gate

- [x] Section 8 UX clarifications resolved
- [x] Can I walk through every core user journey end-to-end without ambiguity?
- [x] Are empty, loading, and error states explicitly defined?
- [x] Am I ready to select frameworks and break this into parallel engineering modules (`PROJECT_PLAN.md`)?