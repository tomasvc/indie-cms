---
name: Freelance OS (Workroom)
description: The dashboard's visual world and the app's navigation rail. Sage paper, white panels, one deep-green statement, lime only on the open-action count.
colors:
  accent: "#125f4b"
  accent-dark: "#74d3a9"
  on-accent: "#ffffff"
  on-accent-dark: "#06231a"
  statement: "#112e28"
  statement-dark: "#04140f"
  on-statement: "#ffffff"
  on-statement-dark: "#e9f2ee"
  frost: "#c3d9d0"
  frost-dark: "#a7c3b8"
  mint: "#97e5be"
  seam: "#36564d"
  seam-dark: "#23423a"
  lime: "#dcfa87"
  mist: "#d8ebe1"
  rail-active: "#2d5246"
  rail-active-dark: "#21433a"
  late: "#ad3b27"
  late-dark: "#f19580"
  warn: "#ffece3"
  warn-dark: "#44241c"
  soft: "#e2f4ec"
  soft-dark: "#1d3a30"
  paper: "#edf2ef"
  paper-dark: "#13211d"
  panel: "#ffffff"
  panel-dark: "#1a2c27"
  ink: "#162e2a"
  ink-dark: "#e4eeea"
  sub: "#506761"
  sub-dark: "#9bb2ab"
  rule: "#d4e1da"
  rule-dark: "#2b433a"
  tile: "#f0f3f1"
  tile-dark: "#22362f"
typography:
  display:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "\"tnum\""
  headline:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.4
  label:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.35
  code:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 500
rounded:
  badge: "10px"
  control: "12px"
  panel: "21px"
spacing:
  gap: "16px"
  gap-wide: "20px"
  panel-x: "18px"
  panel-x-wide: "26px"
components:
  panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "22px 26px 8px"
  statement:
    backgroundColor: "{colors.statement}"
    textColor: "{colors.on-statement}"
    rounded: "{rounded.panel}"
    padding: "24px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  row-action:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    width: "152px"
    height: "44px"
  icon-tile-late:
    backgroundColor: "{colors.warn}"
    textColor: "{colors.late}"
    rounded: "{rounded.control}"
    size: "40px"
  icon-tile-muted:
    backgroundColor: "{colors.tile}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    size: "40px"
  icon-tile-ok:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.control}"
    size: "40px"
  rail-item:
    textColor: "{colors.frost}"
    typography: "{typography.label}"
    rounded: "14px"
    padding: "14px 4px 10px"
    width: "74px"
  rail-item-active:
    backgroundColor: "{colors.rail-active}"
    textColor: "{colors.on-statement}"
  count-badge:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.statement}"
    rounded: "{rounded.badge}"
    padding: "0 8px"
    height: "28px"
---

# Design System: Freelance OS (Workroom)

## Overview

**Creative North Star: "The Workroom"**

A workroom, not a report. The things to act on and the balance owed sit side by side at the top of the page, and every row carries its own action, so the visitor reads and acts in the same place. Analytics wait behind one disclosure instead of filling the screen with charts. The mood is calm, practical and a little warm: sage paper, clean white panels, and one deep-green slab that holds the money.

Density is moderate. Rows are about 72px tall on wide layouts with generous gaps, and type stays at 13–15px for working text, so a full morning queue fits without feeling cramped. Colour carries status only. Green means the account and its progress, rust means late, amber flags revenue risk, and lime marks the one number that says how much needs doing.

**Scope.** Workroom governs two things:
- the dashboard (`app/(authenticated)/dashboard/`), whose tokens are scoped under `.workroom` in `app/globals.css`;
- the app's navigation: the rail on desktop, and the top bar and sheet on phones. It is shared chrome, so it is Workroom on every page; its tokens sit on the sidebar element itself.

Every other page's content, and portaled dialogs and toasts, still use the incumbent shadcn tokens with Geist. Extending Workroom to another page is a deliberate decision, not a default.

**Key Characteristics:**
- Sage paper ground with white panels at a soft 21px radius.
- One dark statement slab per screen, holding the money figure.
- Rows led by 40px rounded icon tiles in three tones (late, muted, ok).
- Row actions share one fixed box, so the action column reads as a column.
- Flat: depth comes from tone, never shadow.
- Manrope throughout, Geist Mono only for invoice codes.
- A narrow dark rail with stacked icon-over-label items; never icon-only.

### Named Rules
**The Scope Rule.** Workroom tokens apply inside `.workroom` and on the navigation shell, and nowhere else until the user decides to extend the world. New dashboard sections use them; other pages do not borrow them piecemeal.

## Colors

A cool, green-leaning neutral palette with one deep accent family, one warning family, and a single acid highlight.

Every token has a light and a dark value (`*-dark` keys). The dark set is derived, not inverted: the statement stays the deepest surface on the page, and a seam border separates it from the darker ground.

### Primary
- **Workroom Green** (accent): the primary action (New invoice), progress bars, the "ok" icon tone, links, focus rings. Lightens to a minty green in dark mode so it holds AA on the dark panel.
- **Statement Green** (statement): the Owed-to-you slab and the navigation rail. They are the darkest surfaces on the page in both themes.

### Secondary
- **Frost** (frost): secondary text on the statement (labels, meta, notes).
- **Mint** (mint): positive change on the statement and the lead segment of the client-insights donut.
- **Seam** (seam): rules inside the statement, and the edge of the statement and the rail in dark mode.
- **Rail Moss** (rail-active): the current page's item on the rail, with Panel White text.
- **Mist** (mist): the logo tile and avatar fallback, with Statement Green text. It is defined at the root, because the shell uses it on every page.

### Tertiary
- **Lime** (lime): the open-action count badge beside "Needs attention". Text on it is always Statement Green in its light value, in both themes.
- **Rust** (late): overdue text and the late icon tone. Revenue-risk glyphs use the app's own amber `--warning` token, which Workroom does not override.
- **Blush** (warn): the background of the late icon tile.
- **Leaf** (soft): the background of the ok icon tile.

### Neutral
- **Sage Paper** (paper): the page ground, including the strip behind the app header on the dashboard route.
- **Panel White** (panel): cards and outline buttons.
- **Ink** (ink): primary text.
- **Lichen** (sub): secondary text, meta lines, captions.
- **Rule** (rule): dividers, outline-button borders, input borders, empty progress tracks.
- **Stone** (tile): the muted icon tile, project initials tiles, skeletons.

### Named Rules
**The Lime Rule.** Lime appears once per screen, on the open-action count. It never decorates, never marks success, and never becomes a button.

**The One Slab Rule.** Inside the page content, only the statement is dark. A second dark surface there would split the page's single point of gravity. The rail shares the statement's green, but it is chrome at the window edge, and it never holds figures.

**The Rust Means Late Rule.** Rust is reserved for overdue status. Destructive actions inherit it through `--destructive`, but no decorative use is allowed.

## Typography

**Display Font:** Manrope (with ui-sans-serif, system-ui)
**Body Font:** Manrope
**Label/Mono Font:** Geist Mono, for invoice codes only

**Character:** Manrope's rounded geometry and heavy weights give the figures presence without a separate display face. The mono face marks reference codes as data, not words.

### Hierarchy
- **Display** (600, 52px wide / 36px phone, line-height 1, −0.04em): the Owed-to-you amount. One per screen.
- **Headline** (700, 36px wide / 32px phone, line-height 1.1, −0.03em): the page title. The attention title is a step down (700, 22px wide / 20px phone, −0.02em) because it is the first thing to read.
- **Title** (700, 18px, −0.01em): section titles. Secondary statement figures use 600 at 28px wide / 24px phone.
- **Body** (500–600, 14–15px): row titles at 15px semibold, buttons at 14px semibold, body text at 14px medium.
- **Label** (500, 13px): meta lines, dates, captions, in Lichen. Rail labels use 600 at 12px, in Frost.

### Named Rules
**The Whole Amount Rule.** Money prints without ".00" when an amount has no cents. Real cents stay. Every amount goes through the currency-aware formatters. Different currencies are listed side by side, joined with " · ", and never summed.

**The Tabular Figures Rule.** Every amount, count and percentage sets `tabular-nums`, so the digits stay still when a figure rolls to a new value.

## Layout

The dashboard is its own size container (`@container/dash`). Every responsive change keys off the container's width, not the viewport's, so it adapts correctly when the sidebar opens or closes.

- **Phone (under 56rem):** one column. The statement comes first, then Client insights joined to its bottom edge when open, then Needs attention, then projects, deadlines, unpaid invoices and recent activity. Projects and unpaid invoices fold behind a summary row. Row actions drop below the row text and stay 44px tall.
- **Wide (56rem and up):** two columns in the ratio 728 : 396, with the right column at least 19rem.
  - Left column: Needs attention, then one panel holding Active projects and Unpaid invoices.
  - Right column: the statement, then Task deadlines and Recent activity sitting unboxed on the paper.
  - When Client insights opens, the grid switches to three rows: attention and statement, then the insights band spanning both columns, then the rest. Nothing remounts.
- **Rhythm:** a 16px gap on phone and 20px on wide layouts. The page stack uses 20/24px. Panels pad 18px on phone and 26px from 42rem.
- **Shell:** from 768px a fixed 94px rail floats 16px in from the window's top, left and bottom edges, and content starts 24px after it. Below 768px the rail becomes a sticky 56px top bar holding menu, name, theme and account; the menu opens the rail as a sheet.
- **Panel-level containers:** each panel is its own container too. Rows go to one line at 32rem: the unpaid-invoice ledger becomes a subgrid table, and the attention rows gain a fixed action column.

### Named Rules
**The Names Truncate, Figures Don't Rule.** Only names (clients, projects, tasks) may truncate. Money, dates and codes never truncate: their columns size to the widest value (subgrid `auto` tracks) and use `nowrap`.

## Elevation & Depth

Flat. Surfaces never carry a shadow. Depth comes from tone:
- paper sits under white panels;
- the statement is the darkest plane;
- icon tiles are tinted wells inside a row.

In dark mode the steps are kept (ground #13211d, panel #1a2c27, statement #04140f), and the statement gains a 1px seam border so its edge stays visible.

The only shadow on the page is a state response, inherited from the app's shared button: outline buttons lift slightly on hover.

### Shadow Vocabulary
- **Hover lift** (`box-shadow: 0 1px 3px oklch(0 0 0 / 7%), 0 1px 2px oklch(0 0 0 / 4%)`): outline buttons on hover only, from the shared `--c-shadow` token.

### Named Rules
**The Tonal Depth Rule.** Surfaces separate by value, not by shadow. If two planes need more separation, widen the tonal step; don't add a shadow. The button hover lift is a state, not a surface.

## Shapes

Soft and consistent:
- Panels and the statement use a 21px radius.
- The navigation rail uses 22px, and its items use 14px.
- Every control and icon tile uses 12px: buttons, row actions, date pills, icon tiles.
- The lime count badge uses 10px.

When Client insights opens on phone, the statement drops its bottom corners and the band drops its top corners, so the two read as one shape. Progress bars are fully rounded, 8px tall. Dividers are 1px rules in the Rule colour, inset from panel edges. The 30-day note on the statement carries a small frost corner bracket (1.5px, 6px radius) that ties it to the figure above.

## Components

### Buttons
- **Shape:** gently rounded (12px), 44px tall.
- **Primary:** Workroom Green with white text, 14px semibold, 14px horizontal padding. Used once, for New invoice.
- **Outline:** a white panel fill with a 1px Rule border and Ink text. On hover it takes the Stone fill and a faint lift. Used for Log time and New project.
- **Row action:** an outline button in a fixed box, 152px wide, 44px tall on touch layouts and 40px from the 56rem layout. Record payment, Open task and Invoice time all share it, so the action column aligns across row types.
- **Primary hover:** Workroom Green at 90%.
- **Focus:** the shadcn focus ring in Workroom Green.

### Cards / Containers
- **Panel:** a white panel at 21px radius with no border and no shadow. Padding is 18px, or 26px horizontally from 42rem.
- **Statement:** Statement Green at 21px radius, with 24px padding (18px on phone). It contains:
  - a header line: "Owed to you" with the count and currency meta;
  - the display figure, with digits that roll to new values;
  - the 30-day note;
  - a two-cell definition list, Paid this month and Left to invoice;
  - the Client insights disclosure button.

### Icon tiles
- **Style:** a 40px rounded square (12px radius) holding an 18px line icon. It leads every attention row and every project row.
- **Tones:**
  - late: Blush ground, Rust glyph (overdue invoices);
  - muted: Stone ground, Ink glyph (tasks, initials);
  - ok: Leaf ground, Workroom Green glyph (unbilled time, caught-up state).

### Count badge
- **Style:** Lime, 28px tall, 10px radius, 14px extra-bold tabular figures in Statement Green. It sits beside the attention title. Screen readers hear the count followed by "items".

### Rows
- **Attention row:**
  - layout: tile, title over meta, status, action;
  - title: the money first ("$3,105 from Fieldnote"), followed by a mono invoice code and the project;
  - status: Rust for overdue, Workroom Green for logged hours.
  - When a payment is recorded, the row swaps to a Paid label, then collapses its height over 250ms (ease-out) so the rows below slide up.
- **Project row:** the whole row is one link. It shows initials, name over client, status, an 8px progress bar with `role="progressbar"`, the percent, and an arrow.
- **Ledger row (unpaid invoices):** client, code, due status, amount and action. From 32rem it becomes a subgrid table.

### Navigation
- **Rail (768px and up):**
  - A 94px Statement Green column with a 22px radius, floating 16px from the window edge. In dark mode it gets a 1px seam edge.
  - Top: the Mist logo tile (40px, 12px radius, "OS" in extra-bold Statement Green).
  - Then the four destinations as stacked items: a 20px icon over a 12px semibold label, 74px wide, 14px radius.
  - Item colours: inactive items are Frost; hover tints them with Rail Moss at 50%; the current page is solid Rail Moss with Panel White text and `aria-current="page"`.
  - At the foot: the theme switch (44px round) and the account avatar (36px, Mist fallback initials). Both menus open to the right.
  - The rail is pinned open. It is already the compact form, and the only smaller form would be icon-only navigation.
- **Phone bar (under 768px):**
  - A sticky 56px bar on the page ground with a 1px rule below.
  - Contents: a 44px menu button, "Freelance OS" in 17px bold, then the theme switch and the avatar.
  - The menu opens the rail as an 18rem sheet. It holds the logo and name, then 48px rows with icon and label side by side.
  - Choosing a destination closes the sheet.
- **Focus:** inside the rail, focus rings are Mint.
- **Dashboard ground:** the Workroom tokens reach the whole shell wrapper through a `:has(.workroom)` rule, so the gutter around the rail is Sage Paper too.

### Motion
- Amounts roll digit by digit when they change (500ms, `cubic-bezier(0.22, 1, 0.36, 1)`).
- Leaving rows collapse via a `grid-template-rows` transition (250ms ease-out).
- The page fades in on load (150ms, opacity only).
- Both movements switch off under `prefers-reduced-motion`. The opacity-only fade still runs.

## Do's and Don'ts

### Do:
- **Do** keep Lime on the open-action count and nowhere else.
- **Do** print every amount through the currency-aware formatter. Whole amounts drop ".00", and mixed currencies are joined with " · ", never summed.
- **Do** give every row action the same box: 152px wide, 44px tall on touch layouts, 40px from 56rem, 12px radius.
- **Do** lead list rows with a 40px icon tile in one of the three tones (late, muted, ok).
- **Do** key responsive changes off the `dash` container or a panel's own container, not the viewport.
- **Do** keep 44px touch targets on phone layouts.

### Don't:
- **Don't** put shadows on surfaces. Depth is tonal (paper, panel, statement).
- **Don't** add a second dark slab inside the page. The statement is the only dark surface in the content; the rail is the only dark chrome.
- **Don't** use Rust for anything but overdue status.
- **Don't** truncate money, dates or invoice codes. Only names may truncate.
- **Don't** apply Workroom tokens outside `.workroom` and the navigation shell until the user extends the world further.
- **Don't** ship icon-only primary navigation. Rail items always carry their label.
