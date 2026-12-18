# QueinB — UI Guidelines & Material Design 3 System

> **Purpose:** Define the visual language, Material Design 3 (M3) color system, typography, shape, elevation, and component conventions shared across the Chrome extension (`S1`, `S5`) and the full-tab web dashboard (`S2`–`S7`).

- **Upstream Sources:** [`PDP.md`](./PDP.md) (`APPROVED`) + [`UEP.md`](./UEP.md) (`APPROVED`)
- **Design System:** **Material Design 3 (M3) — "Saffron Hive & Mandala Editorial"** — blending the mineral pigment palette and calm manuscript clarity of **Tibetan Buddhism & Buddhist mythology** with the organic, structured warmth of a **naturalist beehive**.
- **Visual Discipline (90 / 8 / 2 Rule):**
  - **90% Pure White & Lokta-Beeswax Neutrals (`#FFFFFF`, `#FAF7F0`, `#F3EFE4`, `#1E1A16`)** so Bookmark Tiles, `User Insight` notes, and long-form `Understanding Tab` / `Catch-Up Brief` folios feel serene like handmade paper.
  - **8% Whisper-Soft Mineral Washes (`#FFF4D6` Saffron Honey, `#E5F5F0` Himalayan Turquoise, `#EAF2FD` Lapis Sky, `#FDECEF` Monastery Rose)** for active pills, `User Insight` callouts, AI insight blocks, and status chips.
  - **2% Focused Thangka Accents (`#9E5A00`, `#0E6F5C`, `#1E5AA8`, `#A3243B`)** reserved strictly for primary actions, active capture signals, external links, and alerts.

---

## 1. Color System (Tibetan Five-Element × Naturalist Hive M3 Palette)

### 1.1 Aesthetic Direction: Five-Element Harmony Meets the Beehive

Traditional Tibetan *thangka* art and prayer flags balance **five elemental pigments** — White (purity/space), Saffron-Gold (earth/wisdom), Green-Turquoise (water/living growth), Lapis Blue (sky/openness), and Maroon-Crimson (fire/compassionate protection). Mapped directly onto the **naturalist beehive** and **Material Design 3**, these five pigments create a calm, composed research workspace without visual fatigue:

| Tibetan & Buddhist Inspiration | Naturalist Beehive Parallel | Evolved UI Hue | M3 Role |
| :--- | :--- | :--- | :--- |
| **Monastic Saffron (*Ser-po*)** — wisdom, earth, equanimity | **Queen Bee Royal Honey & Beeswax** — collected nectar & preservation | **Sacred Saffron Honey** (`#9E5A00` / `#D98A00`) | `primary` (Primary CTAs, active nav, `User Insight` & AI nectar accents, focus rings) |
| **Sacred Turquoise (*Gyu*) & Forest Green (*Jang-khu*)** — living growth, water, harmony | **Meadow Foraging & Living Hive** — active browsing & collaboration | **Himalayan Turquoise-Jade** (`#0E6F5C`) | `secondary` (Active `Capturing`, `Deep Read`, `Email Group` sharing, `Confirmed` corrections) |
| **Thangka Lapis Lazuli (*Thing-ga*)** — vast sky, clarity, open dharma | **Open Sky & Flight Paths** — outbound links, click-links, public hives | **Lapis Sky Indigo** (`#1E5AA8`) | `tertiary` (External URLs, `Public` project badge, Click-Link indicators) |
| **Monastery Robe Maroon (*Mar-po*)** — protection, mindful boundary | **Guard Bees at the Hive Entrance** — validation alerts, destructive stops | **Monastery Crimson-Maroon** (`#A3243B`) | `error` (Validation, failed AI/sync retry banners, destructive confirmations) |
| **Lokta Manuscript Paper & Temple Ink** — space (*Nam-kha*), clarity | **Unbleached Beeswax & Comb Hairlines** — quiet structure | **Temple Ink (`#1E1A16`) on Pure White (`#FFFFFF`) & Parchment (`#FAF7F0`)** | `onSurface` & `surface` hierarchy |

### 1.2 Light Mode Tokens (Default — Pure White Canvas + Lokta-Beeswax Neutrals)

| M3 Token Role | Hex | Usage in QueinB |
| :--- | :--- | :--- |
| `primary` | `#9E5A00` | Primary CTAs (**Save Bookmark**, **Sign In**, **Share**), active tab indicator, focus rings |
| `onPrimary` | `#FFFFFF` | Text/icons on `primary` buttons |
| `primaryContainer` | `#FFF4D6` | Selected `Theme`/`Project` pill, active left-rail item, `User Insight` & `AI-drafted` warm wash |
| `onPrimaryContainer` | `#422400` | Text/icons inside `primaryContainer` |
| `secondary` | `#0E6F5C` | Active `Capturing` dot/icon, `Deep Read` indicator, `Private (Email Groups)` icon, `Confirmed` state |
| `onSecondary` | `#FFFFFF` | Text/icons on `secondary` |
| `secondaryContainer` | `#E5F5F0` | Active `Capturing` pill, collaborator chips, `Deep Read` & `Confirmed` pill fill |
| `onSecondaryContainer` | `#073D32` | Text/icons inside `secondaryContainer` |
| `tertiary` | `#1E5AA8` | External source links, `Public` badge text/icon, Click-Link connector accents |
| `onTertiary` | `#FFFFFF` | Text/icons on `tertiary` |
| `tertiaryContainer` | `#EAF2FD` | `Public` project chip fill, Click-Linked page badge background |
| `onTertiaryContainer` | `#0C2E5E` | Text/icons inside `tertiaryContainer` |
| `error` | `#A3243B` | Failed save/AI/load alerts, invalid email/domain validation, destructive confirm buttons |
| `onError` | `#FFFFFF` | Text/icons on `error` |
| `errorContainer` | `#FDECEF` | Inline error banners (**Retry Save**, **Couldn't generate — Retry**), `Disputed` correction tint |
| `onErrorContainer` | `#5C0E1D` | Text inside `errorContainer` |
| `background` / `surface` | `#FFFFFF` | **Pure White** full-tab dashboard (`S2`, `S6`, `S7`) canvas & `S1` popover background |
| `surfaceContainerLowest` | `#FFFFFF` | Airtable-style `Bookmark Tile` cards (hover border `#DFC07A`), form inputs, folio cards |
| `surfaceContainerLow` | `#FAF7F0` | Warm Lokta-parchment left navigation rail (`S2`), `S3` extended trail & click-link backdrop |
| `surfaceContainer` | `#F3EFE4` | Collapsed 1-line AI trail strip, rail hover states, streaming skeleton shimmer base |
| `surfaceContainerHigh` | `#EAE3D5` | `Private` / `Personal` / `Skimmed` neutral pills, `Capture Paused` chip |
| `onSurface` | `#1E1A16` | Temple-ink charcoal: card titles, `User Insight`, `Understanding Tab` & `Catch-Up Brief` prose |
| `onSurfaceVariant` | `#5E574D` | Secondary metadata, timestamps, URLs, helper text, `AI-drafted` secondary label |
| `outline` | `#91887B` | Focused input borders, outlined button strokes, `Pinned` edit badge border |
| `outlineVariant` | `#E5DDD0` | Hairline `1px` beeswax card borders, section dividers, `±5` timeline connector line |

### 1.3 Dark Mode Tokens (Optional Toggle — Butter-Lamp Obsidian)

Inspired by a quiet monastery sanctuary lit by warm butter lamps — deep obsidian surfaces that protect the eyes during evening research without harsh neon glare.

| M3 Token Role | Hex | Usage in QueinB |
| :--- | :--- | :--- |
| `primary` | `#F2BC4B` | Luminous butter-lamp saffron CTAs, active tab indicator, focus rings |
| `onPrimary` | `#3B2000` | Text/icons on `primary` |
| `primaryContainer` | `#543000` | Selected pills, `User Insight` & `AI-drafted` warm wash |
| `onPrimaryContainer` | `#FFF1CC` | Text/icons inside `primaryContainer` |
| `secondary` | `#55C6AE` | Luminous turquoise active capture, `Deep Read`, `Email Group`, `Confirmed` |
| `onSecondary` | `#00362B` | Text/icons on `secondary` |
| `secondaryContainer` | `#0B4337` | Active `Capturing` pill, collaborator chips |
| `onSecondaryContainer` | `#D4F5EC` | Text/icons inside `secondaryContainer` |
| `tertiary` | `#7EB2F7` | Lapis sky external links, `Public` chip, Click-Link accents |
| `onTertiary` | `#052A5E` | Text/icons on `tertiary` |
| `tertiaryContainer` | `#133463` | `Public` project chip & Click-Link pill fill |
| `onTertiaryContainer` | `#DCEAFF` | Text/icons inside `tertiaryContainer` |
| `error` | `#F08094` | Error states, validation text, destructive actions |
| `onError` | `#570A1B` | Text/icons on `error` |
| `errorContainer` | `#591423` | Inline retry/error banners |
| `onErrorContainer` | `#FFE2E7` | Text inside `errorContainer` |
| `background` / `surface` | `#151210` | Warm incense-obsidian dark mode canvas |
| `surfaceContainerLowest` | `#100E0C` | Recessed input fields |
| `surfaceContainerLow` | `#1D1916` | Left navigation rail, `S3` context panel |
| `surfaceContainer` | `#25211D` | `Bookmark Tile` cards, `S1` popover, folio containers |
| `surfaceContainerHigh` | `#302B25` | Modals (`S4`), drawers (`S3`), hover containers, neutral pills |
| `onSurface` | `#F4EFE6` | Primary titles, `User Insight`, and folio prose |
| `onSurfaceVariant` | `#B9B0A2` | URLs, timestamps, metadata |
| `outline` | `#80786C` | Input borders |
| `outlineVariant` | `#36302A` | Card borders, hairline dividers, timeline connectors |

---

## 2. Styling Motifs: Naturalist Hive × Tibetan Editorial

Use these motifs **with restraint** — they give QueinB its unmistakable soul without ever competing with the user's research:

1. **Hexagonal Honeycomb Geometry (`⬡`):** Used subtly for the QueinB mark, empty-state illustrations, and small decorative anchors next to `Collective Understanding` ("the hive's honey"). Never tile noisy honeycomb wallpaper over reading canvases.
2. **Mandala Concentric Hierarchy (`S7` Catch-Up Brief):** In the `Project Catch-Up Brief`, place **Collective Understanding** at the visual centre/top as a serene lotus-parchment hero card, surrounded by equal-weight **Member Contribution** cards — reinforcing that *the Queen serves the whole hive and never ranks or scores workers*.
3. **Pecha Manuscript Proportions (`S6` & `S7`):** Long-form prose in the `Understanding Tab` and `Catch-Up Brief` uses generous vertical breathing room, clean `1px` `outlineVariant` horizontal rules (like traditional *pecha* folio dividers), and a `680px–760px` max reading width.
4. **Saffron Margin Bar:** Just as scholars annotate manuscripts in the margin, every `User Insight` block carries a `2.5px` left bar in Saffron Honey (`#D98A00`), visually separating human insight from AI-drafted text at a glance.

---

## 3. Semantic State, AI & Badge Mapping

Per `UEP.md` accessibility rules, **color is never the sole indicator** — every status, visibility, and AI pill pairs a tonal container with an icon and explicit text label.

### 3.1 Capture, Guard-Bee Privacy & AI System States (`S1`, `S5`, `S2`)

| State | Container Token | Content Token | Icon + Label Example |
| :--- | :--- | :--- | :--- |
| **Capturing (Active)** | `secondaryContainer` | `onSecondaryContainer` | Turquoise dot + `Capturing` |
| **Capture Paused (Off)** | `surfaceContainerHigh` | `onSurfaceVariant` | Pause icon + `Capture Paused` |
| **Excluded (Guard Bees)** | `primaryContainer` | `onPrimaryContainer` | Shield-off icon + `Excluded (Incognito / Banking / Custom)` |
| **AI Processing On** | `primaryContainer` | `onPrimaryContainer` | Comb/Sparkle icon + `AI On` |
| **AI Processing Off / Quota Reached** | `surfaceContainerHigh` | `onSurfaceVariant` | Moon/Pause icon + `AI Paused` / `Daily AI limit reached` |
| **Batched Project Refresh** | `surfaceContainer` | `onSurfaceVariant` | Subtle spinning lotus/ring + `Refreshing project understanding…` |
| **Save / AI / Sync Error** | `errorContainer` | `onErrorContainer` | Alert icon + `Retry Save` / `Couldn't generate — Retry` |

### 3.2 Visibility, Ownership & Role Badges (`S1`, `S2`, `S4`, `S6`)

| Concept | Level | Container Token | Content Token | Icon + Label |
| :--- | :--- | :--- | :--- | :--- |
| `Private` | Bookmark / `S6` Tab | `surfaceContainerHigh` | `onSurfaceVariant` | Lock icon + `Private` / `Private to you` |
| `Project-level` | Bookmark Entry | `primaryContainer` | `onPrimaryContainer` | Hexagon/Layers icon + `Project-level` |
| `Personal` | Project | `surfaceContainerHigh` | `onSurfaceVariant` | User icon + `Personal` |
| `Private (Email Groups)` | Project | `secondaryContainer` | `onSecondaryContainer` | Users/Mail icon + `Email Group` |
| `Public` | Project | `tertiaryContainer` | `onTertiaryContainer` | Globe icon + `Public (Read-Only)` |
| `Project Admin` | Role | `primaryContainer` | `onPrimaryContainer` | Shield icon + `Admin` |
| `Teammate Card` | Ownership | `surfaceContainer` | `onSurfaceVariant` | Eye icon + `Read-only` |

### 3.3 Living Knowledge Card & Understanding Badges (`S2`, `S3`, `S6`)

| State / Signal | Container Token | Content Token | Icon + Label |
| :--- | :--- | :--- | :--- |
| **AI-Drafted Content** | `primaryContainer` | `onPrimaryContainer` | Small comb/sparkle + `AI-drafted` |
| **Pinned User Edit** | `surfaceContainerLow` + `1px outline` | `onSurface` | Pin icon + `Pinned` (protected from refreshes) |
| **Deep Read** | `secondaryContainer` | `onSecondaryContainer` | Book-open icon + `Deep Read` |
| **Moderate Read** | `primaryContainer` | `onPrimaryContainer` | Eye icon + `Moderate` |
| **Skimmed** | `surfaceContainerHigh` | `onSurfaceVariant` | Fast-forward icon + `Skimmed` |
| **Click-Linked Page** | `tertiaryContainer` | `onTertiaryContainer` | Link-arrow icon + `Click-linked` |
| **Understanding Confirmed** | `secondaryContainer` | `onSecondaryContainer` | Check icon + `Confirmed` |
| **Understanding User-Corrected** | `primaryContainer` | `onPrimaryContainer` | Pen icon + `User-corrected` |
| **Understanding Disputed** | `errorContainer` | `onErrorContainer` | X-circle icon + `Disputed` |

---

## 4. Key Surface Anatomies

### 4.1 Bookmark Tile & Living Knowledge Card (`S2`, `S3`)
- **Card Surface (`S2`):** Pure white `#FFFFFF` (`surfaceContainerLowest`) with `1px solid outlineVariant` (`#E5DDD0`), lifting subtly on hover (`border-color: #DFC07A` + `M3 Level 1` shadow).
- **Header Row:** Page title (`titleMedium`), monospace domain, contributor initials, and `Private` / `Project-level` pill.
- **`User Insight` Block (Human, Never Overwritten):** Rendered in `onSurface` (`14px / 21px`) inside a soft `primaryContainer` wash (`#FFF4D6` at `50%` opacity) with a `2.5px` left bar in Saffron (`#D98A00`). If empty, shows a quiet `"Add insight"` prompt for the creator.
- **AI Knowledge Card Block (Living):**
  - On `S2` tile: `AI-drafted` pill + `Reading Depth` pill + concise 3–5 line **AI Summary** + muted `"Last updated"` timestamp. While streaming, displays a soft warm-parchment shimmer wave (`surfaceContainer` → `primaryContainer` at `35%`) and reveals validated text smoothly — never raw JSON.
  - Inside `S3` drawer: Clearly separated into **Page Part** (`AI Summary`, `Key Claims` — shared across users) and **Personal Part** (`Personal Takeaways`, `Key Concepts` with subtle turquoise/saffron strength bars, `Reading Depth`, `Connections` to other project cards). Creator sees inline **Edit** (auto-applies `Pinned` badge) and **Regenerate** actions.
- **Collapsed AI Trail Strip:** `surfaceContainer` (`#F3EFE4`) footer strip showing the 1-line **AI Trail Summary** (`"3 before · 2 after · 1 click-linked — Expand trail"`). Expanding in `S3` shows a vertical `outlineVariant` timeline with 1-line AI summaries per event, attention badges, a dedicated **Click-Linked Pages** group, and **"Browse earlier / later"** controls.

### 4.2 Private Understanding Tab (`S6` — Pecha Folio)
- **Top Guard-Bee Banner:** Subtle `surfaceContainerLow` bar with Lock icon: *"Private to you — teammates only see your shared Project-level cards in the Catch-Up Brief."*
- **Narrative Sections:** Clean `720px` max-width column divided by `outlineVariant` hairlines into **Solid Grasp**, **Partial View**, and **Not Yet Explored**, with clickable links to supporting cards (`S3`).
- **Inline Correction Controls:** Hovering or focusing any statement reveals unobtrusive **Confirm ✓**, **Rewrite**, and **Dispute ✗** icon-text buttons. Saved corrections display a `User-corrected` pill and stay pinned across future AI updates.

### 4.3 Project Catch-Up Brief (`S7` — The Waggle Dance)
- **Privacy & Refresh Header:** Quiet note (*"Built only from Project-level cards"*) + **Refresh Brief** tonal button + `"Last updated"` timestamp.
- **1. Collective Understanding (Centre Hero Card):** `surfaceContainerLow` (`#FAF7F0`) card with `1px` warm gold border (`#DFC07A`) and subtle `⬡` honey emblem summarizing what the whole team understands.
- **2. Where Each Member Stands:** Responsive 2-column grid of equal-weight white cards — one per active member — describing their focus area and recent understanding contributions. **Strict visual rule:** no numeric scores, percentages, progress leaderboards, or rank ordering.
- **3. Your Position & Gaps:** Highlighted `primaryContainer` (`45%` opacity) callout tailored to the signed-in member (hidden for read-only `Public` visitors).
- **4. Suggested Reading Path:** Numbered, vertical step list (`1, 2, 3…`) of teammates' `Project-level` cards with title, contributor, and *why read this next*; clicking any step opens that card directly in `S3`.

---

## 5. Typography (Material Design 3 Scale)

- **Primary Sans Stack (UI, Cards, Navigation):** `'Inter', 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Editorial Accent (Optional for `S6`/`S7` Folio Headings):** `'Newsreader', 'Georgia', serif` *(optional subtle editorial serif on `headlineMedium` in `S6`/`S7` to echo manuscript calm; falls back cleanly to sans)*
- **Monospace Stack (Domains, URLs, Timestamps, Shortcuts):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`

| M3 Role | Size / Line-Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| `headlineMedium` | `24px / 32px` | `600` | Project page title (`S2` header), `S6`/`S7` folio titles |
| `titleMedium` | `16px / 24px` | `600` | `Bookmark Tile` title, modal/drawer headers (`S3`–`S4`), `S1` popover header, `S7` section titles |
| `titleSmall` | `14px / 20px` | `600` | Left-rail `Theme` headings, `S3` Page Part / Personal Part subheaders |
| `bodyMedium` | `14px / 22px` | `400` | **`User Insight`**, AI Summary, `S6` Understanding narrative, `S7` Catch-Up Brief prose |
| `bodySmall` | `12px / 18px` | `400` | `±5` AI Trail Summaries, helper text, privacy notices, empty states |
| `labelMedium` | `12px / 16px` | `500` | Project tabs (`Catch-Up Brief` / `Cards` / `Understanding`), chips, visibility & AI badges, buttons |
| `labelSmall` | `11px / 14px` | `500` | Monospace domain/dwell tags (`arxiv.org · 4m 12s`), `"Last updated"` timestamps |

---

## 6. Shape, Elevation, Spacing & Layout

### 6.1 M3 Shape Scale
- **Extra Small (`4px`):** Inline micro-badges (`Admin`, `Pinned`, `AI-drafted`)
- **Small (`8px`):** Inputs, buttons, `Task` filter chips, `User Insight` callout, Reading Path step rows
- **Medium (`12px`):** `Bookmark Tile` cards, `S1` Popover, `S7` Collective Understanding hero & Member cards
- **Large (`16px`):** Dialogs (`S4` Share & Members), `S3` Card Detail Side Sheet (`16px` leading corners)
- **Full (`9999px`):** Status pills (`Capturing`, `Deep Read`), Project mode tabs, avatar initials

### 6.2 M3 Elevation & Hairline Discipline
- On `#FFFFFF` canvases, rely on **hairline `1px` `outlineVariant` (`#E5DDD0`) borders and subtle Lokta-parchment (`#FAF7F0`) tonal contrast** rather than heavy drop shadows:
  - **Level 0:** Pure White Canvas (`#FFFFFF`), Left Rail (`#FAF7F0`)
  - **Level 1:** Resting `Bookmark Tile` (`#FFFFFF` + `1px #E5DDD0`, hover `0 2px 10px rgba(30,26,22,0.06)`)
  - **Level 2:** `S1` Popover (`#FFFFFF` + `1px #E5DDD0`, `0 6px 18px rgba(30,26,22,0.09)`)
  - **Level 3:** `S3` Detail Side Sheet, `S4` Share Modal, Undo Snackbar (`0 12px 32px rgba(30,26,22,0.14)`)

### 6.3 Spacing & Surface Sizing
- **Base Grid:** `4px` increments (`4, 8, 12, 16, 20, 24, 32`).
- **`S1` Popover:** Fixed `400px` width, `16px` outer padding, `12px` vertical stack gap, single primary **Save Bookmark** button pinned at bottom for `<10s` capture.
- **`S2` Dashboard:** `260px` collapsible `#FAF7F0` left rail + fluid `#FFFFFF` main canvas (`max-width: 1440px`, `24px` canvas padding, `16px` card grid gap, responsive `1` / `2` / `3` card columns).
- **`S6` & `S7` Folios:** Centered reading column (`max-width: 740px` for `S6`, `max-width: 920px` for `S7` to accommodate the 2-column member cards).

---

## 7. Material Design 3 Component Mapping

| QueinB UI Element | M3 Component Pattern | Behavior / Rules |
| :--- | :--- | :--- |
| **Save Bookmark / Save Changes / Share** | **Filled Button** (`primary`) | High-emphasis Saffron Honey (`#9E5A00`); non-blocking inline progress |
| **Open Dashboard / Catch Up / Refresh Understanding / Regenerate** | **Filled Tonal Button** (`primaryContainer` / `secondaryContainer`) | Medium-emphasis navigation (including **Catch Up** button next to Project title) or AI refresh actions |
| **Exclude Domain / Cancel / Browse Earlier** | **Outlined Button** (`outline`) | Low-emphasis utility actions |
| **Edit / Pin / Confirm / Dispute / Undo** | **Text Button** | Inline card, folio, or toast action (`>= 36px` click target) |
| **Project Mode Tabs (`Catch-Up Brief` \| `Cards` \| `Understanding`)** | **M3 Primary Tabs** | Active saffron underline (`3px`, `primary`) + bold label; `Understanding` tab carries a subtle lock icon |
| **Theme / Project / Task Tags & Filters** | **Filter Chips & Input Chips** | `32px` height, `8px` radius, checkmark selected state |
| **`S2` Sidebar** | **M3 Navigation Drawer / Rail** | `#FAF7F0` Lokta-parchment background; active Project highlighted with `primaryContainer` (`#FFF4D6`) pill |
| **`S3` Card Detail & Extended Trail** | **M3 Docked/Modal Side Sheet** | `500px–580px` right drawer (`#FFFFFF`); `Esc` closes; preserves `S2` scroll position |
| **`S4` Share & Members** | **M3 Basic Dialog** | `520px` max width (`#FFFFFF`), explicit close/cancel, scrim `rgba(30,26,22,0.38)` |
| **Delete Undo / Correction Saved Toast** | **M3 Snackbar** | Bottom-left/center, `#1E1A16` inverse surface (`#F4EFE6` in dark mode), `8s` timeout for Delete Undo |

---

## 8. Motion & Accessibility

- **M3 Easing & Durations:**
  - Standard easing: `cubic-bezier(0.2, 0, 0, 1)`
  - Micro-interactions (hover, toggles, chip select, pin badge): `150ms`
  - Trail accordion expand & `S3` drawer slide: `250ms`
  - **Streaming Shimmer:** Gentle `1.6s` horizontal warm-parchment shimmer wave (`surfaceContainer` → `primaryContainer` at `35%`) while validated JSON streams; transitions into settled text with a `180ms` fade.
  - Respect `@media (prefers-reduced-motion: reduce)` by disabling slide, shimmer, and scale animations.
- **State Layers:**
  - Hover: `5%–8%` `onSurface` (or `primary`) overlay
  - Focus-visible: `12%` overlay + `2px solid primary` ring with `2px` offset
  - Pressed: `12%` overlay
  - Disabled: `38%` text/icon opacity, `12%` container opacity
- **Accessibility & Contrast:**
  - Every Light and Dark mode text/container pairing meets **WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3:1` UI borders/icons)**.
  - Streaming surfaces (`S2`/`S3` Knowledge Cards, `S6` Understanding Tab, `S7` Catch-Up Brief) use `aria-live="polite"` and `aria-busy="true"` while generating.

---

## 9. Shared CSS Variables Reference

```css
:root {
  /* QueinB — Saffron Hive × Tibetan Five-Element Accents */
  --queinb-accent-saffron: #d98a00;
  --queinb-accent-turquoise: #0e6f5c;
  --queinb-accent-lapis: #1e5aa8;
  --queinb-accent-maroon: #a3243b;
  --queinb-border-honey-hover: #dfc07a;

  /* Material Design 3 — Light Mode (Pure White Canvas + Lokta-Beeswax Neutrals) */
  --md-sys-color-primary: #9e5a00;
  --md-sys-color-on-primary: #ffffff;
  --md-sys-color-primary-container: #fff4d6;
  --md-sys-color-on-primary-container: #422400;

  --md-sys-color-secondary: #0e6f5c;
  --md-sys-color-on-secondary: #ffffff;
  --md-sys-color-secondary-container: #e5f5f0;
  --md-sys-color-on-secondary-container: #073d32;

  --md-sys-color-tertiary: #1e5aa8;
  --md-sys-color-on-tertiary: #ffffff;
  --md-sys-color-tertiary-container: #eaf2fd;
  --md-sys-color-on-tertiary-container: #0c2e5e;

  --md-sys-color-error: #a3243b;
  --md-sys-color-on-error: #ffffff;
  --md-sys-color-error-container: #fdecef;
  --md-sys-color-on-error-container: #5c0e1d;

  --md-sys-color-surface: #ffffff;
  --md-sys-color-surface-container-lowest: #ffffff;
  --md-sys-color-surface-container-low: #faf7f0;
  --md-sys-color-surface-container: #f3efe4;
  --md-sys-color-surface-container-high: #eae3d5;

  --md-sys-color-on-surface: #1e1a16;
  --md-sys-color-on-surface-variant: #5e574d;
  --md-sys-color-outline: #91887b;
  --md-sys-color-outline-variant: #e5ddd0;
}

.dark {
  /* Material Design 3 — Dark Mode (Butter-Lamp Obsidian) */
  --queinb-accent-saffron: #f2bc4b;
  --queinb-accent-turquoise: #55c6ae;
  --queinb-accent-lapis: #7eb2f7;
  --queinb-accent-maroon: #f08094;
  --queinb-border-honey-hover: #7a5618;

  --md-sys-color-primary: #f2bc4b;
  --md-sys-color-on-primary: #3b2000;
  --md-sys-color-primary-container: #543000;
  --md-sys-color-on-primary-container: #fff1cc;

  --md-sys-color-secondary: #55c6ae;
  --md-sys-color-on-secondary: #00362b;
  --md-sys-color-secondary-container: #0b4337;
  --md-sys-color-on-secondary-container: #d4f5ec;

  --md-sys-color-tertiary: #7eb2f7;
  --md-sys-color-on-tertiary: #052a5e;
  --md-sys-color-tertiary-container: #133463;
  --md-sys-color-on-tertiary-container: #dceaff;

  --md-sys-color-error: #f08094;
  --md-sys-color-on-error: #570a1b;
  --md-sys-color-error-container: #591423;
  --md-sys-color-on-error-container: #ffe2e7;

  --md-sys-color-surface: #151210;
  --md-sys-color-surface-container-lowest: #100e0c;
  --md-sys-color-surface-container-low: #1d1916;
  --md-sys-color-surface-container: #25211d;
  --md-sys-color-surface-container-high: #302b25;

  --md-sys-color-on-surface: #f4efe6;
  --md-sys-color-on-surface-variant: #b9b0a2;
  --md-sys-color-outline: #80786c;
  --md-sys-color-outline-variant: #36302a;
}
```
