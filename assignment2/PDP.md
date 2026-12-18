# QueinB — Product Description Page (PDP)

> **Purpose:** Describe *what* QueinB is, *who* it helps, and *why* it matters — before we design the user experience (`UEP.md`) and the look & feel (`UI_GUIDELINES.md`).

- **Rule:** Stay in the "what & why" layer. The only technical note is the prototype AI approach in Section 5.7.
- **Stage:** Prototype (₹0 budget). AI is called through **our own Python functions** that stream and validate JSON. No OpenRouter.
- **Status:** `RESOLVED` *(all open questions closed — awaiting your sign-off)*

---

## 0. QueinB at a Glance

**In one sentence:** QueinB is the Queen Bee of your research hive — it gathers the nectar (understanding) every team member collects while browsing the web, and turns it into shared wisdom that shows everyone where they stand.

| Area | What QueinB Does |
| :--- | :--- |
| **Capture** | Records browsing as events (site + time spent, highlights, page text), notes which sections you read deeply vs. skimmed, follows click-linked pages, and never records private or sensitive browsing |
| **Bookmark** | Saves a page in seconds with your own insight, the browsing trail around it, and Theme / Project / Task tags |
| **Organize & Share** | Groups research under Themes, Projects, and Tasks, with privacy controls and Admin / Member roles |
| **Understand** | Turns each bookmark into a living AI Knowledge Card that keeps improving as you browse, and writes your **Understanding Tab** — a plain-words account of what you've understood in the project, which you can correct |
| **Catch Up** | A **Project Catch-Up Brief** that explains the team's collective understanding, where each member is on that journey, and what *you* should read next |
| **Dashboard** | A full-tab workspace with scannable cards, expandable browsing trails, your Understanding Tab, and Project Catch-Up Briefs |

---

## 1. Product Identity

- **Product Name:** QueinB *(pronounced "Queen Bee")*
- **One-Line Summary:** A collaborative Chrome extension and project workspace that captures your browsing context and attention, turns bookmarks into living AI Knowledge Cards, explains what you understand, and shows the team where everyone stands in a project's understanding journey.
- **Elevator Pitch:** In a beehive, worker bees fly out to many flowers and bring nectar home, and the hive turns it into honey that feeds everyone. Research teams work the same way — but today the nectar is lost. Reading on the web is solitary and quickly forgotten: browser history is noisy, bookmarks save only a bare link, and pasting links into chat loses the story behind them. QueinB captures your browsing as events, saves the trail before and after every bookmark along with your own insight, and organizes everything under Themes, Projects, and Tasks with clear privacy controls. It notices *what you actually paid attention to* — the sections you read closely, the text you highlighted, and the pages you clicked through to — and turns each bookmark into a Knowledge Card that keeps improving as your research continues. All cards in a project are refreshed together so they stay consistent. QueinB then writes your **Understanding Tab**: a plain-words account of what you've understood so far, which you can correct so the AI learns your view. When anyone needs to get up to speed, the **Project Catch-Up Brief** explains the team's collective understanding, where each member is in that journey, and what to read next. QueinB is the Queen of the hive: every worker's nectar flows to it, and it gives back the honey of shared understanding.
- **Product Form Factor:**
    - **Chrome extension** — continuous capture, attention tracking, click-link tracking, on-device text filtering, privacy controls, and fast in-flow bookmarking.
    - **Full-tab dashboard** — Project card grid with AI Knowledge Cards, browsing trails, sharing & members, Understanding Tab, Project Catch-Up Briefs, and privacy settings.
    - **Prototype AI service** — our own Python functions that call the AI model APIs, stream back JSON, and check it before anything is shown.

### 1.1 Inspiration: The Hive

QueinB takes its idea from nature. In a hive, the **Queen Bee** is unlike all the other bees. The **worker bees** go out, visit flowers, and bring back nectar. The hive lives on what the workers gather.

In QueinB, **the user is the worker bee** and **QueinB is the Queen** — an intelligence at the centre of the hive that collects the nectar (wisdom and understanding) gathered by every worker and turns it into something the whole hive can feed on.

| In the Hive | In QueinB |
| :--- | :--- |
| 🌸 **Flowers** | Web pages |
| 🐝 **Worker bees** | Users — the people doing the research |
| ✈️ **Foraging** | Goal-oriented browsing |
| 🍯 **Nectar** | What a worker gathers while reading: attention, highlights, deep reads, and User Insights |
| 🛡️ **Guard bees at the entrance** | Privacy controls — incognito, banking, personal email, and excluded sites never enter the hive |
| ⬡ **Honeycomb cells** | Bookmark tiles and Knowledge Cards — where each worker stores their nectar |
| 👑 **Queen Bee** | **QueinB Intelligence** — the AI at the centre that collects every worker's nectar |
| 🍯 **Honey** | **Collective Understanding** — refined wisdom the whole team can feed on |
| 💃 **Waggle dance** | **Project Catch-Up Brief** and **Reading Path** — the Queen tells workers where the best flowers are and what to visit next |
| 🏠 **The hive** | A **Project** — the shared workspace |
| 🌳 **Apiary** (a group of hives) | A **Theme** |

**What the metaphor promises:**
- **Workers stay free.** Bees forage on their own; QueinB never interrupts browsing.
- **Only nectar brought into the hive is shared.** The Queen only uses what workers share at `Project-level`. Nectar a worker keeps `Private` stays with them.
- **The Queen serves the hive.** QueinB's intelligence exists to feed the whole team with understanding — not to watch or rank workers.

*The hive words describe the idea and the tone. The product terms in the Glossary (Section 6) remain the official names.*

---

## 2. Problem Statement

### The core problem
Browsing, reading, and making sense of web information is a private, siloed activity — even when the research is for a shared team goal. Each worker gathers nectar, but the hive never gets the honey.

### Why today's tools fall short

| Today's Workaround | Where It Fails |
| :--- | :--- |
| **Browser history** | A noisy timeline with no grouping by goal or project, no insights, and no sharing |
| **Bookmarks / tab hoarding** | Saves only a link — not *why* it mattered, what led to it, or what came next |
| **Pasting links in chat, docs, or PM tools** | Loses the surrounding trail and forces people to re-summarize by hand |
| **Saved links with notes** | Notes are frozen at save time; you still have to re-read the page, and the note never reflects what you learned afterwards |
| **Shared folders of links** | Nobody can tell what a teammate actually read or understood — only what they saved |
| **Catching up on a project** | A late joiner has to go through every link from scratch, with no idea where the team stands or what to read first |

### Core insights
1. **A bookmark is never alone.** Its real meaning lives in the trail around it (what led you there and where you went next — especially pages you clicked through to), your own insight, and the project you were working on.
2. **Attention shows understanding.** What you read closely and highlight is a strong signal of what you learned. If we capture attention, we can summarize pages *for you specifically*, describe what you know, and place it within the team's collective understanding.
3. **Understanding keeps growing.** What you understand about a page changes as you read more. Knowledge Cards should keep up instead of being frozen at save time.
4. **A hive needs a centre.** Individual understanding only becomes team wisdom when something gathers it in one place and gives it back to everyone.

---

## 3. Target Users & Jobs-to-be-Done

*Every user is a worker bee in the hive.*

| User | Who They Are | What They Want to Get Done | Pain Today |
| :--- | :--- | :--- | :--- |
| **Goal-Oriented Browser** *(Primary)* | Researchers, builders, students, and knowledge workers doing multi-step web research | "Save important pages mid-flow — with why I cared, what surrounded them, and a summary of what *I* found important that keeps up as I learn — without breaking my focus." | Losing tabs, forgetting why a link was saved, re-reading pages to recall key points |
| **Project Collaborator** | Teammates on the same Theme or Project | "See what the team understands as a whole, and how my understanding fits into it, without reading dozens of raw links." | Getting contextless link dumps or repeating research someone already did |
| **Catch-Up Seeker** | Someone joining a Project late or returning after a break | "Tell me where the project's understanding stands, where each teammate is, and what I should read first." | Having to read *everything* to catch up |

---

## 4. Value Proposition & Differentiators

- **Core Promise:** Every worker's nectar becomes the hive's honey — never lose the context behind what you browse, know what you've understood, and see where the whole team stands, without giving up privacy.
- **What makes QueinB different:**
    1. **A Queen at the centre of the hive** — QueinB Intelligence gathers understanding from every member and turns it into Collective Understanding the whole team can use.
    2. **Continuous Event History** — Browsing is captured continuously as events, so the full story is kept instead of depending on manual saving.
    3. **Context-Preserved Bookmarking** — Every bookmark keeps the browsing trail before and after it (`±5` events, with more on demand), pages linked to it by clicks, and your own insight.
    4. **Lifecycle-Linked Organization** — Bookmarks connect to Themes, Projects, and Tasks, with two levels of privacy and Admin / Member roles.
    5. **Living, Attention-Aware Knowledge Cards** — AI summaries shaped by *your* highlights and deep-read sections. They refresh as you keep browsing, and all cards in a project are updated together so they stay consistent.
    6. **Understanding Tab** — A plain-words account of what you've understood in each project. You can correct it, and the AI remembers your corrections.
    7. **Project Catch-Up Brief** — The team's collective understanding of a project, where each member is in that journey, and a reading path for you.
    8. **Privacy-First AI** — Raw cursor and scroll activity never leaves the browser. Only filtered, relevant text is sent to the cloud AI.
    9. **Reliable AI Output** — Every AI result arrives as structured data, is checked before it's shown, and is corrected automatically if it's broken.

### The Core Loop

*Workers forage, nectar is stored in cells, the Queen turns it into honey, and the waggle dance sends workers to the next flowers.*

```mermaid
flowchart LR
    A["Forage: browse - events, attention and click-links captured"] --> B["Collect nectar: bookmark a page + add insight and tags"]
    B --> C["Store in a cell: trail saved + AI Knowledge Card streams in"]
    C --> D["Keep foraging: project's cards refresh together"]
    D --> E["Know yourself: Understanding Tab updated and corrected"]
    E --> F["Queen makes honey: Collective Understanding"]
    F --> G["Waggle dance: Project Catch-Up Brief + reading path"]
    G --> A
```

---

## 5. Scope: What We're Building

### 5.1 Pillar 1 — Continuous Capture, Attention & Privacy Controls *(Foraging & the Guard Bees)*

**Browsing events**
- Capture browsing continuously, split by **website** and the **continuous stretch of time** spent there. Each split is one **Browsing Event**.
- Each event records engagement signals: page visits, active-tab dwell / focus time, highlighted text, and page content.
- Record **click-links**: when one page was opened by clicking a link on another page, the two events are linked.

**Section attention**
- Track **which sections of a page** the user engaged with, using scroll position, cursor position, and time spent on each section.
- Label each section as **Deep Read**, **Skimmed**, or **Skipped**.

**On-device filtering (Attention-Weighted Context Pruning)**
- Before anything goes to the cloud, the browser keeps highlighted text and deep-read sections in full and shortens skimmed sections to headings or short summaries.
- This improves AI accuracy and cuts AI cost by 60–80%.
- Raw attention signals (cursor and scroll data) **stay on the device**.

**Privacy controls**
- Never capture **incognito** windows.
- Never capture **sensitive domains** by default (banking, personal email).
- Let users add their own **custom excluded domains**.
- A clear, easy-to-reach **Capture On / Off** toggle.
- A separate **AI Processing On / Off** toggle.

### 5.2 Pillar 2 — Context-Preserved Bookmarking *(Collecting Nectar)*

- Fast, low-friction bookmarking to flag pages to read later or mark important finds to come back to.
- Automatically save the **`±5` browsing events before and after** the bookmark, with an option to browse more events around that time.
- Also attach **click-linked events** — pages that led to the bookmark or were opened from it by clicks — even if they fall outside the `±5` window.
- Let the user write their own **User Insight** (notes, takeaways, questions, or intent) on the bookmark.
- A bookmark is **always saved instantly**, even if AI is off, slow, busy, or fails.

### 5.3 Pillar 3 — Themes, Projects, Tasks, Roles & Access Control *(Apiaries & Hives)*

**Organization**
- Create and assign tags directly in QueinB — while saving a bookmark or from the dashboard:
    - **Theme** (required)
    - **Project** (required)
    - **Task** (optional)
- Share project insights with other people in the same Project or Theme.

**Two levels of privacy**

| Level | Options |
| :--- | :--- |
| **Bookmark** | `Private` — only the creator sees it · `Project-level` — everyone with access to the Project sees it |
| **Project** | `Personal` *(default)* — only the owner · `Private (Email Groups)` — shared with a chosen email list / group · `Public` — anyone can view read-only; only added members can contribute |

**Roles & permissions**
- The Project creator is the default **Project Admin** and can promote other added members to Admin.
- **Admins** manage Project visibility and membership.
- **Members** can add, edit, and delete *their own* bookmarks, but cannot change or delete anyone else's.

### 5.4 Pillar 4 — Living AI Knowledge Cards & Trail Summaries *(Honeycomb Cells)*

**What a Knowledge Card contains**

Each card has two parts:

| Part | Field | What It Is | How Often It Changes |
| :--- | :--- | :--- | :--- |
| **Page part** | **AI Summary** | 3–5 lines on what the page says | Generated once per page; reused across users |
| | **Key Claims** | The main facts or arguments on the page | Generated once per page; reused across users |
| **Personal part** | **Personal Takeaways** | What mattered *to you*, based on your highlights, deep reads, linked pages, and User Insight | Refreshed as you keep browsing |
| | **Key Concepts** | Topic labels, each with an importance weight based on your attention | Refreshed as you keep browsing |
| | **Reading Depth** | Skimmed / Moderate / Deep — how closely you read the page | Refreshed as you keep browsing |
| | **Connections** | How this card relates to your other cards in the same project | Refreshed with the project's cards |

**When cards are generated and refreshed**
- **On bookmark save** — the card is generated and **streams in live**.
- **After browsing continues** — when a new browsing event finishes that relates to the project (click-linked to a project bookmark, or clearly on the same topic), the personal part of the related cards is refreshed.
- **Project-wide refresh** — all of a user's Knowledge Cards in a project are refreshed **together in one pass**, so they stay consistent with each other and with the latest understanding.
- **Batched, not per-click** — refreshes are grouped (for example, once a browsing session settles) to stay within free-tier limits.

**Control & visibility**
- Clearly marked **"AI-drafted"**, with a "last updated" time. The card's creator can edit or regenerate it.
- **Edits are pinned:** any field the user has edited is never overwritten by a later refresh.
- The user's own **User Insight is never overwritten** by AI.
- Visibility follows the bookmark: a `Private` bookmark's Knowledge Card is also private.

**AI Trail Summaries**
- Each browsing event in the `±5` trail gets a short AI summary (one line: what the page was about and how much attention it got).
- The collapsed card shows a one-line AI summary of the whole trail, **including click-linked pages** outside the `±5` window.

### 5.5 Pillar 5 — Understanding Tab & Project Catch-Up Brief *(The Queen, Honey & the Waggle Dance)*

**Understanding Tab** *(one per user, per project — the worker's own view)*
- A dashboard tab that describes, **in plain words**, what the user has understood so far in the project, based on their browsing, attention, and Knowledge Cards.
- Written **relative to the project's goal and to the viewer** — for example: "You have a solid grasp of X, a partial view of Y, and haven't explored Z yet."
- Not a node graph. Concepts and their attention weights are used behind the scenes; the user sees readable text.
- **Correction feedback:** the user can mark statements as right or wrong, or rewrite them ("I actually understand X well", "Y is wrong"). Corrections are saved and **used in every future update**, so the AI keeps adjusting to the user.
- Updates after each Knowledge Card refresh.
- **Only the owner can see their own Understanding Tab.** Teammates see a user's understanding only through the Project Catch-Up Brief.

**Collective Understanding** *(the hive's honey)*
- QueinB Intelligence gathers the `Project-level` Knowledge Cards of all members and builds the project's **Collective Understanding** — what the team as a whole knows so far.

**Project Catch-Up Brief** *(the waggle dance — one per project)*
- Available to every member of a shared Project.
- Explains, and **streams in live**:
    1. **Collective understanding** — what the team as a whole understands about the project so far.
    2. **Where each member stands** — each member's part in that understanding, based on their Knowledge Cards and understanding history (what they've covered, what they're exploring now).
    3. **Your position** — what you know vs. the collective, and your gaps.
    4. **Suggested reading path** — an ordered list of teammates' `Project-level` cards to read first to close your gaps.
- Built **only from `Project-level` cards**. `Private` cards — and anything only in a person's private Understanding Tab corrections — are never included.
- Describes each member's contribution, **never ranks or scores** members.

### 5.6 Pillar 6 — Full-Tab Project Dashboard *(The Hive)*

- A full-tab workspace to browse `Private` and `Project-level` bookmark cards, organized by **Theme → Project → Task**.
- Each Project shows its bookmarks as scannable **tiles inspired by Airtable Cards**. Each tile shows:
    - The **link** and page title
    - The creator's **User Insight** (editable only by the creator)
    - The **AI Knowledge Card** (summary first, with details on expand, and a "last updated" time)
    - A **one-line trail summary** that expands to show the `±5` surrounding events and click-linked pages
- Clear signs of **ownership** (your cards are editable, teammates' cards are read-only) and **visibility** (`Private` / `Project-level`).
- Views for the **Understanding Tab**, **Project Catch-Up Brief**, **Share & Members** (Admins), and **Capture & Privacy Settings**.

### 5.7 Pillar 7 — Reliable & Affordable AI *(behind the scenes)*

- Every AI response comes back as **structured JSON** with a fixed shape.
- Each response is **checked** before it's shown. If something is wrong (broken JSON, missing fields, out-of-range values), QueinB pinpoints the problem, asks the AI to fix it, and retries automatically.
- If it still fails, the user sees a clear **"Couldn't generate — Retry"** state. The bookmark and the last good version of the card are always kept.
- **Temporary AI outages** (e.g., "model busy") are retried automatically after short waits.
- **No duplicate work:** the page part of a card (same URL + same content) is generated once and reused. Only the personal parts are generated per user.
- **Batched refreshes:** card refreshes are grouped per project instead of running on every single page visit.
- **Daily per-user AI limits** keep usage within free-tier quotas.

#### How AI works at the prototype stage

> In plain words: the browser cleans up the text, our Python code sends it to Google's AI, the answer streams back as JSON, and we check it before showing it.

```mermaid
flowchart LR
    A["Chrome extension: capture page + attention + click-links"] --> B["On-device filter (Chrome built-in AI / Gemini Nano)"]
    B --> C["Our Python functions"]
    C --> D["Gemini API (streaming JSON)"]
    D --> C
    C --> E["Check JSON + auto-fix if broken"]
    E --> F["Dashboard shows the result live"]
```

| AI Job | Model (Prototype) | Why |
| :--- | :--- | :--- |
| On-device text filtering | **Chrome Built-in AI (Gemini Nano)** | Free, instant, and keeps raw browsing data on the device |
| Knowledge Cards, project-wide card refresh & Trail Summaries | **Gemini Flash** (Google AI Studio free tier) | ₹0, fast, reliable JSON |
| Understanding Tab, Collective Understanding & Project Catch-Up Brief | **Gemini 4 Hydrogen** (falls back to Gemini Flash if busy) | Stronger reasoning for describing and comparing understanding |
| Concept embeddings behind the Understanding Tab | **`gemini-embedding-001`** (768 dimensions) | ₹0, compact storage |

- **Direct calls only:** our own Python functions call the Gemini API directly. **No OpenRouter** or other model routers.
- **How the AI "learns" from corrections:** at the prototype stage we do **not** retrain the model. Each user's corrections are saved and included in future prompts, so the AI's answers adapt to that user.
- **Building block already done:** [`gemini_json_stream.py`](./gemini_json_stream.py) shows streaming JSON, validation, error reports, auto-correction, and retries when the model is busy.
- **Privacy note:** Free-tier AI may use prompts to improve its models. During the prototype, use QueinB only for **non-sensitive research**. Move to a paid tier before inviting outside users.

### 5.8 Saved for Later

- **Export to Notion** (Project cards as Notion cards, respecting bookmark visibility).
- **Two-way sync** with project-management tools (Jira, Linear, Asana, Notion databases).
- **Bring Your Own Key (BYOK)** — users paste their own API key.
- **Pricing tiers & billing** (Cloud Free, Pro, Team, Enterprise).
- **Paid / premium models** and a multi-model router for scale.
- **Real model fine-tuning** on user corrections (the prototype uses saved corrections in prompts instead).
- **Theme-wide or cross-project** AI digests and semantic search (honey shared across the apiary).
- **Self-hosted / local open models.**
- **Comments, reactions, or live co-browsing** on shared cards.

### 5.9 Not Doing (Non-Goals)

- ❌ Replacing task or sprint tools — QueinB *links* research to projects; it isn't a Kanban or Gantt suite.
- ❌ Watching or exposing private browsing by default — Projects start `Personal`, bookmarks can stay `Private`, and excluded browsing is never captured.
- ❌ Monitoring, scoring, or ranking workers — the Queen serves the hive, it doesn't supervise it.
- ❌ Export or external sync of any kind.
- ❌ OpenRouter or third-party model routers.
- ❌ AI overwriting a user's own User Insight or any field the user has edited.
- ❌ AI reading or using another person's `Private` cards.
- ❌ Showing anyone else's Understanding Tab directly.
- ❌ Sending raw cursor or scroll activity to the cloud.
- ❌ Payments, subscriptions, or usage billing.
- ❌ A general chatbot — AI is only used for Knowledge Cards, trail summaries, the Understanding Tab, Collective Understanding, and the Project Catch-Up Brief.

---

## 6. Glossary

*Official product terms. Hive nicknames are shown in brackets where they apply.*

| Term | Meaning |
| :--- | :--- |
| **QueinB Intelligence** *(the Queen)* | The AI layer at the centre of each Project. It collects understanding from members' `Project-level` Knowledge Cards and produces the Collective Understanding and the Project Catch-Up Brief. |
| **Member / User** *(worker bee)* | A person researching on the web with QueinB. |
| **Browsing Event** | One record of browsing activity: a single website and the continuous stretch of time spent there, with engagement signals (visits, dwell / focus, highlights, page content). Never created for incognito or excluded domains. |
| **Click-Link** | A connection between two Browsing Events where one page was opened by clicking a link on the other. |
| **Section Attention** | How much a user engaged with one section of a page (from scroll, cursor, and time spent). Labeled **Deep Read**, **Skimmed**, or **Skipped**. |
| **Attention-Weighted Context Pruning** | Filtering done in the browser: highlights and deep-read sections are kept in full and skimmed parts are shortened before text is sent to the AI. |
| **Bookmark Entry** | A page the user saved, with its Context Window, User Insight, Theme / Project / Task tags, bookmark visibility, and Knowledge Card. |
| **Context Window (Browsing Trail)** | The `±5` browsing events just before and after a bookmark (expandable to browse further), plus click-linked events outside that window. |
| **User Insight** | The user's own note, takeaway, question, or intent on a bookmark. Written by the user only — never by AI. |
| **Theme** *(apiary)* | A high-level topic or strategic group, created in QueinB, that contains one or more Projects. |
| **Project** *(hive)* | A personal or shared goal that collects bookmarks. Its visibility is `Personal` (default), `Private (Email Groups)`, or `Public` (read-only for everyone; only added members contribute). |
| **Project Admin** | The Project creator, or any member promoted by an Admin. Admins manage visibility and membership. |
| **Project Member** | A person added to a shared Project who can add and manage their own bookmarks. |
| **Task** *(optional)* | A smaller work item or sub-goal inside a Project that a bookmark can be linked to. |
| **Bookmark Visibility** | `Private` (only the creator) or `Project-level` (everyone with access to the Project, and available to QueinB Intelligence for the Collective Understanding). |
| **Bookmark Tile (Card)** *(honeycomb cell)* | The Airtable-Card-style tile in the dashboard showing the link, User Insight, Knowledge Card, and expandable trail. |
| **Knowledge Card** | The AI-drafted part of a bookmark. Its **page part** (summary, key claims) is generated once per page; its **personal part** (takeaways, concepts, reading depth, connections) keeps refreshing. Always marked "AI-drafted". |
| **Project-Wide Card Refresh** | Updating all of a user's Knowledge Cards in a project together, in one pass, so they stay consistent with each other. Never overwrites user-edited fields. |
| **Personal Takeaway** | A point in a Knowledge Card written for a specific user, based on their highlights, deep reads, linked pages, and User Insight. |
| **Concept** | A topic label taken from a Knowledge Card, with an attention-based importance weight (0 to 1). Used behind the scenes. |
| **Reading Depth** | An overall label for how closely a user read a page: **Skimmed**, **Moderate**, or **Deep**. |
| **AI Trail Summary** | A one-line AI summary of a browsing event in the trail. |
| **Understanding Tab** | A private, per-user, per-project tab describing in plain words what the user has understood so far, relative to the project's goal. |
| **Understanding Correction** | Feedback a user gives on their Understanding Tab (confirm, reject, or rewrite a statement). Saved and used in all future AI updates for that user. |
| **Collective Understanding** *(honey)* | What the team as a whole understands about a project, built by QueinB Intelligence from members' `Project-level` Knowledge Cards. |
| **Project Catch-Up Brief** *(waggle dance)* | A project-level summary for members: the Collective Understanding, where each member stands in it, your own position and gaps, and a reading path. |
| **Reading Path** | An ordered list of teammates' `Project-level` cards to read to close your gaps. |
| **Streaming JSON** | An AI response that arrives piece by piece in a fixed structured format and is shown live as it arrives. |
| **Validation & Self-Correction** | Checking each AI response against its expected structure. If it's broken, the exact problem is sent back to the AI so it can fix it. |

---

## 7. Rules & Constraints

| Rule | What It Means |
| :--- | :--- |
| **Privacy by default** | New Projects start `Personal`. Bookmarks can stay `Private` even in shared Projects. Incognito, banking, personal email, and custom-excluded domains are never captured. Raw history is never shared without explicit `Project-level` sharing. Raw attention data stays on the device. AI can be switched off. |
| **The Queen serves, never watches** | QueinB Intelligence uses only the nectar workers bring into the hive (`Project-level` content) and exists to help the team understand — never to monitor, score, or rank members. |
| **Ownership is respected** | Members manage only their own bookmarks and Knowledge Cards. Only Admins change Project visibility or manage members. |
| **AI respects visibility** | AI outputs have the same visibility as their source. The Project Catch-Up Brief uses only `Project-level` cards. Understanding Tabs are private to their owner. |
| **User stays in control** | AI content is labeled, editable by the card's creator, and can be regenerated. User-edited fields are pinned. User Insight is never touched. Understanding corrections always win over AI guesses. |
| **Low-friction capture** | Bookmarking and tagging must be fast enough not to interrupt reading. AI work happens in the background and never blocks saving. |
| **Clean and scannable** | Tiles show the User Insight and AI summary up front. The trail and Knowledge Card details stay collapsed until expanded. |
| **Clean data, always** | No AI output is shown unless it passes validation. If a refresh fails, the last good version stays. |
| **₹0 prototype** | Free tiers only. Page parts of cards are generated once. Refreshes are batched per project. Daily per-user limits apply. |
| **Direct API calls** | Our own Python functions call the Gemini APIs. No OpenRouter. |

---

## 8. How We'll Know It Works (Success Signals)

1. Users can save a bookmark with an insight and tags **in seconds** without losing flow.
2. Revisiting a bookmark — or viewing a teammate's tile — immediately shows *what it is and why it mattered*, with the trail available on demand.
3. A Knowledge Card starts appearing within a few seconds of saving and finishes without the user waiting on it.
4. After more browsing, users notice their cards reflect what they learned since saving — and their own edits are never lost.
5. Users say their Understanding Tab describes what they know accurately, and it gets more accurate after they correct it.
6. **100%** of AI results shown in the app pass validation — no broken or half-filled cards.
7. A member can read the Project Catch-Up Brief and know where the team stands and what to read next in **under 2 minutes**.
8. Members feel the Collective Understanding represents the team fairly and never feel watched or ranked.
9. Access boundaries (`Private` vs. `Project-level`; `Personal` vs. `Email Groups` vs. `Public`; private Understanding Tabs) and Admin / Member permissions are strictly respected everywhere, including AI outputs.
10. The prototype runs at **₹0** AI cost during dogfooding.

---

## Sign-Off Gate

- [ ] Does this reflect my mental model of QueinB?
- [ ] Is the scope tight, with export and other items clearly saved for later?
- [ ] Are all terms defined consistently?
- [ ] Ready to create `UEP.md` from this PDP
