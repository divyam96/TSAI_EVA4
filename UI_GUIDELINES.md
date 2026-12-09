# Queinb — UI Guidelines & Material Design 3 System

> **Purpose:** Define the visual language, Material Design 3 (M3) color system, typography, elevation, shape, and component conventions shared across the Chrome extension (`S1`, `S6`) and the full-tab web dashboard (`S2`–`S6`).

- **Upstream Sources:** `PDP.md` (`APPROVED`) + `UEP.md` (`APPROVED`)
- **Design System:** **Material Design 3 (M3)** — pure white Notion/Google-style workspace canvas (`#FFFFFF`) with a restrained, harmonized four-hue palette inspired by **Laotech Labs** (Cobalt Azure, Botanical Emerald, Warm Saffron, and Rose-Crimson) rather than literal saturated logo colors.
- **Visual Discipline (90 / 8 / 2 Rule):**
  - **90% Pure White & Cool Alabaster Neutrals (`#FFFFFF`, `#F8F9FA`, `#17191E`, `#E6E8EE`)** so 3–5 line Bookmark Cards read effortlessly like Notion or Google Docs.
  - **8% Whisper-Soft Tinted Containers (`#EDF4FF`, `#E8F7F0`, `#FFF8E6`)** for pills, active rail selection, and callouts.
  - **2% Focused Chromatic Accents (`#1B6EF3`, `#10855B`, `#E8A817`, `#C92A4A`)** reserved strictly for primary actions, live capture signals, personal insights, and alerts.

---

## 1. Color System (Laotech-Inspired Harmonized M3 Palette)

### 1.1 Aesthetic Direction (From Logo Mark to Reading Workspace)

A logo mark relies on high-saturation primaries to stand out at small sizes, whereas a research workspace needs **composed, slightly desaturated hues** with balanced perceptual brightness so users can browse cards for hours without visual fatigue:

| Logo Inspiration | Evolved UI Hue | Design Rationale | M3 Role |
| --- | --- | --- | --- |
| **Blue Petal** | **Editorial Cobalt-Azure** (`#1B6EF3`) | Deeper, more authoritative than cyan-sky; pairs cleanly with `#FFFFFF` like modern Google Workspace | `primary` (Primary CTAs, active nav, `Project-level` badges) |
| **Green Petal** | **Botanical Sage-Emerald** (`#10855B`) | Tempered from neon green into a calm teal-emerald; communicates "actively capturing" without visual noise | `secondary` (Active capture, `Email Group` sharing, Notion success) |
| **Gold Petal** | **Warm Saffron-Amber** (`#A66008` / `#E8A817`) | Softened into warm editorial highlighter ink; makes `User Insight` callouts feel natural on white paper | `tertiary` (`User Insight` accent, highlights, `Public` badge) |
| **Crimson Petal** | **Velvet Rose-Crimson** (`#C92A4A`) | Refined from stark scarlet into a composed rose-crimson for clear, non-jarring validation and destructive states | `error` (Validation, failed sync/export, delete actions) |
| **Charcoal & White** | **Soft Carbon (`#17191E`) on Pure White (`#FFFFFF`)** | Softened slightly from pure black to reduce halation while keeping crisp contrast on `#FFFFFF` | `onSurface` & `surface` |

### 1.2 Light Mode Tokens (Default — Pure White Canvas)

| M3 Token Role | Hex | Contrast / Usage in Queinb |
| --- | --- | --- |
| `primary` | `#1B6EF3` | Primary CTAs (**Save Bookmark**, **Export Cards**, **Sign In**), active links, focus rings |
| `onPrimary` | `#FFFFFF` | Text/icons on `primary` buttons |
| `primaryContainer` | `#EDF4FF` | Selected `Theme`/`Project` pill, active left-rail item, `Project-level` badge fill |
| `onPrimaryContainer` | `#0B3B8C` | Text/icons inside `primaryContainer` |
| `secondary` | `#10855B` | Collaborative accents, `Private (Email Groups)` icon/text, active capture indicator |
| `onSecondary` | `#FFFFFF` | Text/icons on `secondary` |
| `secondaryContainer` | `#E8F7F0` | Active `Capturing` status pill, collaborator invite chips, Notion export success banner |
| `onSecondaryContainer` | `#0A4B33` | Text/icons inside `secondaryContainer` |
| `tertiary` | `#A66008` | `User Insight` label/icon, `Public` badge text/icon |
| `onTertiary` | `#FFFFFF` | Text/icons on `tertiary` |
| `tertiaryContainer` | `#FFF8E6` | Highlighted quote wash, `User Insight` tint, `Public` project chip background |
| `onTertiaryContainer` | `#5C3400` | Text/icons inside `tertiaryContainer` |
| `error` | `#C92A4A` | Failed save/export alerts, invalid email/domain validation, destructive confirm actions |
| `onError` | `#FFFFFF` | Text/icons on `error` |
| `errorContainer` | `#FDF0F3` | Inline error banners (**Retry Save**, **Reconnect Notion**) |
| `onErrorContainer` | `#6E1126` | Text inside `errorContainer` |
| `background` / `surface` | `#FFFFFF` | **Pure White** full-tab dashboard (`S2`) canvas & `S1` popover background (Notion / Google style) |
| `surfaceContainerLowest` | `#FFFFFF` | Airtable-style `Bookmark Tile` cards, form inputs |
| `surfaceContainerLow` | `#F8F9FA` | Left navigation rail (`S2`), `S3` extended `±5` context timeline backdrop |
| `surfaceContainer` | `#F2F4F7` | Collapsed `±5` trail pill, hover states on rail items, skeleton loaders |
| `surfaceContainerHigh` | `#EAECEF` | Active chip backgrounds, `Private` / `Personal` neutral pills |
| `onSurface` | `#17191E` | Card titles, 3–5 line summaries, primary readable prose |
| `onSurfaceVariant` | `#5B616E` | Secondary metadata, timestamps, domain labels, helper text |
| `outline` | `#8E95A4` | Focused input borders, outlined button strokes |
| `outlineVariant` | `#E6E8EE` | Delicate `1px` Bookmark Card borders, section dividers, `±5` timeline connector line |

### 1.3 Dark Mode Tokens (Optional Toggle — Obsidian Slate)

| M3 Token Role | Hex | Usage in Queinb |
| --- | --- | --- |
| `primary` | `#7AB2FF` | Primary CTAs, active nav icons, focus rings |
| `onPrimary` | `#002D6B` | Text/icons on `primary` |
| `primaryContainer` | `#163668` | Selected pills, `Project-level` badge fill |
| `onPrimaryContainer` | `#DCEAFF` | Text/icons inside `primaryContainer` |
| `secondary` | `#5AC99E` | Collaborative accents, `Private (Email Groups)` badge, active capture icon |
| `onSecondary` | `#003824` | Text/icons on `secondary` |
| `secondaryContainer` | `#0E4430` | Active `Capturing` pill, collaborator chips |
| `onSecondaryContainer` | `#D7F5E8` | Text/icons inside `secondaryContainer` |
| `tertiary` | `#F2C14E` | `User Insight` accent, highlighted quote marker, `Public` chip |
| `onTertiary` | `#3D2900` | Text/icons on `tertiary` |
| `tertiaryContainer` | `#473208` | Highlighted quote callout tint, `Public` chip background |
| `onTertiaryContainer` | `#FFF2CE` | Text/icons inside `tertiaryContainer` |
| `error` | `#F27D93` | Error states and validation text |
| `onError` | `#590B1E` | Text/icons on `error` |
| `errorContainer` | `#5E1526` | Inline retry/error banners |
| `onErrorContainer` | `#FFE3E9` | Text inside `errorContainer` |
| `background` / `surface` | `#141518` | Obsidian dark mode canvas |
| `surfaceContainerLowest` | `#0F1013` | Recessed input fields |
| `surfaceContainerLow` | `#1B1D22` | Left navigation rail, `S3` context panel |
| `surfaceContainer` | `#22252C` | Airtable-style `Bookmark Tile` cards, `S1` popover |
| `surfaceContainerHigh` | `#2A2E37` | Modals (`S4`, `S5`), drawers (`S3`), hover containers |
| `onSurface` | `#F1F3F7` | Primary titles and 3–5 line summaries |
| `onSurfaceVariant` | `#A9B0BE` | URLs, timestamps, metadata |
| `outline` | `#757C8C` | Input borders |
| `outlineVariant` | `#2E323D` | Card borders, timeline connectors |

---

## 2. Semantic Queinb State & Badge Mapping

Per `UEP.md` accessibility rules, **color is never the sole indicator** — every status and visibility pill pairs a distinct tonal fill with an icon and explicit text label.

### 2.1 Capture & Privacy States (`S1`, `S6`)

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
- **3–5 Line Summary Block:** Rendered in `onSurface` (`#17191E`, `14px / 21px`), structured cleanly to 3–5 scannable lines; subtle `Drafted` / `Edited` chip in `surfaceContainer` (`#F2F4F7`).
- **`User Insight` Callout:** `2.5px` left accent bar in **Warm Saffron (`#E8A817`)** over a whisper-soft `tertiaryContainer` (`#FFF8E6` at `60%` opacity) tint so personal takeaways read like an editorial margin note on crisp white paper.
- **Expandable `±5` Trail Pill:** `surfaceContainerLow` (`#F8F9FA`) strip at the bottom of the card (`"3 tabs before · 2 after — Expand trail"`). Expanding reveals a vertical M3 timeline connected by `outlineVariant` (`#E6E8EE`) lines with time intervals and dwell/highlight indicators.

---

## 3. Typography (Material Design 3 Scale)

- **Primary Font Stack:** `'Inter', 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Monospace Stack (Domains, URLs, Timestamps, Shortcuts):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`

| M3 Role | Size / Line-Height | Weight | Usage |
| --- | --- | --- | --- |
| `headlineMedium` | `24px / 32px` | `600` | Project page title (`S2` header) |
| `titleMedium` | `16px / 24px` | `600` | `Bookmark Tile` page title, modal/drawer headers (`S3`–`S5`), `S1` popover header |
| `titleSmall` | `14px / 20px` | `600` | Left-rail `Theme` headings, section subheaders |
| `bodyMedium` | `14px / 21px` | `400` | **3–5 line Context Summary**, `User Insight` copy, Settings descriptions |
| `bodySmall` | `12px / 18px` | `400` | Expanded `±5` event snippets, helper/empty-state explanations |
| `labelMedium` | `12px / 16px` | `500` | `Theme` / `Project` / `Task` filter chips, visibility badges, buttons |
| `labelSmall` | `11px / 14px` | `500` | Monospace domain/interval tags (`github.com · 4m 12s`), `Drafted`/`Edited` markers |

---

## 4. Shape, Elevation, Spacing & Layout

### 4.1 M3 Shape Scale

- **Extra Small (`4px`):** Inline status tags (`Drafted`, `Admin`)
- **Small (`8px`):** Text inputs, dropdowns, buttons, `Task` filter chips, `User Insight` callout
- **Medium (`12px`):** `Bookmark Tile` cards, `S1` Quick-Bookmark Popover container, `±5` expanded trail container
- **Large (`16px`):** Dialogs (`S4` Share & Members, `S5` Export to Notion), `S3` Card Detail Side Sheet (`16px` leading corners)
- **Full (`9999px`):** Status pills (`Capturing`), avatar initials, filter chips

### 4.2 M3 Elevation & Borders (White-First Notion / Google Aesthetic)

- On `#FFFFFF` backgrounds, rely primarily on **hairline `1px` `outlineVariant` borders and subtle `#F8F9FA` surface contrast** rather than heavy drop shadows:
  - **Level 0:** Pure White Canvas (`#FFFFFF`), Left Rail (`#F8F9FA`)
  - **Level 1:** Resting `Bookmark Tile` (`#FFFFFF` + `1px #E6E8EE`, hover `0 2px 8px rgba(23,25,30,0.05)`)
  - **Level 2:** `S1` Popover (`#FFFFFF` + `1px #E6E8EE`, `0 6px 18px rgba(23,25,30,0.08)`)
  - **Level 3:** `S3` Detail Side Sheet, `S4`/`S5` Modals, Undo Snackbar (`0 12px 32px rgba(23,25,30,0.12)`)

### 4.3 Spacing & Surface Sizing

- **Base Grid:** `4px` increments (`4, 8, 12, 16, 20, 24, 32`).
- **`S1` Popover:** Fixed `400px` width, `16px` outer padding, `12px` vertical stack gap, single primary action pinned at bottom so users can save in `<10s`.
- **`S2` Dashboard Grid:** `260px` collapsible `#F8F9FA` left rail + fluid `#FFFFFF` main canvas (`max-width: 1440px`, `24px` canvas padding, `16px` card grid gap, responsive `1` / `2` / `3` card columns).

---

## 5. Material Design 3 Component Mapping

| Queinb UI Element | M3 Component Pattern | Behavior / Rules |
| --- | --- | --- |
| **Save Bookmark / Export Cards** | **Filled Button** (`primary`) | High-emphasis primary action (`#1B6EF3`); shows inline progress indicator without blocking navigation |
| **Open Dashboard / Re-draft Summary** | **Filled Tonal Button** (`primaryContainer` / `secondaryContainer`) | Medium-emphasis secondary navigation or AI action |
| **Exclude Domain / Cancel / Browse More** | **Outlined Button** (`outline`) | Low-emphasis utility action |
| **Edit / Expand Trail / Undo** | **Text Button** | Inline card/toast action with `>= 36px` click target |
| **Theme / Project / Task Tags & Filters** | **Filter Chips & Input Chips** | `32px` height, `8px` radius, clear `x` remove or checkmark selected state |
| **S2 Sidebar** | **M3 Navigation Drawer / Rail** | `#F8F9FA` background; active Project highlighted with `primaryContainer` (`#EDF4FF`) pill |
| **S3 Card Detail & `±5` Context** | **M3 Modal/Docked Side Sheet** | `480px–560px` right drawer (`#FFFFFF`); `Esc` closes; keeps `S2` scroll position |
| **S4 Share & S5 Notion Export** | **M3 Basic Dialog** | `520px` max width (`#FFFFFF`), explicit close/cancel, scrim `rgba(23,25,30,0.36)` |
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
  /* Harmonized Accent Tokens (Laotech-Inspired) */
  --queinb-accent-azure: #1b6ef3;
  --queinb-accent-emerald: #16a36e;
  --queinb-accent-saffron: #e8a817;
  --queinb-accent-crimson: #c92a4a;

  /* Material Design 3 — Light Mode (Pure White Canvas) */
  --md-sys-color-primary: #1b6ef3;
  --md-sys-color-on-primary: #ffffff;
  --md-sys-color-primary-container: #edf4ff;
  --md-sys-color-on-primary-container: #0b3b8c;

  --md-sys-color-secondary: #10855b;
  --md-sys-color-on-secondary: #ffffff;
  --md-sys-color-secondary-container: #e8f7f0;
  --md-sys-color-on-secondary-container: #0a4b33;

  --md-sys-color-tertiary: #a66008;
  --md-sys-color-on-tertiary: #ffffff;
  --md-sys-color-tertiary-container: #fff8e6;
  --md-sys-color-on-tertiary-container: #5c3400;

  --md-sys-color-error: #c92a4a;
  --md-sys-color-on-error: #ffffff;
  --md-sys-color-error-container: #fdf0f3;
  --md-sys-color-on-error-container: #6e1126;

  --md-sys-color-surface: #ffffff;
  --md-sys-color-surface-container-lowest: #ffffff;
  --md-sys-color-surface-container-low: #f8f9fa;
  --md-sys-color-surface-container: #f2f4f7;
  --md-sys-color-surface-container-high: #eaecef;

  --md-sys-color-on-surface: #17191e;
  --md-sys-color-on-surface-variant: #5b616e;
  --md-sys-color-outline: #8e95a4;
  --md-sys-color-outline-variant: #e6e8ee;
}

.dark {
  --md-sys-color-primary: #7ab2ff;
  --md-sys-color-on-primary: #002d6b;
  --md-sys-color-primary-container: #163668;
  --md-sys-color-on-primary-container: #dceaff;

  --md-sys-color-secondary: #5ac99e;
  --md-sys-color-on-secondary: #003824;
  --md-sys-color-secondary-container: #0e4430;
  --md-sys-color-on-secondary-container: #d7f5e8;

  --md-sys-color-tertiary: #f2c14e;
  --md-sys-color-on-tertiary: #3d2900;
  --md-sys-color-tertiary-container: #473208;
  --md-sys-color-on-tertiary-container: #fff2ce;

  --md-sys-color-error: #f27d93;
  --md-sys-color-on-error: #590b1e;
  --md-sys-color-error-container: #5e1526;
  --md-sys-color-on-error-container: #ffe3e9;

  --md-sys-color-surface: #141518;
  --md-sys-color-surface-container-lowest: #0f1013;
  --md-sys-color-surface-container-low: #1b1d22;
  --md-sys-color-surface-container: #22252c;
  --md-sys-color-surface-container-high: #2a2e37;

  --md-sys-color-on-surface: #f1f3f7;
  --md-sys-color-on-surface-variant: #a9b0be;
  --md-sys-color-outline: #757c8c;
  --md-sys-color-outline-variant: #2e323d;
}
```
