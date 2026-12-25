# QueinB — The Living Hive
## A Kāvya-Inspired Concept Note on Agentic Browsing, Local Wisdom & the Wisdom Tracer

> *A flower holds nectar, yet nectar is not honey.*
> *Honey is born only when a bee remembers the hive, follows the wind of its own flight, and drinks deeply from the blossom before it.*

This note describes how **QueinB** evolves from a one-shot AI summarizer into a **living, agentic research hive** — written simply so any reader can grasp the entire vision in one sitting before it is woven into QueinB’s Product and Design specifications.

---

## 1. From Mirror to Living Bee (LLM vs. Agent)
## I. From Mirror to Living Bee

A plain AI is like a **still mirror**. Hold one webpage up to it, and it reflects a tidy summary. Take the page away, and the mirror remembers nothing. It cannot walk the garden, compare two flowers, or notice a pattern blooming across weeks.
A plain AI is like a still mirror. Hold one webpage before it, and it reflects a neat summary. Turn the page away, and the mirror forgets everything — it cannot walk the garden, compare two flowers, or notice a pattern quietly blooming across weeks of reading.

An **AI Agent** is a **living bee**. It carries:
- **Wings (Tools):** Safe actions it can take — searching your cards, reading a trail, checking a privacy gate.
- **Memory:** Recall of what it just discovered across steps.
- **Rhythm (A Bounded Loop):** *Look → Reflect → Act → Check*, stopping after a few measured steps so it never wanders endlessly or wastes effort.
An **AI Agent** is a living bee. It is the same underlying intelligence, now given three simple gifts: **wings** (safe tools to search your cards, read a trail, or check a privacy gate), **memory** (recall of what it has already examined across steps), and **rhythm** (a bounded loop — *look, reflect, act, check* — that always stops after a few measured steps so it never wanders endlessly or wastes effort).

---
Giving QueinB this agentic life transforms how knowledge moves through the app. In nature, a bee does not carry raw dew straight into a jar; the moment nectar (*makaranda*) enters the worker bee, gentle enzymes begin turning it toward sweetness on the flight home, before the colony cures many flights together into golden honey (*madhu*).

## 2. Nectar, Local Wisdom, and Honey
QueinB follows that same three-stage unfolding:

In nature, a bee does not carry raw dew straight into a jar. The moment nectar enters the worker bee, gentle enzymes begin turning it toward honey on the flight home. Inside the hive, the colony cures many flights together into golden honey that nourishes everyone.
- **Raw Nectar** is the untouched webpage — its text, the paragraphs where your gaze lingered, the sentences you highlighted, and the links you followed. It stays local in your browser.
- **Local Wisdom** is the first sweetness born inside the worker bee (the Chrome plugin) *in the moment* — a compact realization captured on every permitted visit, even on pages you never choose to bookmark.
- **Honey** is universal, enduring wisdom cured inside the hive across many sessions and teammates: your private **Understanding Tab**, your personal **Wisdom Themes**, and the team’s shared **Collective Understanding & Catch-Up Brief**.

Knowledge in QueinB follows the same three transformations:
Yet a single flower never tastes the same to every traveler. **Local Wisdom does not come from the webpage alone — it emerges where three living winds meet:**

| Stage | The Image | What It Is in QueinB |
| :--- | :--- | :--- |
| **1. Raw Nectar** *(Makaranda)* | Morning dew resting on one petal | The raw webpage — its text, the paragraphs you lingered on, the lines you highlighted, the links you clicked. Stays local in your browser. |
| **2. Local Wisdom** *(First Sweetness)* | Nectar transformed inside the worker bee mid-flight | The immediate realization of **this single browsing moment** — distilled on your device by the Chrome plugin, even on pages you never bookmark. |
| **3. Honey** *(Madhu — Universal Wisdom)* | Golden honey cured inside the comb | Enduring understanding refined across many sessions and teammates: your **Understanding Tab**, your **Wisdom Themes**, and the hive’s **Collective Understanding & Catch-Up Brief**. |
1. **Awareness of the Honey** — what your hive already understands, the Project’s stated objective, and the open questions still waiting for answers.
2. **Latent Concepts in the Existing Trail** — the quiet thread of curiosity building across the pages you just visited and clicked through.
3. **The Blossom at Hand** — the live page before your eyes, weighted by where your attention rested and what you highlighted.

### How Local Wisdom Is Born (The Three Winds)

A single flower does not taste the same to every traveler. **Local Wisdom emerges only where three living currents meet:**

1. **Awareness of the Honey:** What your hive already understands, the Project’s objective, and the questions still left unanswered.
2. **Latent Concepts in the Existing Trail:** The quiet melody forming across the pages you just visited and clicked through — the unspoken curiosity carrying you forward.
3. **The Blossom at Hand:** The live page before your eyes, shaped by where your attention rested and what you highlighted.

```mermaid
flowchart LR
    H["1. The Honey: Collective Wisdom & Open Gaps"] -->|"Scent of the hive"| W["Worker Bee: Chrome Plugin (On-Device)"]
    T["2. Existing Trail: Latent Concepts in Flight"] -->|"Momentum of curiosity"| W
    P["3. Current Page at Hand + Live Attention"] -->|"Deep reads & highlights"| W
    W --> L["Local Wisdom (attached to every permitted event)"]
    H["Honey: Collective Wisdom & Open Gaps"] -->|"Scent of the hive"| W["Worker Bee: Chrome Plugin (On-Device)"]
    T["Existing Trail: Emergent Latent Concepts"] -->|"Momentum of flight"| W
    P["Current Page at Hand + Live Attention"] -->|"Deep reads & highlights"| W
    W --> L["Local Wisdom (on every permitted event)"]
    L -->|"Sharpens the trail for the next page"| T
    L -->|"Shared Project-level nectar flows to Queen"| Q["Queen Bee: Cures & Evolves Honey"]
    Q --> H
```

Because the loop is alive, **the same webpage read a month later yields new Local Wisdom** — because the hive’s Honey has grown, and your trail has traveled further.
Because this loop breathes in both directions, the exact same webpage read a month later yields *different* Local Wisdom — because the hive’s Honey has matured, and your own trail has traveled further.

---

## 3. The Worker Bee’s Seven Senses (Agentic Capture)
## II. The Quiet Senses of the Worker Bee

Fixed rules (blocked websites, fixed 8-second timers) are like a **wooden fence** — reliable and necessary, yet blind to nuance. QueinB keeps that fence as a hard safety floor, and gives the Chrome plugin seven quiet, on-device senses:
Fixed rules — blocked domains, eight-second timers, fifteen-minute clocks — are like a sturdy wooden fence. They are fast, dependable, and private, so QueinB keeps them forever as a hard safety floor. Yet a fence cannot sense context. On top of that floor, small on-device agents inside Chrome (powered by local browser AI) give the worker bee quiet discernment without sending raw browsing data to the cloud.

1. **Local Wisdom Distiller:** Captures a compact Local Wisdom note on *every* permitted visit — even unbookmarked pages — so your browsing trail reads like a living chain of thought, not a pile of bare URLs.
2. **Intent-Aware Guard Bees:** Fixed lists block known banks and email, yet miss a private hospital portal or confidential doc. Guard-Bee agents sense sensitive pages locally and **fail closed** (refusing to record when unsure), asking once before ever letting a doubtful page in.
3. **Session Segmenter:** Groups tab-hopping and returning visits by *purpose* rather than an arbitrary clock — keeping each research journey whole.
4. **Adaptive Attention Reader:** Knows that a short poem and a dense treatise ask for different stillness. Learns *your* reading cadence (re-reads, pauses, highlights) while keeping raw cursor and scroll signals strictly inside Chrome.
5. **Journey Tracer:** Follows the real thread of discovery — searches, background tabs, copied links — turning scattered clicks into a clear path.
6. **Gentle Nudge:** When you linger deeply on a page that answers an open hive gap, it whispers once: *"Save this to your hive?"* — pre-filled, never auto-saved, and silent if declined.
7. **Noise Curator & Capture Coach:** Sweeps away two-second bounces and duplicate reloads, and offers a calm weekly reflection (*"41 private pages shielded · 3 nudges accepted"*) where every adaptation can be undone.
First, on every permitted page, the **Local Wisdom Distiller** captures that immediate, relational realization — turning even unbookmarked browsing into a coherent chain of thought rather than a pile of bare URLs. At the gate, **Intent-Aware Guard Bees** look beyond fixed banking and email lists to recognize sensitive pages like a health portal or a private document; whenever unsure, they *fail closed* (recording nothing) and gently ask once before ever letting a doubtful page in.

---
As you move across tabs, a **Session Segmenter** groups your visits by *purpose* rather than an arbitrary clock, while an **Adaptive Attention Reader** learns that a short essay and a dense paper ask for different stillness — adapting to your personal reading pace while keeping raw cursor and scroll movements strictly on your machine. A **Journey Tracer** weaves together searches, background tabs, and pasted links so the true path of discovery stays intact.

## 4. The Wisdom Tracer: Declared Paths & Unspoken Ragas
When you linger deeply on a page that answers an open hive gap, a **Gentle Nudge** may whisper once — *"Save this to your hive?"* — pre-filled yet never auto-saving, stepping back silently if dismissed. Meanwhile, a **Noise Curator** sweeps away two-second bounces and duplicate reloads, and a weekly **Capture Coach** offers a plain, reversible reflection of what the Guard Bees shielded and how your capture adapted.

Every traveler walks with two maps: the road written on paper, and the quiet pull of the heart. The **Wisdom Tracer** follows your Local Wisdom along both:
---

- **The Declared Path (Project Objective):** Shows how your foraging serves the Project’s stated goal. Detours are never judged as distraction — they are noted gently as explorations.
- **Latent Wisdom Themes (The Unspoken Raga):** In Indian music, a *raga* is not always announced; you recognize it when certain notes keep returning until a mood appears. In the same way, your deepest curiosities often never exist in any Project objective on day one.
## III. The Wisdom Tracer: Declared Paths & Unspoken Ragas

When high-attention detours and unmapped Local Wisdom moments repeat across weeks — say, a bee-dance study in one hive, a distributed-systems note in another, and a Sunday essay on monastic debate — the **Wisdom Tracer Agent** wakes in a brief, bounded loop to decode the hidden thread:
Every researcher walks with two maps: the road written down on paper, and the deeper pull of curiosity. The **Wisdom Tracer** follows your Local Wisdom along both.

> **Decoded Latent Theme:** *"How groups find harmony without anyone watching over them."*
> *(Emergent across 2 Projects and 1 unbookmarked detour)*
Along the **Declared Path**, it traces how your foraging serves a Project’s stated objective — highlighting what is well-supported, what remains thin, and where you wandered into a detour. Detours are never treated as failure; they are held neutrally as exploration.

Each theme lives through natural seasons: **Emerging** *(first cluster)* → **Deepening** *(growing resonance)* → **Bridging** *(linking multiple hives)* → **Promoted** *(turned into its own Project with one click)* or **Dormant**.
Along the second track lie **Latent Wisdom Themes** — and they count just as much. In Indian music, a *raga* need not be announced by name; you recognize it when certain notes keep returning until a distinct mood emerges. In the same way, your most meaningful intellectual themes are often absent from any Project objective on day one.

**How you feel it in QueinB:**
- A **quiet single-line ribbon** in the extension popover (*"Objective: Strong · Latent Theme: Emerging"*).
- A **Wisdom Trace view** in the dashboard showing your Objective Trace and your Theme Constellation — where you can **Confirm, Rename, Merge, Dismiss, or Promote** any theme at will.
When high-attention detours and unmapped Local Wisdom moments recur across weeks — perhaps a study of Himalayan bee dances in one hive, a distributed-systems article in another, and a Sunday essay on monastic debate never even bookmarked — the **Wisdom Tracer Agent** wakes in a brief, bounded loop. It gathers those unmapped fragments, compares their evidence, and decodes the hidden thread: *"How groups find harmony without anyone watching over them."*

---
Decoded themes move through natural seasons — **Emerging** as a first cluster, **Deepening** with new nectar, **Bridging** multiple Projects, and either **Promoted** into a new Project hive with one click or resting **Dormant**. In daily use, you feel this lightly: a single-line ribbon in the extension popover (*"Objective: Strong · Latent Theme: Emerging"*) and a calm **Wisdom Trace** view in the dashboard where you can confirm, rename, merge, dismiss, or promote any theme at will.

## 5. The Queen & Her Court (Hive-Level Agents)

Once `Project-level` nectar enters the hive, five collaborative agents take over where a single prompt would strain:

- **Queen Bee Synthesis Agent *(Catch-Up Brief)*:** Instead of swallowing 100 cards in one gulp, the Queen explores the hive step by step — searching shared cards, reading trails, spotting where teammates reinforce or contradict each other — and pours a clear **Project Catch-Up Brief**.
- **Selective Synergy Agent *(Living Cards)*:** Refreshes only the few cards truly touched by new foraging, leaving your `Pinned` edits untouched.
- **Scout Bee Agent *(Proactive Discovery)*:** When an `unexplored` gap remains, the Scout Bee safely checks an unread citation or live reference (obeying Guard Bees) and suggests the next flowers to visit.
- **Comb Organizer Agent *(Effortless Tagging)*:** Looks up your actual `Themes / Projects / Tasks` and suggests the right cell the moment you open the popover.
- **Understanding Calibration Agent *(Learning From You)*:** When you dispute or rewrite a line on your Understanding Tab, it traces *why* the hive misread you and gently retunes your personal concept weights.

---

## 6. Five Vows of the Hive (Privacy & Discipline)
## IV. The Queen’s Court, Five Vows & the Road Ahead

1. **On-Device First:** Raw pages, scroll, and cursor dwell stay in Chrome; only distilled, permitted meaning travels.
2. **Walls Built in Stone, Not Promises:** `Private` bookmarks and private `Understanding Tabs` are blocked inside the agent’s tools themselves — the Queen can never accidentally read what you kept private.
3. **Fail Closed:** Whenever privacy or JSON validation is uncertain, QueinB pauses cleanly rather than leaking or showing broken data.
4. **The Queen Serves, Never Watches:** Your Local Wisdom, detours, and Latent Themes are strictly yours. No worker is ever scored, graded, or ranked.
5. **Light on the Earth (₹0 Prototype):** Routine matching runs on local models and compact embeddings; cloud agents (direct Gemini Flash & Gemini 4 Hydrogen, no OpenRouter) wake only in short, batched loops.
Once `Project-level` nectar enters a shared hive, five collaborative agents step in where a single prompt would falter. Instead of swallowing a hundred cards in one gulp, the **Queen Bee Synthesis Agent** explores the hive step by step — searching shared cards, reading trails, and noting where teammates reinforce or contradict each other — before pouring a clear **Project Catch-Up Brief**. When new foraging settles, a **Selective Synergy Agent** refreshes only the handful of cards genuinely affected, leaving your `Pinned` edits untouched. If an `unexplored` gap lingers, a **Scout Bee** safely checks an unread citation (obeying Guard Bees) to suggest the next flowers to visit. Inside the popover, a **Comb Organizer** looks up your real `Themes`, `Projects`, and `Tasks` to pre-fill the right cell, while an **Understanding Calibration Agent** listens whenever you dispute or rewrite a line on your Understanding Tab — tracing *why* the hive misread you and retuning your personal concept weights.

---
Everything rests on **five simple vows**:
- **On-device first:** Raw pages, scroll, and cursor dwell stay in Chrome; only distilled, permitted meaning travels.
- **Privacy in stone, not promises:** `Private` bookmarks and `Understanding Tabs` are blocked inside the agents’ tools themselves, so the Queen can never accidentally read what you kept private.
- **Fail closed:** Whenever privacy or JSON validation is uncertain, QueinB pauses cleanly rather than leaking or showing broken output.
- **The Queen serves, never watches:** Your Local Wisdom, detours, and Latent Themes belong strictly to you — no worker is ever scored, graded, or ranked.
- **Light on the earth (₹0 prototype):** Local models and compact embeddings handle routine matching; direct cloud calls (Gemini Flash and Gemini 4 Hydrogen, with no OpenRouter) wake only in short, batched loops.

## 7. Weaving This Into QueinB’s Design Later

When ready to integrate into the core specs:
- **`PDP.md`:** Add the 3-stage model (*Raw Nectar → Local Wisdom → Honey*), the 3-force triad, Agentic Capture, and the Wisdom Tracer.
- **`UEP.md`:** Add the quiet `S1` Wisdom Ribbon, the `S8` Wisdom Trace view, live agent step labels on streaming briefs, and the `S5` Capture Coach.
- **`UI_GUIDELINES.md`:** Extend the *Saffron Hive & Mandala Editorial* palette with gentle pills for Local Wisdom and Latent Theme seasons (`Emerging`, `Deepening`, `Bridging`, `Dormant`).
- **Rollout Order:** Start with the **Queen Bee Synthesis Agent** (backend) → **Local Wisdom Distiller & Intent-Aware Guard Bees** (extension) → **Wisdom Tracer** (mock-first UI + batched agent) → **Scout, Comb & Calibration Agents**.
When ready to fold into QueinB’s design, this vision integrates cleanly in four calm steps: updating `PDP.md`, `UEP.md`, and `UI_GUIDELINES.md` with the three-stage wisdom model, the quiet `S1` ribbon, and the `S8` Wisdom Trace view — then building the **Queen Bee Synthesis Agent** first, followed by the **Local Wisdom Distiller & Intent-Aware Guard Bees**, the mock-first **Wisdom Tracer**, and finally the **Scout, Comb, and Calibration** agents.
