# Queinb — Product Description Page (PDP)

> **Purpose:** Capture *what* Queinb is, *who* it is for, and *why* it matters before designing UX flows or choosing frameworks.
> 
- **Rule:** Keep this document implementation-agnostic (no frameworks, databases, or UI widget libraries).
- **Status:** `APPROVED` *(Section 8 open questions resolved and signed off)*

---

## 1. Product Identity

- **Product Name:** Queinb
- **One-Line Summary:** A collaborative goal-oriented browsing plugin for google chrome and project workspace that captures browsing context, turns bookmarks into insight-rich knowledge cards, and connects research directly to shared project lifecycles.
- **Elevator Pitch:** While modern work tools are collaborative, web browsing and information ingestion remain mostly solitary and ephemeral—leaving teams with disconnected browser histories and raw, contextless links. Queinb transforms goal-oriented browsing into a structured, shareable workflow by continuously capturing browsing events, preserving the before-and-after trail and user insights around every bookmark, and organizing them under Themes, Projects, and optional Tasks. Inside each Project, Queinb presents saved bookmarks as scannable 3–5 line context-summary tiles (inspired by Airtable Cards) with granular privacy controls so individuals and project collaborators can pick up exactly where research left off.
- **Product Form Factor:** Chrome browser extension (for continuous event capture, capture controls, and fast in-flow bookmarking) paired with a full-tab Project & Card Workspace dashboard (for browsing Private and Project-level Bookmark Cards and collaborating across shared Projects).

---

## 2. Problem Statement & Status Quo

- **Core Problem:** Browsing, reading, and synthesizing web information is predominantly a private, siloed experience with little collaboration—even when the research itself is tied to shared team goals or ongoing projects.
- **Current Workarounds & Where They Fail:**
    - **Browser History:** Chronological and noisy; lacks goal/project grouping, user insights, or sharing.
    - **Standard Bookmarks / Tab Hoarding:** Saves only a bare URL without *why* it mattered, what led to it, or what was explored immediately afterward.
    - **Pasting Links in Chat / Docs / PM Tools:** Strips away the surrounding browsing trail and forces manual re-summarization, losing context over time.
- **Core Insight:** A bookmark is rarely an isolated event—its real meaning lives in the surrounding browsing trail (what led you there and where you went next), your immediate insight, and the project/task context you were working toward.

---

## 3. Target Users & Jobs-to-be-Done (JTBD)

| User Segment | Who They Are | Primary Job-to-be-Done | Key Pain Today |
| --- | --- | --- | --- |
| **Goal-Oriented Browser (Primary)** | Knowledge workers, researchers, builders, and students researching topics across multi-step browsing sessions | Capture important pages effortlessly mid-flow—along with why I cared and what surrounded them—so I can revisit or share insights without re-doing the research | Losing tabs, forgetting why a link was saved, or failing to ingest dense pages in the moment |
| **Project Collaborator** | Teammates or peers associated with the same Theme or Project | Quickly scan what others found for a shared project/task and understand the context in seconds without reading dozens of raw links | Receiving contextless URL dumps or duplicating research someone else already did |

---

## 4. Value Proposition & Differentiators

- **Core Promise:** Never lose the *context* or *insight* behind what you browse—and make goal-oriented research effortlessly collaborative across projects.
- **Key Differentiators:**
    1. **Continuous Event History:** Browsing activity is constantly captured as events so full historical context is preserved rather than relying on manual saving alone.
    2. **Context-Preserved Bookmarking:** Every bookmark retains both the browsing trail *before and after* the bookmarking event (`±5` surrounding events, with the option to browse further around that period) and the *user's own insights*.
    3. **Lifecycle-Linked Organization:** Bookmarks connect directly to project management lifecycles via structured primary tags (`Theme`, `Project Name`, optional `Task Name`) created/assigned inside Queinb, with dual-level access control and Project Admin/Member roles.
    4. **Scannable Card Presentation:** The full-tab dashboard surfaces bookmarks as clean, Airtable-Card-inspired tiles combining the link, an auto-drafted and editable 3–5 line context summary, and an expandable summary of surrounding browsing events.
- **Core Product Loop:** `Goal-oriented browsing (events captured continuously)` → `Bookmark key page + attach insight & Theme/Project/Task tags` → `Auto-drafted 3–5 line card summary + ±5 event context window generated` → `Revisit in full-tab dashboard, share at Project level, or export to Notion`

---

## 5. Scope: Capabilities & Feature Pillars

### 5.1 MVP (V1 — Must Have)

- **Pillar 1 — Continuous Browsing Event Capture & Privacy Controls:**
    - Continuously capture browsing activity partitioned by website and continuous time interval spent there; each event represents one partition and records user engagement signals (page visits, active tab dwell/focus, highlighted text, and page content) to summarize user attention on the site.
    - Automatically exclude incognito windows and sensitive domains (built-in defaults such as banking and personal email), plus allow users to add custom excluded domains.
    - Provide an explicit, easy-to-access toggle to switch browsing event capture on or off.
- **Pillar 2 — Context-Preserved Bookmarking:**
    - Fast, low-friction bookmarking to flag pages for later ingestion or mark important discoveries to toggle back to.
    - Automatically preserve the surrounding `±5` browsing events *before* and *after* the bookmarking event, with an option to browse more events around that period.
    - Allow the user to record personal insights/notes directly on the bookmark.
- **Pillar 3 — Project Lifecycle Linking, Roles & Access Control:**
    - Create and assign primary metadata directly in Queinb while saving a bookmark (or from the workspace): **Theme**, **Project Name**, and **Task Name (optional)**.
    - Share project-level insights with other users associated with the same Project or Theme.
    - Enforce two-tier access control:
        - **Bookmark Entry Level:** `Private` (visible only to creator) or `Project-level` (visible to Project audience).
        - **Project Level:** `Personal` (default, visible only to owner), `Private (Email Groups)` (shared with specified email list/group), or `Public` (anyone can view read-only; only explicitly added members can contribute).
    - Enforce Project roles and permissions:
        - The Project creator is the default **Project Admin** and can promote other added members to Admin (Admins manage Project visibility and membership).
        - Added members in shared Projects can add, edit, and delete their own Bookmark Entries, but cannot modify or delete bookmarks created by other members.
- **Pillar 4 — Full-Tab Project Card Dashboard & Context Summaries:**
    - Provide a full-tab dashboard to browse `Private` and `Project-level` Bookmark Cards organized by Theme, Project, and Task.
    - For each Project, display its bookmarks as visual tiles inspired by Airtable Cards.
    - Each tile shows the link alongside an **auto-drafted, user-editable 3–5 line context summary** (synthesizing page engagement, user insight, and context) and a **short expandable summary of surrounding browsing events** that reveals the `±5` surrounding events when expanded.
- **Pillar 5 — Export into Notion:**
    - Export cards of a particular Project into Notion as Notion Cards (respecting Bookmark Entry visibility boundaries).

### 5.2 Post-MVP (V2+ — Candidates Pending Confirmation)

- Two-way sync with external project management tools (e.g., syncing Tasks/Projects with Jira, Linear, Asana, or Notion databases) beyond V1's standalone management and one-way Notion Card export.
- Using AI to capture and summarize every individual browsing event in greater detail across full browsing sessions.
- Cross-project / theme-wide AI synthesis digests or search across team trails.
- Real-time co-browsing or threaded comments/reactions on shared bookmark cards.

### 5.3 Explicit Non-Goals (Out of Scope for V1)

- Replacing full-featured task/sprint management tools (Queinb *links* browsing to project lifecycles rather than becoming a full Kanban/Gantt suite).
- Surveilling or exposing private browsing activity by default (all Projects default to `Personal`, individual bookmarks can remain `Private`, and incognito/sensitive/custom-excluded domains are never captured).
- Two-way sync with external project management suites or per-event AI digests across non-bookmarked browsing history.

---

## 6. Domain Concepts & Glossary

- **Browsing Event:** An atomic record of user browsing activity partitioned by website and continuous time interval spent there, capturing engagement signals (page visits, active tab dwell/focus, highlighted text, and page content) while respecting incognito and domain exclusions.
- **Bookmark Entry:** A user-flagged page saved to revisit or highlight, enriched with a `±5` event context window, user insights, primary tags (`Theme`, `Project`, optional `Task`), and an entry-level visibility setting (`Private` or `Project-level`).
- **Context Window (Before / After Activity):** The sequence of `±5` browsing events immediately preceding and following a Bookmark Entry (expandable to browse further around that period) that explains how the user arrived at the resource and what they explored next.
- **User Insight:** The user's own annotation, takeaway, question, or intent attached to a Bookmark Entry.
- **Theme:** High-level topical or strategic grouping created inside Queinb that spans one or more Projects.
- **Project:** A collaborative or personal goal container that aggregates Bookmark Entries, carries visibility rules (`Personal` default, `Private [Email Groups]`, or `Public` read-only with member-only contributions), and displays entries as tiles in the full-tab dashboard.
- **Project Admin:** A Project's creator by default, or any added member promoted to Admin by an existing Admin, authorized to manage Project visibility and membership.
- **Task (Optional):** A granular work item or sub-goal within a Project to which a Bookmark Entry can optionally be linked.
- **Bookmark Tile (Card):** An Airtable-Card-inspired visual unit inside the full-tab Project dashboard displaying the resource link, an auto-drafted and editable 3–5 line context summary, and an expandable summary of surrounding browsing events (`±5` events on expand).

---

## 7. Constraints, Assumptions & Success Criteria

- **Privacy-by-Default Constraint:** New Projects default to `Personal`; individual Bookmark Entries can stay `Private` even within a shared Project; incognito windows, sensitive domains (banking, personal email), and user-excluded domains are never captured; and raw history is never exposed publicly without explicit `Project-level` sharing.
- **Role & Ownership Integrity Constraint:** Project members can add and manage their own Bookmark Entries, never modify or delete another member's bookmarks; only Project Admins can change Project visibility or manage members.
- **Low-Friction Capture Constraint:** Bookmarking and tagging (`Theme`, `Project`, `Task`) must be fast enough not to interrupt active reading/research flow.
- **Formatting & Fallback Constraint:** Project tile summaries must remain concise and readable (auto-drafted and user-editable 3–5 lines), with manual editing always available if auto-drafting is unavailable.
- **V1 Success Signals:**
    - Users can capture a bookmark with insights and tags in seconds without losing flow.
    - Revisiting a bookmark (or viewing a teammate's bookmark tile) immediately communicates *what it is, why it mattered, and the surrounding trail* in 3–5 lines, with expandable `±5` event context on demand.
    - Access boundaries (`Private` vs. `Project-level`; `Personal` vs. `Email Groups` vs. `Public` read-only) and Admin/Member permissions are strictly respected across dashboard views and Notion exports.

---

## 8. Open Questions (Resolved)

All open questions are resolved and reflected in Sections 1–7 above:

1. **Workspace Surface:** Full-tab dashboard to browse `Private` and `Project-level` Bookmark Cards, paired with the Chrome extension for continuous capture and fast in-flow bookmarking.
2. **Captured Event Boundaries & Privacy Controls:** Browsing is partitioned by website and continuous time interval spent there; each event records engagement signals (page visits, active tab dwell/focus, highlighted text, page content) to summarize attention. Incognito and sensitive domains (banking, personal email) are automatically excluded, users can add custom excluded domains, and users can toggle capture on/off.
3. **Before/After Context Window:** `±5` events around the bookmark, with an option to browse more around that period. On Bookmark Cards, show a short expandable summary of browsing events that reveals the `±5` surrounding events when expanded.
4. **Who Generates the 3–5 Line Context Summary?** Auto-drafted and user-editable *(engineering preference noted for `PROJECT_PLAN.md`: evaluate free AI solutions)*. V1 limits AI to auto-drafting the 3–5 line Bookmark Card summary; per-event AI session summarization remains V2+.
5. **Project & Tag Lifecycle + Collaborator Permissions:**
    - `Theme`, `Project`, and `Task` are created and managed directly in Queinb (including while saving a bookmark); two-way sync with external PM tools is V2+, while V1 includes one-way Export into Notion.
    - On `Private (Email Groups)` Projects, added members can view `Project-level` cards and add/edit their own bookmarks without modifying others'. On `Public` Projects, anyone can view read-only while only explicitly added members can add bookmarks. The Project creator is the default Admin and can promote other members to Admin.

---

## Sign-Off Gate

- [x] Open questions in Section 8 resolved
- [x] Does this document accurately reflect my mental model of Queinb?
- [x] Are MVP capabilities tightly scoped with clear non-goals?
- [x] Are all domain terms defined consistently?