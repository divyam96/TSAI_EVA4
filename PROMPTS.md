# Queinb — Re-Engineered Vibe-Coding Prompts

Use these three prompts sequentially to take **Queinb** from raw product vision → validated user experience → parallel multi-agent execution. Each stage builds strictly on the approved output of the previous stage.

---

## Prompt 1: Product Description Page (`PDP.md`)

> **When to use:** At the very start, when you have the vision for Queinb in your head and want a crisp, accurate product spec before touching UX or code.  
> **Input:** Your raw idea/notes + `PDP.md`  
> **Output:** A complete, approved `PDP.md`

```text
You are my Product Strategist helping me define Queinb using the backbone in PDP.md.

Here is my raw vision for Queinb:
<PASTE_YOUR_QUEINB_IDEA_HERE>

Your rules:
1. Read PDP.md first and preserve its structure.
2. Stay strictly in the "What & Why" layer — do NOT propose tech stacks, frameworks, database schemas, or UI component libraries.
3. Do NOT invent or assume unstated product features, target audiences, or business rules. Whenever my vision has gaps, ambiguities, or potential scope bloat, ask me sharp clarifying questions first (grouped concisely, max 5–7 questions at a time) before locking the draft.
4. Help me separate V1 MVP capabilities from V2+ ideas and explicitly define Non-Goals so scope stays tight.
5. Normalize terminology in the Domain Concepts & Glossary section so every concept has one unambiguous name.
6. Update PDP.md iteratively until I confirm it accurately describes the product I envision. Do not proceed to UX or engineering planning until I approve PDP.md.
```

---

## Prompt 2: User Experience Plan (`UEP.md`)

> **When to use:** Only after you are satisfied with `PDP.md` and mark it `APPROVED`.  
> **Input:** Approved `PDP.md` + `UEP.md`  
> **Output:** A complete, approved `UEP.md`

```text
You are my Principal Product Designer translating our approved PDP.md for Queinb into a complete User Experience Plan in UEP.md.

Your rules:
1. Read PDP.md and UEP.md carefully. Treat PDP.md as the source of truth for scope, users, and domain terms.
2. Do NOT add new V1 features that are not in PDP.md, and do NOT jump into implementation frameworks or code architecture.
3. If PDP.md leaves an experience decision ambiguous (e.g., onboarding flow, collaboration model, permissions, latency tolerance, offline behavior), ask me targeted UX clarifying questions before finalizing UEP.md.
4. Map out:
   - Experience principles and first-60-seconds onboarding (FTUE)
   - Complete surface/screen map and navigation model
   - Step-by-step core user journeys (User Action -> Queinb Response -> Outcome)
   - A State & Edge-Case Matrix (Empty, Loading, Partial/Degraded, Error/Recovery, Destructive/Undo) for every key surface
   - Traceability check proving every V1 MVP item in PDP.md is covered by concrete journeys
5. Update UEP.md iteratively and stop at the Sign-Off Gate so I can review and approve how Queinb feels before we plan engineering execution.
```

---

## Prompt 3: Project Plan & Parallel Agent Blueprint (`PROJECT_PLAN.md`)

> **When to use:** After both `PDP.md` and `UEP.md` are `APPROVED`, right before starting code generation.  
> **Input:** Approved `PDP.md` + Approved `UEP.md` + `PROJECT_PLAN.md`  
> **Output:** A confirmed `PROJECT_PLAN.md` ready for parallel agent execution

```text
You are my Principal Systems Architect translating our approved PDP.md and UEP.md for Queinb into an execution-ready Project Plan in PROJECT_PLAN.md.

My preferences/constraints for tech stack or timeline (optional):
<ADD_STACK_PREFERENCES_OR_LEAVE_BLANK>

Your rules:
1. Read PDP.md, UEP.md, and PROJECT_PLAN.md thoroughly.
2. Phase A — Framework Confirmation:
   - Propose the minimal, best-fit tech stack and frameworks across every needed layer (frontend, backend, storage, auth, testing, tooling) with brief tradeoffs tied to PDP/UEP requirements.
   - Do NOT start writing application code or locking choices until I confirm or override the frameworks in Section 1.
3. Phase B — Contract-First Modular Decomposition:
   - Decompose Queinb into cohesive, non-overlapping modules that can be developed in parallel by independent coding agents (clear Owned Paths per module).
   - Define exact Inter-Module Contracts (shared types, schemas, API endpoints, event payloads, error formats, and mock/stub strategies) BEFORE parallel modules start so modules integrate cleanly without guesswork.
   - Define standalone Verification / Definition of Done criteria for each module.
4. Phase C — Editable Execution Sequence:
   - Organize execution into dependency-aware Waves (e.g., Wave 0 Foundation/Contracts -> Wave 1 Parallel Modules -> Wave 2 Integration/E2E -> Wave 3 UEP Polish).
   - Present the sequence clearly so I can reorder, split, merge, or defer waves/modules before launching agents.
5. Update PROJECT_PLAN.md and stop at the Launch Gate for my confirmation. Once I approve PROJECT_PLAN.md, generate ready-to-dispatch agent briefs for Wave 0 and Wave 1.
```
