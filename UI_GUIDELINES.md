# Queinb — UI Guidelines & Material Design 3 System

> **Purpose:** Define the visual language, Material Design 3 (M3) color system, typography, elevation, shape, and component conventions shared across the Chrome extension (`S1`, `S5`) and the full-tab web dashboard (`S2`–`S5`).

- **Upstream Sources:** `PDP.md` (`APPROVED`) + `UEP.md` (`APPROVED`)
- **Design System:** **Material Design 3 (M3) — "Warm Hive Editorial"** — inspired by the **Queen Bee** (collecting, preserving, and nurturing knowledge for everyone) and the **Laotech Labs** 4-petal spectrum on a pure white (`#FFFFFF`) Notion/Google-style workspace canvas.
- **Visual Discipline (90 / 8 / 2 Rule):**
  - **90% Pure White & Warm Alabaster Neutrals (`#FFFFFF`, `#FAF9F5`, `#1C1915`, `#EAE6DC`)** so Bookmark Cards and `User Insight` copy feel serene and nurturing like crisp paper.
  - **8% Whisper-Soft Tinted Containers (`#FFF6DB` Royal Honey, `#E8F6F0` Meadow Sage, `#EDF4FF` Sky Cobalt)** for pills, active rail selection, and insight callouts.
  - **2% Focused Chromatic Accents (`#A66900` / `#EAB308`, `#107A55`, `#1B6EF3`, `#C92A4A`)** reserved strictly for primary actions, live capture signals, preserved insights, and alerts.

---

## 1. Color System (Laotech-Inspired Harmonized M3 Palette)

### 1.1 Aesthetic Direction (From Logo Mark to Reading Workspace)

A logo mark relies on high-saturation primaries to stand out at small sizes, whereas a research workspace needs **composed, slightly desaturated hues** with balanced perceptual brightness so users can browse cards for hours without visual fatigue:

| Logo Inspiration | Evolved UI Hue | Design Rationale | M3 Role |
| --- | --- | --- | --- |
| **Gold Petal (Queen Bee Hero)** | **Royal Honey / Deep Amber** (`#A66900` / `#EAB308`) | Elevated from Laotech's gold into a WCAG AA warm amber that embodies Queen Bee preservation and warmth | `primary` (Primary CTAs, active nav, `User Insight` callout, focus rings) |
| **Green Petal** | **Meadow Sage-Emerald** (`#107A55`) | Tempered from neon green into a calm botanical emerald; communicates living collection & sharing | `secondary` (Active capture, `Email Group` sharing) |
| **Blue Petal** | **Sky Cobalt** (`#1B6EF3`) | Preserves Laotech's blue continuity for external links, `Public` badges, and exploration trails | `tertiary` (External links, `Public` project badge) |
| **Crimson Petal** | **Velvet Rose-Crimson** (`#C92A4A`) | Refined from stark scarlet into a composed rose-crimson for clear, non-jarring validation and destructive states | `error` (Validation, failed sync/load, delete actions) |
| **Charcoal & White** | **Warm Charcoal (`#1C1915`) on Pure White (`#FFFFFF`)** | Softly warmed neutrals (`#FAF9F5` rail, `#EAE6DC` borders) that stay crisp white like Notion/Google while feeling inviting | `onSurface` & `surface` |

### 1.2 Light Mode Tokens (Default — Pure White Canvas + Warm Hive Neutrals)

| M3 Token Role | Hex | Contrast / Usage in Queinb |
| --- | --- | --- |
| `primary` | `#A66900` | Primary CTAs (**Save Bookmark**, **Sign In**, **Share**), active nav, focus rings |
| `onPrimary` | `#FFFFFF` | Text/icons on `primary` buttons |
| `primaryContainer` | `#FFF6DB` | Selected `Theme`/`Project` pill, active left-rail item, `User Insight` callout wash |
| `onPrimaryContainer` | `#472B00` | Text/icons inside `primaryContainer` |
| `secondary` | `#107A55` | Collaborative accents, `Private (Email Groups)` icon/text, active capture indicator |
| `onSecondary` | `#FFFFFF` | Text/icons on `secondary` |
| `secondaryContainer` | `#E8F6F0` | Active `Capturing` status pill, collaborator invite chips |
| `onSecondaryContainer` | `#09442E` | Text/icons inside `secondaryContainer` |
| `tertiary` | `#1B6EF3` | External link accents, `Public` badge text/icon |
| `onTertiary` | `#FFFFFF` | Text/icons on `tertiary` |
| `tertiaryContainer` | `#EDF4FF` | `Public` project chip background, explorer accents |
| `onTertiaryContainer` | `#0B3B8C` | Text/icons inside `tertiaryContainer` |
| `error` | `#C92A4A` | Failed save/load alerts, invalid email/domain validation, destructive confirm actions |
| `onError` | `#FFFFFF` | Text/icons on `error` |
| `errorContainer` | `#FDF0F3` | Inline error banners (**Retry Save**, **Retry Loading**) |
| `onErrorContainer` | `#6E1126` | Text inside `errorContainer` |
| `background` / `surface` | `#FFFFFF` | **Pure White** full-tab dashboard (`S2`) canvas & `S1` popover background (Notion / Google style) |
| `surfaceContainerLowest` | `#FFFFFF` | Airtable-style `Bookmark Tile` cards (hover border `#E6C97A`), form inputs |
| `surfaceContainerLow` | `#FAF9F5` | Warm alabaster left navigation rail (`S2`), `S3` extended `±5` context timeline backdrop |
| `surfaceContainer` | `#F4F1E8` | Collapsed `±5` trail pill, hover states on rail items, skeleton loaders |
| `surfaceContainerHigh` | `#ECE8DC` | Active chip backgrounds, `Private` / `Personal` neutral pills |
| `onSurface` | `#1C1915` | Card titles, `User Insight` copy, primary readable prose |
| `onSurfaceVariant` | `#5F5A50` | Secondary metadata, timestamps, domain labels, helper text |
| `outline` | `#948E82` | Focused input borders, outlined button strokes |
| `outlineVariant` | `#EAE6DC` | Warm hairline `1px` Bookmark Card borders, section dividers, `±5` timeline connector line |

### 1.3 Dark Mode Tokens (Optional Toggle — Warm Obsidian)

| M3 Token Role | Hex | Usage in Queinb |
| --- | --- | --- |
| `primary` | `#F5C451` | Luminous honey primary CTAs, active nav icons, focus rings |
| `onPrimary` | `#3F2600` | Text/icons on `primary` |
| `primaryContainer` | `#5C3900` | Selected pills, `User Insight` callout wash |
| `onPrimaryContainer` | `#FFF3CE` | Text/icons inside `primaryContainer` |
| `secondary` | `#5AC99E` | Collaborative accents, `Private (Email Groups)` badge, active capture icon |
| `onSecondary` | `#003824` | Text/icons on `secondary` |
| `secondaryContainer` | `#0E4430` | Active `Capturing` pill, collaborator chips |
| `onSecondaryContainer` | `#D7F5E8` | Text/icons inside `secondaryContainer` |
| `tertiary` | `#7AB2FF` | External link accents, `Public` chip |
| `onTertiary` | `#002D6B` | Text/icons on `tertiary` |
| `tertiaryContainer` | `#163668` | `Public` chip background |
| `onTertiaryContainer` | `#DCEAFF` | Text/icons inside `tertiaryContainer` |
| `error` | `#F27D93` | Error states and validation text |
| `onError` | `#590B1E` | Text/icons on `error` |
| `errorContainer` | `#5E1526` | Inline retry/error banners |
| `onErrorContainer` | `#FFE3E9` | Text inside `errorContainer` |
| `background` / `surface` | `#161412` | Warm obsidian dark mode canvas |
| `surfaceContainerLowest` | `#11100E` | Recessed input fields |
| `surfaceContainerLow` | `#1E1C18` | Left navigation rail, `S3` context panel |
| `surfaceContainer` | `#26231E` | Airtable-style `Bookmark Tile` cards, `S1` popover |
| `surfaceContainerHigh` | `#302C26` | Modals (`S4`), drawers (`S3`), hover containers |
| `onSurface` | `#F4F1EA` | Primary titles and `User Insight` copy |
| `onSurfaceVariant` | `#B8B2A6` | URLs, timestamps, metadata |
| `outline` | `#827C71` | Input borders |
| `outlineVariant` | `#36322B` | Card borders, timeline connectors |

---

## 2. Semantic Queinb State & Badge Mapping

Per `UEP.md` accessibility rules, **color is never the sole indicator** — every status and visibility pill pairs a distinct tonal fill with an icon and explicit text label.

### 2.1 Capture & Privacy States (`S1`, `S5`)

| State | Container Token | Content Token | Icon + Label Example |
| --- | --- | --- | --- |
| **Capturing (Active)** | `secondaryContainer` | `onSecondaryContainer` | `#16A36E` soft emerald dot + `Capturing` |
| **Capture Paused (Off)** | `surfaceContainerHigh` | `onSurfaceVariant` | Pause icon + `Capture Paused` |
| **Excluded Domain / Incognito** | `primaryContainer` | `onPrimaryContainer` | Shield-off icon + `Excluded (Incognito / Banking / Custom)` |
| **Save / Sync Error** | `errorContainer` | `onErrorContainer` | Alert icon (`#C92A4A`) + `Retry Save` |

### 2.2 Visibility & Ownership Badges (`S1`, `S2`, `S4`)

| Concept | Level | Container Token | Content Token | Icon + Label |
| --- | --- | --- | --- | --- |
| `Private` | Bookmark Entry | `surfaceContainerHigh` | `onSurfaceVariant` | Lock icon + `Private` |
| `Project-level` | Bookmark Entry | `primaryContainer` | `onPrimaryContainer` | Users/Layers icon + `Project-level` |
| `Personal` | Project | `surfaceContainerHigh` | `onSurfaceVariant` | User icon + `Personal` |
| `Private (Email Groups)` | Project | `secondaryContainer` | `onSecondaryContainer` | Mail/Group icon + `Email Group` |
| `Public` | Project | `tertiaryContainer` | `onTertiaryContainer` | Globe icon + `Public (Read-Only)` |
| `Project Admin` | Role | `primaryContainer` | `onPrimaryContainer` | Shield icon + `Admin` |

### 2.3 Bookmark Card Anatomy (`S2`, `S3`)

- **Card Surface:** Pure white `#FFFFFF` (`surfaceContainerLowest`) in light mode with a delicate `1px solid outlineVariant` (`#E6E8EE`) border—matching the calm, crisp feel of Notion & Google Workspace—lifting subtly on hover (`#FCFDFE` + soft `M3 Level 1` shadow).
- **`User Insight` Body Block:** The primary body content on the card—rendered in `onSurface` (`#17191E`, `14px / 21px`) inside a soft `tertiaryContainer` (`#FFF8E6` at `60%` opacity) callout with a `2.5px` left accent bar in **Warm Saffron (`#E8A817`)** so personal takeaways read like a crisp editorial margin note on white paper. If left blank, displays a subtle `onSurfaceVariant` prompt (`"No insight added"` / `"Add insight"` for the creator).
- **Expandable `±5` Trail Pill:** `surfaceContainerLow` (`#F8F9FA`) strip at the bottom of the card (`"3 tabs before · 2 after — Expand trail"`). Expanding reveals a vertical M3 timeline connected by `outlineVariant` (`#E6E8EE`) lines with time intervals and dwell/highlight indicators.

---

## 3. Typography (Material Design 3 Scale)

- **Primary Font Stack:** `'Inter', 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Monospace Stack (Domains, URLs, Timestamps, Shortcuts):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`

| M3 Role | Size / Line-Height | Weight | Usage |
| --- | --- | --- | --- |
| `headlineMedium` | `24px / 32px` | `600` | Project page title (`S2` header) |
| `titleMedium` | `16px / 24px` | `600` | `Bookmark Tile` page title, modal/drawer headers (`S3`–`S4`), `S1` popover header |
| `titleSmall` | `14px / 20px` | `600` | Left-rail `Theme` headings, section subheaders |
| `bodyMedium` | `14px / 21px` | `400` | **`User Insight` copy**, Settings descriptions |
| `bodySmall` | `12px / 18px` | `400` | Expanded `±5` event snippets, helper/empty-state explanations |
| `labelMedium` | `12px / 16px` | `500` | `Theme` / `Project` / `Task` filter chips, visibility badges, buttons |
| `labelSmall` | `11px / 14px` | `500` | Monospace domain/interval tags (`github.com · 4m 12s`), timestamps |

---

## 4. Shape, Elevation, Spacing & Layout

### 4.1 M3 Shape Scale

- **Extra Small (`4px`):** Inline status tags (`Admin`)
- **Small (`8px`):** Text inputs, dropdowns, buttons, `Task` filter chips, `User Insight` callout
- **Medium (`12px`):** `Bookmark Tile` cards, `S1` Quick-Bookmark Popover container, `±5` expanded trail container
- **Large (`16px`):** Dialogs (`S4` Share & Members), `S3` Card Detail Side Sheet (`16px` leading corners)
- **Full (`9999px`):** Status pills (`Capturing`), avatar initials, filter chips

### 4.2 M3 Elevation & Borders (White-First Notion / Google Aesthetic)

- On `#FFFFFF` backgrounds, rely primarily on **hairline `1px` `outlineVariant` borders and subtle `#F8F9FA` surface contrast** rather than heavy drop shadows:
  - **Level 0:** Pure White Canvas (`#FFFFFF`), Left Rail (`#F8F9FA`)
  - **Level 1:** Resting `Bookmark Tile` (`#FFFFFF` + `1px #E6E8EE`, hover `0 2px 8px rgba(23,25,30,0.05)`)
  - **Level 2:** `S1` Popover (`#FFFFFF` + `1px #E6E8EE`, `0 6px 18px rgba(23,25,30,0.08)`)
  - **Level 3:** `S3` Detail Side Sheet, `S4` Share Modal, Undo Snackbar (`0 12px 32px rgba(23,25,30,0.12)`)

### 4.3 Spacing & Surface Sizing

- **Base Grid:** `4px` increments (`4, 8, 12, 16, 20, 24, 32`).
- **`S1` Popover:** Fixed `400px` width, `16px` outer padding, `12px` vertical stack gap, single primary action pinned at bottom so users can save in `<10s`.
- **`S2` Dashboard Grid:** `260px` collapsible `#F8F9FA` left rail + fluid `#FFFFFF` main canvas (`max-width: 1440px`, `24px` canvas padding, `16px` card grid gap, responsive `1` / `2` / `3` card columns).

---

## 5. Material Design 3 Component Mapping

| Queinb UI Element | M3 Component Pattern | Behavior / Rules |
| --- | --- | --- |
| **Save Bookmark / Save Changes** | **Filled Button** (`primary`) | High-emphasis primary action (`#1B6EF3`); shows inline progress indicator without blocking navigation |
| **Open Dashboard / Add Insight** | **Filled Tonal Button** (`primaryContainer` / `secondaryContainer`) | Medium-emphasis secondary navigation or card action |
| **Exclude Domain / Cancel / Browse More** | **Outlined Button** (`outline`) | Low-emphasis utility action |
| **Edit / Expand Trail / Undo** | **Text Button** | Inline card/toast action with `>= 36px` click target |
| **Theme / Project / Task Tags & Filters** | **Filter Chips & Input Chips** | `32px` height, `8px` radius, clear `x` remove or checkmark selected state |
| **S2 Sidebar** | **M3 Navigation Drawer / Rail** | `#F8F9FA` background; active Project highlighted with `primaryContainer` (`#EDF4FF`) pill |
| **S3 Card Detail & `±5` Context** | **M3 Modal/Docked Side Sheet** | `480px–560px` right drawer (`#FFFFFF`); `Esc` closes; keeps `S2` scroll position |
| **S4 Share & Members** | **M3 Basic Dialog** | `520px` max width (`#FFFFFF`), explicit close/cancel, scrim `rgba(23,25,30,0.36)` |
| **Delete Card Undo / Save Toast** | **M3 Snackbar** | Bottom-left/center, `#17191E` inverse surface (`#F1F3F7` in dark mode), `8s` timeout for Delete Undo |

---

## 6. Motion & Accessibility

- **M3 Easing & Durations:**
  - Standard easing: `cubic-bezier(0.2, 0, 0, 1)`
  - Micro-interactions (hover state layer, capture toggle, chip select): `150ms`
  - Expandable `±5` trail accordion & `S3` drawer slide: `250ms`
  - Respect `@media (prefers-reduced-motion: reduce)` by disabling slide/scale transitions.
- **State Layers (M3 Interaction States):**
  - Hover: `5%–8%` `onSurface` (or `primary`) overlay
  - Focus-visible: `12%` overlay + `2px solid primary` ring with `2px` offset
  - Pressed: `12%` overlay
  - Disabled: `38%` text/icon opacity, `12%` container opacity
- **Contrast:** All text/background pairings above target **WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3:1` UI borders/icons)**.

---

## 7. Shared CSS Variables Reference (For `M2` & `M3`)

```css
:root {
  /* Warm Hive Editorial — Queen Bee × Laotech Labs Harmonized Accents */
  --queinb-accent-azure: #1b6ef3;
  --queinb-accent-emerald: #16a36e;
  --queinb-accent-saffron: #eab308;
  --queinb-accent-crimson: #c92a4a;

  /* Material Design 3 — Light Mode (Pure White Canvas + Warm Hive Neutrals) */
  --md-sys-color-primary: #a66900;
  --md-sys-color-on-primary: #ffffff;
  --md-sys-color-primary-container: #fff6db;
  --md-sys-color-on-primary-container: #472b00;

  --md-sys-color-secondary: #107a55;
  --md-sys-color-on-secondary: #ffffff;
  --md-sys-color-secondary-container: #e8f6f0;
  --md-sys-color-on-secondary-container: #09442e;

  --md-sys-color-tertiary: #1b6ef3;
  --md-sys-color-on-tertiary: #ffffff;
  --md-sys-color-tertiary-container: #edf4ff;
  --md-sys-color-on-tertiary-container: #0b3b8c;

  --md-sys-color-error: #c92a4a;
  --md-sys-color-on-error: #ffffff;
  --md-sys-color-error-container: #fdf0f3;
  --md-sys-color-on-error-container: #6e1126;

  --md-sys-color-surface: #ffffff;
  --md-sys-color-surface-container-lowest: #ffffff;
  --md-sys-color-surface-container-low: #faf9f5;
  --md-sys-color-surface-container: #f4f1e8;
  --md-sys-color-surface-container-high: #ece8dc;

  --md-sys-color-on-surface: #1c1915;
  --md-sys-color-on-surface-variant: #5f5a50;
  --md-sys-color-outline: #948e82;
  --md-sys-color-outline-variant: #eae6dc;
}

.dark {
  --md-sys-color-primary: #f5c451;
  --md-sys-color-on-primary: #3f2600;
  --md-sys-color-primary-container: #5c3900;
  --md-sys-color-on-primary-container: #fff3ce;

  --md-sys-color-secondary: #5ac99e;
  --md-sys-color-on-secondary: #003824;
  --md-sys-color-secondary-container: #0e4430;
  --md-sys-color-on-secondary-container: #d7f5e8;

  --md-sys-color-tertiary: #7ab2ff;
  --md-sys-color-on-tertiary: #002d6b;
  --md-sys-color-tertiary-container: #163668;
  --md-sys-color-on-tertiary-container: #dceaff;

  --md-sys-color-error: #f27d93;
  --md-sys-color-on-error: #590b1e;
  --md-sys-color-error-container: #5e1526;
  --md-sys-color-on-error-container: #ffe3e9;

  --md-sys-color-surface: #161412;
  --md-sys-color-surface-container-lowest: #11100e;
  --md-sys-color-surface-container-low: #1e1c18;
  --md-sys-color-surface-container: #26231e;
  --md-sys-color-surface-container-high: #302c26;

  --md-sys-color-on-surface: #f4f1ea;
  --md-sys-color-on-surface-variant: #b8b2a6;
  --md-sys-color-outline: #827c71;
  --md-sys-color-outline-variant: #36322b;
}
```
