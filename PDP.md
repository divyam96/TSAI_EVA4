# Queinb — Product Description Page (PDP)

> **Purpose:** Capture *what* Queinb is, *who* it is for, and *why* it matters before designing UX flows or choosing frameworks.
> 
- **Rule:** Keep this document implementation-agnostic (no frameworks, databases, or UI widget libraries).
- **Status:** `DRAFT` *(Pending answers to Section 8 open questions and your final sign-off)*

---

## 1. Product Identity

- **Product Name:** Queinb
- **One-Line Summary:** A collaborative goal-oriented browsing plugin for google chrome and project workspace that captures browsing context, turns bookmarks into insight-rich knowledge cards, and connects research directly to shared project lifecycles.
- **Elevator Pitch:** While modern work tools are collaborative, web browsing and information ingestion remain mostly solitary and ephemeral—leaving teams with disconnected browser histories and raw, contextless links. Queinb transforms goal-oriented browsing into a structured, shareable workflow by continuously capturing browsing events, preserving the before-and-after trail and user insights around every bookmark, and organizing them under Themes, Projects, and optional Tasks. Inside each Project, Queinb presents saved bookmarks as scannable 3–5 line context-summary tiles (inspired by Airtable Cards) with granular privacy controls so individuals and project collaborators can pick up exactly where research left off.
- **Product Form Factor:** Browser plugin (for continuous event capture and fast in-flow bookmarking) paired with a Project & Card Workspace view *(exact surface split between extension UI and web workspace to be confirmed in Section 8)*.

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
    2. **Context-Preserved Bookmarking:** Every bookmark retains both the browsing trail *before and after* the bookmarking event and the *user's own insights*.
    3. **Lifecycle-Linked Organization:** Bookmarks connect directly to project management lifecycles via structured primary tags (`Theme`, `Project Name`, optional `Task Name`) and dual-level access control.
    4. **Scannable Card Presentation:** Project views surface bookmarks as clean, Airtable-Card-inspired tiles combining the link with a 3–5 line formatted context summary.
- **Core Product Loop:** `Goal-oriented browsing (events captured continuously)` → `Bookmark key page + attach insight & Theme/Project/Task tags` → `Context window (before/after events) + 3–5 line card summary generated` → `Revisit personally or share at Project level as scannable tiles`

---

## 5. Scope: Capabilities & Feature Pillars

### 5.1 MVP (V1 — Must Have)

- **Pillar 1 — Continuous Browsing Event Capture:**
    - Constantly capture browsing activity as structured events and retain history.
    - Provide users clear awareness/control over active capture *(exact pause/exclusion rules to be confirmed in Section 8)*.
- **Pillar 2 — Context-Preserved Bookmarking:**
    - Fast, low-friction bookmarking to flag pages for later ingestion or mark important discoveries to toggle back to.
    - Automatically preserve surrounding browsing activity *before* and *after* the bookmarking event.
    - Allow the user to record personal insights/notes directly on the bookmark.
- **Pillar 3 — Project Lifecycle Linking & Access Control:**
    - Tag bookmarks with primary metadata: **Theme**, **Project Name**, and **Task Name (optional)**.
    - Share project-level insights with other users associated with the same Project or Theme.
    - Enforce two-tier access control:
        - **Bookmark Entry Level:** `Private` (only creator) or `Project-level` (visible to Project audience).
        - **Project Level:** `Personal` (default), `Private (Email Groups)` (shared with specified email list/group), or `Public`.
- **Pillar 4 — Project Card Display:**
    - For each Project, display its bookmarks as visual tiles inspired by Airtable Cards.
    - Each tile shows the link alongside a pretty-formatted **3–5 line context summary** synthesizing the bookmark context.
- **Pillar 5 - Export into Notion**
    - Export all cards of a particular Project into Notion as Notion Cards.

### 5.2 Post-MVP (V2+ — Candidates Pending Confirmation)

- External project management integrations (e.g., syncing Tasks/Projects from Jira, Linear, Asana, Notion) *(confirm if V1 is standalone or integrated)*.
- Using AI to capture browsing events in much greater detail to summarize a users activity through the event.
- Cross-project / theme-wide synthesis digests or search across team trails. Using AI for this
- Real-time co-browsing or threaded comments/reactions on shared bookmark cards.

### 5.3 Explicit Non-Goals (Out of Scope for V1)

- Replacing full-featured task/sprint management tools (Queinb *links* browsing to project lifecycles rather than becoming a full Kanban/Gantt suite).
- Surveilling or exposing private browsing activity by default (all Projects default to `Personal`, and individual bookmarks can remain `Private`).
- *Additional non-goals to confirm in Section 8.*

---

## 6. Domain Concepts & Glossary

- **Browsing Event:** An atomic record of user browsing activity captured over time to form persistent history and provide surrounding context.
- **Bookmark Entry:** A user-flagged page saved to revisit or highlight, enriched with pre/post browsing context, user insights, primary tags, and an entry-level visibility setting (`Private` or `Project-level`).
- **Context Window (Before / After Activity):** The sequence of browsing events immediately preceding and following a Bookmark Entry that explains how the user arrived at the resource and what they explored next.
- **User Insight:** The user's own annotation, takeaway, question, or intent attached to a Bookmark Entry.
- **Theme:** High-level topical or strategic grouping that spans one or more Projects.
- **Project:** A collaborative or personal goal container that aggregates Bookmark Entries, carries visibility rules (`Personal` default, `Private [Email Groups]`, or `Public`), and displays entries as tiles.
- **Task (Optional):** A granular work item or sub-goal within a Project to which a Bookmark Entry can optionally be linked.
- **Bookmark Tile (Card):** An Airtable-Card-inspired visual unit inside a Project view displaying the resource link and a pretty-formatted 3–5 line context summary.

---

## 7. Constraints, Assumptions & Success Criteria

- **Privacy-by-Default Constraint:** New Projects default to `Personal`; individual Bookmark Entries can stay `Private` even within a shared Project, and captured raw history is never exposed publicly without explicit Project-level sharing.
- **Low-Friction Capture Constraint:** Bookmarking and tagging must be fast enough not to interrupt active reading/research flow.
- **Formatting Constraint:** Project tile summaries must remain concise and readable (strictly 3–5 lines of pretty formatting).
- **V1 Success Signals:**
    - Users can capture a bookmark with insights and tags in seconds without losing flow.
    - Revisiting a bookmark (or viewing a teammate's bookmark tile) immediately communicates *what it is, why it mattered, and the surrounding trail* in 3–5 lines.
    - Access boundaries (`Private` vs. `Project-level`; `Personal` vs. `Email Groups` vs. `Public`) are strictly respected across all views.

---

## 8. Open Questions (Resolve Before Locking PDP)

Please clarify these before we mark `PDP.md` as `APPROVED`:

1. **Workspace Surface:** Besides the browser plugin, should the Project Bookmark Card view live inside a dedicated web app, inside the plugin itself (e.g., side panel / full-tab dashboard), or both?
    
    *Make a full-tab dashboard to browse Private and Project-level Bookmark Cards.*
    
2. **Captured Event Boundaries & Privacy Controls:** What counts as a captured browsing event (e.g., page visits/active tab dwell/focus, or also highlighted text/page content?), and should users be able to pause capture, auto-ignore incognito, or block sensitive domains (e.g., banking, email)?
    
    *Browsing  is partitioned by website and continuous-time-interval spent there. Each event represents one partition. It should capture all forms of possible user engagements(page visits/active tab dwell/focus, highlighted text/page content). We want to summarize a user’s attention through the website.* 
    
     *Avoid capturing incognito and sensitive domains like banking and personal-email. Have an option to switch off the capture of browsing events.*
    
3. **Before/After Context Window:** How should the "before and after" browsing activity around a bookmark be bounded (e.g., fixed time window like ±10 mins, fixed count like ±5 events, or smart session boundary)?
    
    *show ±5 events with option to browse more around the period.*
    
4. **Who Generates the 3–5 Line Context Summary?** Should the 3–5 line card summary be automatically generated (combining page info + before/after trail + user insight), manually written by the user, or auto-drafted and editable?
    
    *Auto-drafted and editable. Look for free AI solutions.*
    
5. **Project & Tag Lifecycle + Collaborator Permissions:**
    - Are `Theme`, `Project`, and `Task` created/managed directly inside Queinb for V1 (with external PM tool sync deferred to V2)?
        
        *yes. You can mark these while saving a bookmark*
        
    - On a `Private (Email Groups)` or `Public` Project, can other members also add their own Bookmark Entries and insights to the Project, or are they read-only viewers?
        
        *Yes! member added to a project have the right to add their bookmarks but not modify bookmarks of other members.*
        

---

## Sign-Off Gate

- [ ]  Open questions in Section 8 resolved
- [ ]  Does this document accurately reflect my mental model of Queinb?
- [ ]  Are MVP capabilities tightly scoped with clear non-goals?
- [ ]  Are all domain terms defined consistently?