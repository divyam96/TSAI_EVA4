# QueinB — UI Guidelines & Material Design 3 System

> **Purpose:** Define the visual language, Material Design 3 (M3) color tokens, typography, shape, elevation, and surface anatomies shared across the Chrome extension (`S1`, `S5`) and the full-tab web dashboard (`S2`–`S8`).

- **Upstream Sources:** [`PDP.md`](./PDP.md) (`APPROVED`) + [`UEP.md`](./UEP.md) (`APPROVED`)
- **Design System:** **Material Design 3 (M3) — "Saffron Hive & Mandala Editorial"** — blending Tibetan Five-Element mineral pigments and calm *pecha* manuscript clarity with the organic warmth of a naturalist beehive.
- **Visual Discipline (90 / 8 / 2 Rule):**
  - **90% Pure White & Lokta-Beeswax Neutrals (`#FFFFFF`, `#FAF7F0`, `#F3EFE4`, `#1E1A16`)** so Bookmark Tiles, Local Wisdom notes, Understanding folios, and Wisdom Traces feel serene like handmade paper.
  - **8% Whisper-Soft Mineral Washes (`#FFF4D6` Saffron Honey, `#E5F5F0` Himalayan Turquoise, `#EAF2FD` Lapis Sky, `#FDECEF` Monastery Rose)** for active pills, `User Insight` callouts, AI synthesis blocks, and theme season chips.
  - **2% Focused Thangka Accents (`#9E5A00`, `#0E6F5C`, `#1E5AA8`, `#A3243B`)** reserved strictly for primary CTAs, live capture signals, external links, and alerts.

---

## 1. Color System (Tibetan Five-Element × Naturalist Hive M3 Palette)

### 1.1 Light Mode Tokens (Default — Pure White Canvas + Lokta-Beeswax Neutrals)

| M3 Token Role | Hex | Usage in QueinB |
| :--- | :--- | :--- |
| `primary` | `#9E5A00` | Primary CTAs (**Save Bookmark**, **Share**), active tab underline, focus rings |
| `onPrimary` | `#FFFFFF` | Text/icons on `primary` buttons |
| `primaryContainer` | `#FFF4D6` | Selected Project pill, `User Insight` & `AI-drafted` warm wash, `Emerging` theme pill, **Catch Up** tonal button |
| `onPrimaryContainer` | `#422400` | Text/icons inside `primaryContainer` |
| `secondary` | `#0E6F5C` | Active `Capturing` dot, `Deep Read`, `Email Group`, `Confirmed` corrections, `Deepening` theme season |
| `onSecondary` | `#FFFFFF` | Text/icons on `secondary` |
| `secondaryContainer` | `#E5F5F0` | Active `Capturing` pill, `Deep Read`, `Confirmed`, `Deepening` season fill |
| `onSecondaryContainer` | `#073D32` | Text/icons inside `secondaryContainer` |
| `tertiary` | `#1E5AA8` | External links, `Public` badge, `Click-linked` trail, `Bridging` cross-project theme pill |
| `onTertiary` | `#FFFFFF` | Text/icons on `tertiary` |
| `tertiaryContainer` | `#EAF2FD` | `Public` chip, `Click-linked` pill, `Bridging` theme season fill |
| `onTertiaryContainer` | `#0C2E5E` | Text/icons inside `tertiaryContainer` |
| `error` | `#A3243B` | Validation, retry alerts, `Disputed` corrections, `Contradiction` flag accent, destructive confirms |
| `onError` | `#FFFFFF` | Text/icons on `error` |
| `errorContainer` | `#FDECEF` | Inline error banners, `Disputed` badge, subtle contradiction callout |
| `onErrorContainer` | `#5C0E1D` | Text inside `errorContainer` |
| `background` / `surface` | `#FFFFFF` | Pure White dashboard canvas (`S2`, `S6`, `S7`, `S8`) & `S1` popover |
| `surfaceContainerLowest` | `#FFFFFF` | Airtable-style `Bookmark Tiles` (hover border `#DFC07A`), inputs, folio cards |
| `surfaceContainerLow` | `#FAF7F0` | Lokta-parchment left rail (`S2`), `S3` trail backdrop, `S7` Collective Understanding hero, `S8` Objective panel |
| `surfaceContainer` | `#F3EFE4` | Collapsed trail strip, `Local Wisdom` event strip, streaming shimmer base |
| `surfaceContainerHigh` | `#EAE3D5` | `Private`, `Personal`, `Skimmed`, `Dormant` season, and `Capture Paused` pills |
| `onSurface` | `#1E1A16` | Temple-ink charcoal primary prose |
| `onSurfaceVariant` | `#5E574D` | Secondary metadata, timestamps, URLs, neutral detour notes |
| `outline` | `#91887B` | Focused input borders, `Pinned` badge stroke, outlined buttons |
| `outlineVariant` | `#E5DDD0` | Hairline `1px` beeswax card borders, *pecha* dividers, timeline connectors |

### 1.2 Dark Mode Tokens (Optional Toggle — Butter-Lamp Obsidian)

| M3 Token Role | Hex | Usage in QueinB |
| :--- | :--- | :--- |
| `primary` / `onPrimary` | `#F2BC4B` / `#3B2000` | Butter-lamp saffron CTAs, active tabs, focus rings |
| `primaryContainer` / `onPrimaryContainer` | `#543000` / `#FFF1CC` | Active pills, `User Insight` wash, `Emerging` season |
| `secondary` / `onSecondary` | `#55C6AE` / `#00362B` | Luminous turquoise capture, `Deep Read`, `Deepening` season |
| `secondaryContainer` / `onSecondaryContainer` | `#0B4337` / `#D4F5EC` | `Capturing`, `Confirmed`, `Deepening` pills |
| `tertiary` / `onTertiary` | `#7EB2F7` / `#052A5E` | Lapis links, `Public`, `Click-linked`, `Bridging` season |
| `tertiaryContainer` / `onTertiaryContainer` | `#133463` / `#DCEAFF` | `Public`, `Click-linked`, `Bridging` pills |
| `error` / `onError` | `#F08094` / `#570A1B` | Alerts, `Disputed`, `Contradiction` accents |
| `errorContainer` / `onErrorContainer` | `#591423` / `#FFE2E7` | Retry banners & contradiction callouts |
| `surface` / `surfaceContainerLow` / `surfaceContainer` / `surfaceContainerHigh` | `#151210` / `#1D1916` / `#25211D` / `#302B25` | Warm incense-obsidian surface hierarchy |
| `onSurface` / `onSurfaceVariant` | `#F4EFE6` / `#B9B0A2` | Primary & secondary prose |
| `outline` / `outlineVariant` | `#80786C` / `#36302A` | Borders & timeline connectors |

---

## 2. Semantic State, Agent & Wisdom Season Badges

Color is **never** the sole indicator — every pill pairs a tonal container with an icon and explicit text label.

### 2.1 Capture, Guard-Bee & Agent Streaming States (`S1`, `S2`, `S5`, `S7`)

| State | Container Token | Content Token | Icon + Label Example |
| :--- | :--- | :--- | :--- |
| **Capturing (Active)** | `secondaryContainer` | `onSecondaryContainer` | Turquoise dot + `Capturing` |
| **Capture Paused** | `surfaceContainerHigh` | `onSurfaceVariant` | Pause icon + `Capture Paused` |
| **Guard Bees Excluded / Fail-Closed** | `primaryContainer` | `onPrimaryContainer` | Shield-alert icon + `Excluded` / `Paused — Capture anyway?` |
| **Agent Working (Bounded Loop)** | `surfaceContainer` + `.queinb-shimmer` | `onPrimaryContainer` | Soft spinning lotus/compass + human step label (e.g., `Step 2/5: Comparing shared cards…`) |
| **AI Paused / Quota Reached** | `surfaceContainerHigh` | `onSurfaceVariant` | Moon/Pause icon + `AI Paused` / `Daily AI limit reached` |
| **Error / Retry** | `errorContainer` | `onErrorContainer` | Alert icon + `Couldn't generate — Retry` |

### 2.2 Living Card, Local Wisdom & Latent Theme Season Badges (`S1`, `S2`, `S3`, `S6`, `S8`)

| State / Signal | Container Token | Content Token | Icon + Label |
| :--- | :--- | :--- | :--- |
| **Local Wisdom Packet** | `surfaceContainer` + `2px left saffron` | `onSurface` | Droplet/Sparkle icon + `Local Wisdom` |
| **AI-Drafted** | `primaryContainer` | `onPrimaryContainer` | Comb/Sparkle + `AI-drafted` |
| **Pinned User Edit** | `surfaceContainerLow` + `1px outline` | `onSurface` | Pin icon + `Pinned` |
| **Theme: Emerging (Latent)** | `primaryContainer` | `onPrimaryContainer` | Sprout/Sparkle + `Emerging` |
| **Theme: Deepening** | `secondaryContainer` | `onSecondaryContainer` | Layers + `Deepening` |
| **Theme: Bridging (Cross-Project)** | `tertiaryContainer` | `onTertiaryContainer` | Git-branch/Bridge + `Bridging` |
| **Theme: Dormant** | `surfaceContainerHigh` | `onSurfaceVariant` | Moon + `Dormant` |
| **Neutral Detour** | `surfaceContainerLow` + `1px outlineVariant` | `onSurfaceVariant` | Compass + `Detour toward theme` |
| **Claim Reinforcement / Contradiction** | `secondaryContainer` / `errorContainer` | `onSecondaryContainer` / `onErrorContainer` | Check / Scale icon + `Reinforced` / `Different views` |

---

## 3. Surface Anatomies (`S1`–`S8`)

- **`S1` Extension Popover (`400px`):** Pure white canvas with live Guard-Bee/Capture/AI pills, a quiet single-line **Wisdom Ribbon** (`bg-surface-low` with saffron dot: *"Objective: Strong · Latent Theme: Emerging"*), **Comb Organizer** pre-filled `Theme / Project / Task`, Saffron-margin `User Insight` box, and pinned `<1s` **Save Bookmark** button.
- **`S2` Project Dashboard Header:** Breadcrumb + Project title paired directly with a prominent **Catch Up** tonal button (when viewing cards), quiet **Refresh Understanding** button (Selective Synergy status pill), **Share & Members**, and M3 Primary Tabs strictly ordered: **`Catch-Up Brief` | `Cards` | `Understanding` | `Wisdom Trace`** (`Understanding` and `Wisdom Trace` show lock icons and hide for read-only `Public` visitors).
- **`S3` Card Detail & Local-Wisdom Trail Drawer (`520px–580px`):** Editable `User Insight`, Page Part vs. Personal Part (`Pinned` badges + Regenerate), and the `±5` + **Click-Linked** vertical timeline where **every event card includes its distilled `Local Wisdom` packet** (showing how it connected to the Honey and recent trail).
- **`S5` Settings + Capture Coach:** Capture/AI switches, deterministic + Intent-Aware Guard-Bee protections, 30-day Local Wisdom retention selector, custom excluded domains, daily AI quota meter, and a calm **Capture Coach** weekly card with one-click Undo on each learned adaptation.
- **`S6` Private Understanding Tab (`max-w-[740px]` Pecha Folio):** Lock banner (*"Private to you"*), *Solid Grasp / Partial View / Not Yet Explored* sections, and inline **Confirm / Rewrite / Dispute** controls showing subtle calibration shimmer while the **Understanding Calibration Agent** retunes weights.
- **`S7` Project Catch-Up Brief (`max-w-[920px]` Mandala Waggle Dance):** Live agent step progress bar (never raw JSON) → **1. Collective Understanding** hero card (with subtle **Reinforcements & Contradictions** sub-callout) → **2. Where Each Member Stands** (equal-weight unranked 2-column grid — zero scores/ranks) → **3. Your Position & Gaps** → **4. Suggested Reading Path**.
- **`S8` Private Wisdom Trace (`max-w-[920px]`):** Lock banner (*"Private to you — your detours and latent themes are never shared"*), top **"Pin a guiding question"** button, and two calm panels:
  1. **Objective Trace:** Chronological foraging timeline showing how recent Local Wisdom packets served the Project’s stated goal, with neutral detour pills.
  2. **Wisdom Theme Constellation:** Cards for each declared and decoded **Latent Wisdom Theme** showing its season pill (`Emerging` / `Deepening` / `Bridging` / `Dormant`), plain-words *why it intrigues you*, clickable evidence chips (bookmarks & unbookmarked detours), and inline **Confirm / Rename / Merge / Dismiss / Promote to New Hive** actions.

---

## 4. Typography, Shape, Motion & Accessibility

- **Fonts:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` (UI/body), `'Newsreader', Georgia, serif` (folio headings in `S6`, `S7`, `S8`), `'JetBrains Mono', ui-monospace, monospace` (domains, dwell, timestamps).
- **M3 Shape Scale:** `4px` micro-badges (`Pinned`, `AI-drafted`), `8px` buttons/inputs/chips, `12px` cards/popovers/constellation nodes, `16px` modals & drawers, `9999px` status & season pills.
- **Motion:** `cubic-bezier(0.2, 0, 0, 1)`, `150ms` micro-interactions, `250ms` drawer/accordion transitions, `1.6s` warm-parchment `.queinb-shimmer` for streaming/agent steps; honors `prefers-reduced-motion: reduce`.
- **Accessibility:** WCAG 2.1 AA (`>= 4.5:1` text, `>= 3:1` UI controls), full keyboard focus rings (`2px solid primary`), `Esc` closes overlays, and `aria-live="polite"` on streaming/agent progress surfaces (`S2`, `S6`, `S7`, `S8`).

---

## 5. Shared CSS Variables Reference

Uses the exact `--md-sys-color-*` and `--queinb-*` tokens defined in Section 1 (Light default on `:root`, *Butter-Lamp Obsidian* on `.dark`) plus `.queinb-shimmer`, shared across both `apps/extension` and `apps/web` via `@queinb/ui-tokens`.
