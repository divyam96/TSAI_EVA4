# Queinb — User Experience Plan (UEP)

> **Purpose:** Translate the approved [PDP.md](./PDP.md) into a concrete blueprint of how Queinb is experienced end-to-end by users.  
> **Upstream Source:** [PDP.md](./PDP.md) *(every flow here should trace back to an MVP capability in the PDP)*.  
> **Rule:** Focus on user perception, surfaces, states, flows, and feedback — not implementation frameworks.  
> **Status:** `DRAFT` *(change to `APPROVED` once flows and edge cases feel right)*

---

## 1. Experience Principles & Feel
- **Experience Tenets (3–5 rules guiding every screen/interaction):**
  1. `[e.g., Zero-setup value: user sees real utility within 30 seconds]`
  2. `[e.g., Progressive disclosure: simple by default, power tools on demand]`
  3. `[e.g., Reversible actions: undo over confirmation modals wherever safe]`
- **Tone & Visual/Interaction Personality:** `[e.g., Calm, crisp, keyboard-first, playful, editorial, high-density utility]`

---

## 2. Entry Points & First-Time User Experience (FTUE)
- **How a User Arrives:** `[Landing / Auth / CLI init / Deep link / Import]`
- **First 60 Seconds (Cold Start → First "Aha!" Moment):**
  1. `[Step 1: What they see first]`
  2. `[Step 2: Minimal input or sample state provided]`
  3. `[Step 3: First meaningful result]`
- **Returning User Experience:** `[What changes on repeat visits — resumed workspace, recent items, notifications]`

---

## 3. Information Architecture & Surface Map
List every primary screen, view, modal, or command surface and how users move between them.

| Surface / View ID | Name | Purpose | Reached From | Leads To | PDP Pillar Ref |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `S1` | `[e.g., Home / Workspace]` | `[Primary workspace]` | `[Entry / Nav]` | `[S2, S3]` | `[Pillar 1]` |
| `S2` | `[e.g., Detail / Editor]` | `[Core creation/inspection]` | `[S1]` | `[S1, S4]` | `[Pillar 2]` |
| `S3` | `[e.g., Settings / Account]` | `[Preferences & data]` | `[Nav]` | `[S1]` | `[Constraints]` |

### Navigation Model
- `[Describe global nav, contextual actions, keyboard shortcuts, or command palette if applicable]`

---

## 4. Core User Journeys (Step-by-Step)
Document each critical MVP workflow from trigger to completion.

### Journey 1: `[Core Loop Name — maps to PDP Pillar X]`
- **Actor:** `[Primary User]`
- **Trigger:** `[What prompts the user to start]`
- **Preconditions:** `[What must already be true]`
- **Happy Path:**
  1. **User:** `[Action]` → **Queinb:** `[Immediate system response & UI change]`
  2. **User:** `[Action]` → **Queinb:** `[System response]`
  3. **User:** `[Action]` → **Queinb:** `[Final outcome & confirmation]`
- **Exit / Success State:** `[What the user now has and where they land]`
- **Alternate / Shortcut Paths:** `[e.g., Keyboard shortcut, bulk action, drag-and-drop]`

### Journey 2: `[Secondary Flow Name]`
- **Actor:** `[User]`
- **Trigger:** `[Trigger]`
- **Happy Path:**
  1. `[Step 1]`
  2. `[Step 2]`
- **Exit / Success State:** `[Outcome]`

---

## 5. State & Edge-Case Matrix
Every primary surface/journey must specify non-happy-path states so agents never leave blank screens or silent failures.

| Surface / Journey | Empty State | Loading / In-Progress | Partial / Degraded | Error / Recovery | Destructive / Irreversible |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `[S1 / Journey 1]` | `[Clear CTA + sample/guidance]` | `[Skeleton / optimistic UI / progress]` | `[What still works]` | `[Human-readable cause + retry/fix]` | `[Undo toast or explicit confirm]` |
| `[S2 / Journey 2]` | `[...]` | `[...]` | `[...]` | `[...]` | `[...]` |

---

## 6. Interaction, Feedback & Responsiveness Specs
- **Latency & Perceived Speed:**
  - Optimistic updates for `[actions]`
  - Explicit progress/streaming indicators for operations taking `>300ms`
- **Feedback Channels:** `[Inline validation, status badges, toasts, sound/haptics, CLI stdout]`
- **Device / Viewport & Input Targets:** `[Desktop-first / Mobile-responsive / Keyboard-navigable / Touch targets]`
- **Accessibility Baseline:** `[Semantic landmarks, focus management, contrast, screen-reader labels, reduced motion]`

---

## 7. PDP-to-UEP Traceability Check
Verify complete coverage of [PDP.md](./PDP.md) MVP capabilities before moving to `PROJECT_PLAN.md`:
- [ ] `[PDP Pillar 1.1]` → covered by `[Surface / Journey]`
- [ ] `[PDP Pillar 1.2]` → covered by `[Surface / Journey]`
- [ ] `[PDP Pillar 2.1]` → covered by `[Surface / Journey]`
- [ ] No unrequested V2 scope or non-goals leaked into V1 journeys

---

## Sign-Off Gate
- [ ] Can I walk through every core user journey end-to-end without ambiguity?
- [ ] Are empty, loading, and error states explicitly defined?
- [ ] Am I ready to select frameworks and break this into parallel engineering modules?
