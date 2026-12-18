# UX Spec — Warehouse Stock Monitor

Theme: **JetBrains Darcula** (dark IDE look). UI font: **Inter**. Read this file only when working on HTML or CSS.

## 1. Color palette

Base values come from Darcula. Two Darcula colors are adjusted because they fail the 4.5:1 text contrast on the dark background: `#808080` (about 3.6:1) and the string green `#6A8759` (about 3.5:1). They are replaced for text by `#999999` and `#A5C261`.

| Token | Value | Use |
|---|---|---|
| `--color-background-page` | `#2B2B2B` | Page background (Darcula editor) |
| `--color-background-surface` | `#313335` | Summary cards, table body, panels |
| `--color-background-toolbar` | `#3C3F41` | Header, controls bar, table header row, hover |
| `--color-background-input` | `#45494A` | Inputs and selects |
| `--color-border-subtle` | `#323232` | Dividers between rows |
| `--color-border-default` | `#555555` | Borders of inputs, cards, table |
| `--color-text-primary` | `#A9B7C6` | Body text |
| `--color-text-emphasis` | `#DADADA` | Page title, summary values, product names |
| `--color-text-muted` | `#999999` | Labels, secondary text (never `#808080` for text) |
| `--color-accent-primary` | `#4B6EAF` | Primary button background (text white) |
| `--color-accent-primary-hover` | `#5A7FC2` | Primary button hover |
| `--color-focus-ring` | `#6897BB` | 2 px focus outline, offset 2 px |
| `--color-selection` | `#214283` | `::selection` background |
| `--color-reorder-accent` | `#CC7832` | Left border of flagged rows (Darcula keyword orange) |
| `--color-reorder-background` | `rgba(204, 120, 50, 0.12)` | Flagged row tint |
| `--color-reorder-badge-background` | `rgba(204, 120, 50, 0.20)` | Badge `Needs reorder` background |
| `--color-reorder-text` | `#FFC66D` | Badge `Needs reorder` text (Darcula function yellow) |
| `--color-status-ok` | `#A5C261` | Text of status `OK` |
| `--color-error` | `#FF6B68` | Error text and icon |
| `--color-error-background` | `rgba(188, 63, 60, 0.15)` | Error panel background |
| `--color-error-border` | `#BC3F3C` | Error panel border |
| `--color-accent-decorative` | `#9876AA` | Decoration only (header accent line); never for text |

Starter block:

```css
:root {
  color-scheme: dark;
  --color-background-page: #2B2B2B;
  --color-background-surface: #313335;
  --color-background-toolbar: #3C3F41;
  --color-background-input: #45494A;
  --color-border-subtle: #323232;
  --color-border-default: #555555;
  --color-text-primary: #A9B7C6;
  --color-text-emphasis: #DADADA;
  --color-text-muted: #999999;
  --color-accent-primary: #4B6EAF;
  --color-accent-primary-hover: #5A7FC2;
  --color-focus-ring: #6897BB;
  --color-selection: #214283;
  --color-reorder-accent: #CC7832;
  --color-reorder-background: rgba(204, 120, 50, 0.12);
  --color-reorder-badge-background: rgba(204, 120, 50, 0.20);
  --color-reorder-text: #FFC66D;
  --color-status-ok: #A5C261;
  --color-error: #FF6B68;
  --color-error-background: rgba(188, 63, 60, 0.15);
  --color-error-border: #BC3F3C;
  --color-accent-decorative: #9876AA;

  --font-family-interface: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
  --space-4: 16px; --space-6: 24px; --space-8: 32px;
  --radius-default: 4px;
}
```

Only the dark theme exists; there is no light theme and no theme toggle.

## 2. Typography

Font loading, placed in `<head>` (a stylesheet link, not a library; the fallback stack keeps the page readable if it fails):

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
```

| Element | Size / weight | Notes |
|---|---|---|
| Page title (`h1`) | 20 px / 600 (24 px from 720 px wide) | `--color-text-emphasis` |
| Summary value | 24 px / 600 | `font-variant-numeric: tabular-nums` |
| Summary label, control labels, table header | 12 px / 500, uppercase, letter-spacing 0.04em | `--color-text-muted` |
| Body, table cells | 14 px / 400 | line-height 1.5 |
| Inputs, selects, buttons | **16 px** / 400 | 16 px prevents iOS zoom on focus |
| Product name | 14 px / 500 | `--color-text-emphasis` |
| Status badge | 12 px / 600 | |

All numeric cells (price, stock) and summary values use `font-variant-numeric: tabular-nums` and are right-aligned in the table layout.

## 3. Layout

- Page container: `max-width: 1100px`, centered, horizontal padding 16 px (24 px from 720 px wide).
- Vertical order: header (title + short subtitle) → summary (3 cards) → controls bar → content area (loading / error / empty / table).
- Breakpoint: **720 px**. Below it the card layout is used; from 720 px up the real table is used.

## 4. Components

**Header.** Title `Warehouse Stock Monitor`, subtitle `Northwind products and reorder status` in muted text. A 2 px bottom line in `--color-accent-decorative`.

**Summary cards (3).** Surface background, 1 px `--color-border-default`, radius 4 px, padding 12 px 16 px. Muted label on top, large emphasis value below. Labels: `Products shown`, `Need reorder`, `Stock value (USD)`. Mobile: the three cards stack in one column, each as a row with the label left and the value right (compact). From 720 px: three equal columns. The `Need reorder` value uses `--color-reorder-text` when above 0. The container has `aria-live="polite"`.

**Controls bar.** Toolbar background, 1 px border, padding 12 px. Contains: category select, name search input (`type="search"`, placeholder `Search by name`), sort select. Each control has a visible `<label>`. Mobile: stacked, full width. From 720 px: one row, search input takes the remaining width. Inputs: `--color-background-input` background, 1 px `--color-border-default`, text `--color-text-primary`, height 44 px, radius 4 px; on focus a 2 px `--color-focus-ring` outline with 2 px offset; disabled state at 50% opacity.

**Table (from 720 px).** Table header row on toolbar background; body on surface background; rows separated by 1 px `--color-border-subtle`; row hover `--color-background-toolbar`. Cell padding 10 px 12 px. Column alignment: Name, Category, Supplier, Status left; Price and In stock right. The table sits in a wrapper with `overflow-x: auto` as a safety net on narrow tablets.

**Flagged row (`Needs reorder`).** Background `--color-reorder-background` and a 3 px left border `--color-reorder-accent`, together with the status badge, so the signal never depends on color alone.

**Status badge.** Pill, radius 999 px, padding 2 px 8 px.
- `Needs reorder`: background `--color-reorder-badge-background`, text `--color-reorder-text`, prefixed with `▲ `.
- `OK`: transparent background, text `--color-status-ok`.
- `Discontinued`: transparent background, 1 px dashed `--color-border-default`, text `--color-text-muted`.

**Card layout (below 720 px, 375 px target).** The `<table>` elements are restyled with CSS only: `table, tbody, tr, td { display: block }`, header row visually hidden. Each `<tr>` becomes a card: surface background, 1 px border, radius 4 px, padding 12 px, 8 px gap between cards, flagged cards keep the left border and tint. Inside a card: product name as the first line (emphasis, with the status badge on the same line, right side), then a two-column grid of the remaining fields, each cell showing its label (from the `data-label` attribute through `::before { content: attr(data-label) }`, muted, 12 px) and the value. The page never scrolls horizontally at 375 px.

**Loading state.** Centered block with a CSS-only spinner (2 px ring in `--color-accent-primary`, transparent top, 800 ms linear rotation, disabled under `prefers-reduced-motion`) and the text `Loading products…`. `aria-busy="true"` on the content area.

**Error state.** Panel with `--color-error-background`, 1 px `--color-error-border`, radius 4 px, padding 16 px. Title in `--color-error` (`Could not load products`), the specific reason in primary text (network, timeout, or HTTP status), and a `Retry` primary button (background `--color-accent-primary`, white text, hover `--color-accent-primary-hover`, height 44 px, padding 0 16 px). `role="alert"`.

**Empty state.** Centered muted text `No products match the current filters.` inside the surface panel.

## 5. Accessibility and interaction

- Text contrast at least 4.5:1 on every background used; interactive and focus indicators at least 3:1.
- Touch targets at least 44 px high on mobile.
- Never remove the focus outline without replacing it; use `:focus-visible`.
- Use semantic elements: `header`, `main`, `table`, `th scope="col"`, `label`, `button`.
- Respect `prefers-reduced-motion` (no animation).
- `::selection` uses `--color-selection` with `--color-text-emphasis`.
