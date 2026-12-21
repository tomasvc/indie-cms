---
name: Workroom
description: The visual world of the whole signed-in app and the public invoice page. Rose-grey paper, white panels, a damson rail, one signature per page, lime only on the count that asks for action.
colors:
  accent: "oklch(0.47 0.09 350)"
  accent-dark: "oklch(0.8 0.07 345)"
  on-accent: "oklch(1 0 0)"
  on-accent-dark: "oklch(0.22 0.04 350)"
  statement: "oklch(0.29 0.055 350)"
  statement-dark: "oklch(0.33 0.05 350)"
  on-statement: "oklch(1 0 0)"
  on-statement-dark: "oklch(0.96 0.006 350)"
  frost: "oklch(0.84 0.03 350)"
  frost-dark: "oklch(0.8 0.03 350)"
  mint: "oklch(0.82 0.065 345)"
  seam: "oklch(0.4 0.05 350)"
  seam-dark: "oklch(0.45 0.05 350)"
  lime: "oklch(0.92 0.16 118)"
  mist: "oklch(0.93 0.025 350)"
  rail-active: "oklch(0.38 0.055 350)"
  rail-active-dark: "oklch(0.32 0.04 350)"
  late: "oklch(0.52 0.16 31)"
  late-dark: "oklch(0.76 0.116 33)"
  warn: "oklch(0.956 0.02 40)"
  warn-dark: "oklch(0.3 0.05 30)"
  soft: "oklch(0.95 0.02 350)"
  soft-dark: "oklch(0.31 0.04 350)"
  paper: "oklch(0.958 0.006 350)"
  paper-dark: "oklch(0.2 0.012 350)"
  panel: "oklch(1 0 0)"
  panel-dark: "oklch(0.24 0.016 350)"
  ink: "oklch(0.22 0.025 350)"
  ink-dark: "oklch(0.94 0.008 350)"
  sub: "oklch(0.48 0.03 350)"
  sub-dark: "oklch(0.74 0.02 350)"
  rule: "oklch(0.9 0.012 350)"
  rule-dark: "oklch(0.33 0.02 350)"
  tile: "oklch(0.95 0.006 350)"
  tile-dark: "oklch(0.28 0.014 350)"
typography:
  display:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "\"tnum\""
  hero:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  page:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  heading:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.45
  meta:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  mark: "3px"
  chip: "8px"
  badge: "10px"
  control: "12px"
  row: "14px"
  card: "16px"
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
    typography: "{typography.caption}"
    rounded: "{rounded.row}"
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
  project-mark:
    textColor: "{colors.on-accent}"
    rounded: "{rounded.card}"
    size: "56px"
  invoice-document:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "40px"
  filter-chip-active:
    backgroundColor: "{colors.tile}"
    textColor: "{colors.ink}"
    rounded: "{rounded.badge}"
    height: "36px"
---

# Design System: Workroom

## Overview

**Creative North Star: "The Workroom"**

A workroom, not a report. The things to act on and the balance owed sit side by side at the top of the dashboard, and every row carries its own action, so the visitor reads and acts in the same place. Analytics wait behind one disclosure instead of filling the screen with charts. The mood is calm and practical, with some character: rose-grey paper, clean white panels, a damson plum rail, and a dusty mulberry for every action. Every colour is muted and complex rather than pure, and the neutrals carry a trace of the slab's hue.

Density is moderate. Rows are about 72px tall on wide layouts with generous gaps, and type stays at 13–15px for working text, so a full morning queue fits without feeling cramped. Colour carries status only. Mulberry means the account and its progress, rust means late, and lime marks the one number that says how much needs doing.

**Scope.** Workroom governs:
- every signed-in page under `app/(authenticated)/`: Dashboard, Projects, project pages and their tabs, Clients, client pages, Invoices, invoice pages and forms, Settings, Onboarding, and the not-found pages;
- the navigation shell: the rail on desktop, and the top bar and sheet on phones;
- the public invoice page at `/share/invoice/[token]`, so a client sees the same document the freelancer sees.

The sign-in, sign-up and password pages are Workroom too: `AuthFrame` carries the `workroom @container/page` scope. Their left half is the statement slab at panel radius, with the contour shader drifting in it (`--auth-panel-bg`, `--auth-accent`, `--auth-accent-solid` re-point the shader to slab, pale rose and seam), the logo tile, and a two-line sentence-case headline that says what the product does. No stats, testimonials or customer claims appear there: none exist. On phones the slab is hidden and the logo sits above the form.

**How the scope is wired.** The `workroom` class sits on the authenticated layout's `SidebarProvider`, and on the share page's `main`. The token block in `app/styles/workroom.css` matches `:where(body:has(.workroom)), .workroom`, so dialogs, menus and toasts that portal to `body` get Workroom tokens too.

The shared UI primitives (Card, Button, Input, Select, Typography) read a small set of primitive tokens. Their `:root` values are the shadcn defaults; `.workroom` re-points them:

| Token | Workroom value | Used by |
|---|---|---|
| `--control-h` | 2.75rem (44px) | Button, Input, Select height |
| `--control-weight` | 600 | Button label weight |
| `--panel-radius` | 21px | Card radius |
| `--panel-edge` | transparent | Card border, and the rule under a card header |
| `--panel-shadow` | none | Card shadow |
| `--page-title-size` | 32px, 36px from 40rem | Typography `pageTitle` |
| `--page-title-weight` / `-track` / `-leading` | 700 / −0.03em / 1.1 | Typography `pageTitle` |
| `--card-title-size` / `-weight` / `-track` | 18px / 700 / −0.01em | Card title, Typography `cardTitle` |

A new page needs no opt-in: it sits inside the layout, so it is Workroom. A new primitive that has a size, radius or weight should read one of these tokens rather than hard-code the incumbent value.

**Workroom primitives are the standard.** App screens are built from `components/workroom.tsx` (`panelClass`, `PageHeader`, `SectionTitle`, `FormSection`, `FactRow`, `rowActionClass`, `rowLinkClass`), `StatusLabel`, `Segmented` and the type-ramp tokens. `Card` and `Typography` remain only as shadcn internals that read the tokens above; no screen under `app/` imports them, and new screens shouldn't either.

**Key Characteristics:**
- Rose-grey paper ground with white panels at a soft 21px radius.
- One signature per page, so each page is recognisable at a glance: the dark statement slab on the dashboard, the money strip and the invoice document on Invoices, the colour tile and schedule on a project.
- Every page opens with the same header: a 32–36px bold title, a line under it, and the page's actions at the right.
- Rows led by 40px rounded tiles: icon tiles in three tones, and a colour mark wherever a project appears. Client rows have no tile; the name is the identifier.
- Flat: depth comes from tone, never shadow.
- Manrope throughout, with tabular figures for codes, money and dates. No monospace face is loaded.
- A narrow dark rail with stacked icon-over-label items; never icon-only.

### Named Rules
**The One Signature Rule.** Each page has one element that is its own and appears nowhere else. The pages share the header, panels, rows and tokens, so they read as one product; the signature is how the visitor knows where they are. Do not copy one page's signature onto another, and do not give a page two.

| Page | Signature |
|---|---|
| Dashboard | The dark statement slab holding Owed to you |
| Invoices | The money strip, then the list beside the invoice shown as a document. On narrow screens the strip's breakdown folds behind a one-line summary ("1 overdue \| 3 not due \| 2 in drafts"), and the open invoice shows its amount due above its actions. |
| Project | The project's colour tile in the header, and the schedule across the page |
| Client | The client's initials tile in the header; one panel holding Projects then Invoices; money and contact in an unboxed aside |
| Projects, Clients | One panel of rows; on Projects, status groups are sub-headings divided by rules inside it |


### Design Principles
Learned from the project page's critiques (Dec 2026). Each one is a check to run on any screen, with the case that taught it.

1. **One filled action per view, chosen by the view.** Ask what this tab or panel is for, and fill only that button. The same button can be filled on one tab and outline on the next. Example: Log time is filled on Overview and Time, Add task on Tasks, and Close out on Overview only. When a strip already offers the next step, the aside's own actions step back to links.
2. **Order by what the work runs on.** Hourly work runs on its time log, so Time comes first. A fee runs on milestones, so they lead. One order for every kind of project puts empty panels above the real work.
3. **The next action goes wherever the visitor is.** Money waiting on the work shows on every surface where it can be acted on, not only the summary. Example: the next-step strip appears on Overview and on the Invoices tab.
4. **No verdict without its reason, in numbers the visitor can check.** "At risk" always comes with the figures behind it, the scope it refers to ("Whole project", "Next milestone") and a way to see how it's measured.
5. **One fact, one wording, one figure.** Counts, dates, hours and money read the same everywhere ("0 of 2 tasks done", "Reached Nov 20", "23.75 h"). When two figures differ on purpose, each label says what it includes ("incl. €240 of expenses", "Not counting €203 to rebill"). Numbers that only look inconsistent still read as bugs, and in a money app that costs trust.
6. **Design every state, not the demo.** Before calling a screen done, look at it empty, at zero, finished, archived, without dates, in the other billing type, in several currencies, and with void items. Most late findings were edge states.
7. **Show nothing that can't say something.** A 0% bar, a 100% bar on finished work, the same measure drawn twice, a link to edit nothing, a currency code repeated: hide each until it means something.
8. **Copy knows the state and its tense.** A finished project doesn't get "as you work", "yet" or "Add a task". Actions name their object and amount ("Invoice €440 of time", "Delete Helio brand refresh?").
9. **Wide screens get a measure too.** Bars and facts keep a readable width (about 40rem), and related content sits beside them instead of being stretched to fill the panel.
10. **Decide what gives way first.** On a narrow row, choose the truncation order: secondary details (an invoice code) drop before identifying text (the description), and key facts ("Waits on …") get their own line. Phones stay lean on purpose, and learn-once aids such as "How these are measured" stay desktop-only.

## Colors

Damson: neutrals with a faint trace of plum (hue 350), one mulberry accent family, one warning family, and a single chartreuse highlight from the other side of the wheel. Every hue is muted, not pure: no saturated blues or purples, and no stock zinc-and-one-accent theme. The earlier all-green palette lives on as Forest under Settings → Appearance, with Riso, Bookbinder, Proof and Saltmarsh (`lib/palette.ts`, `workroom.css`).

Every token has a light and a dark value (`*-dark` keys). The dark set is derived, not inverted: the statement stays the deepest surface on the page, and a seam border separates it from the darker ground.

### Primary
- **Mulberry** (accent): the primary action, progress bars, the "ok" tone, links, focus rings. Lightens to a greyed mauve in dark mode so it holds AA on the dark panel; it stays lighter and greyer than the salmon late tone, so the two never read as one.
- **Damson** (statement): the dashboard's Owed-to-you slab and the navigation rail. They are the darkest surfaces in light mode; in dark mode the statement lifts above the panels and the rail stays deepest.

### Secondary
- **Frost** (frost): secondary text on the statement (labels, meta, notes).
- **Rose** (mint): a pale rose for positive change on the statement and the lead segment of the client-insights donut.
- **Seam** (seam): rules inside the statement, and the edge of the statement and the rail in dark mode.
- **Rail Plum** (rail-active): the current page's item on the rail, with Panel White text.
- **Mist** (mist): the logo tile, avatar fallback and the demo banner, with Damson text. It is defined at the root, because the shell uses it on every page.

### Tertiary
- **Lime** (lime): the count badge on the one list that asks for action (see the Lime Rule). Text on it is always Damson in its light value, in both themes.
- **Rust** (late): overdue text, the late tone, the invoice stamp when overdue.
- **Blush** (warn): the background of the late tile.
- **Wash** (soft): the background of the ok tile and the Paid chip.

Revenue risks (one client carrying most of the income, a client with nothing open) are listed under Client insights with Rose dots. They are notes about the shape of the business, not warnings, so they take no warning colour.

### Neutral
- **Paper** (paper): the page ground.
- **Panel White** (panel): panels, the invoice document, outline buttons, kanban cards.
- **Ink** (ink): primary text.
- **Pewter** (sub): secondary text, meta lines, captions.
- **Rule** (rule): dividers, outline-button borders, input borders, empty progress tracks.
- **Stone** (tile): muted tiles, the client header tile, the active segment inside a panel, kanban columns, skeletons.

### Status labels
A status is a word with a 6px dot (`StatusLabel`), never a filled pill. Colour carries meaning only, not the difference between statuses:
- going: Mulberry word and dot (an active project);
- late: Rust (overdue);
- neutral: Ink word with a Pewter dot (draft, proposal, review, on hold);
- quiet: Pewter word and dot (completed, archived, an archived client).

`ProjectStatusBadge` and `ClientStatusBadge` map statuses to these tones. A client row shows its status only when the client isn't active. Prefer a status line in words ("11 days overdue", "Paid Dec 3") in rows; the label is for tables, cards and headers.

### Project colours
A project's colour is picked from eight named swatches (`PROJECT_COLORS`): Forest, Teal, Harbour, Indigo, Plum `oklch(0.483 0.093 309)` (the default, nearest the accent), Moss, Bronze and Graphite. Colours are stored as OKLCH. "Custom" reveals a field that takes OKLCH or a pasted hex, and saves either as OKLCH (`lib/colour.ts`; the database converts any hex that arrives another way). Whatever is stored, the `.project-mark` class re-renders it at one lightness with capped chroma (`oklch(from var(--mark) 0.47 min(c, 0.085) h)`, with an 82%-with-black mix as the fallback), so a vivid or pale stored colour still sits inside the palette and holds white initials.

### Named Rules
**The Lime Rule.** Lime appears at most once per screen, on the count of the list that asks for action: Needs attention on the dashboard, Unpaid on Invoices (while something in it is overdue), open tasks on a project. It never decorates, never marks success, and never becomes a button.

**The One Slab Rule.** Inside the page content, only the dashboard's statement is dark, and no other page has a dark slab. A second dark surface would split the page's single point of gravity and blur which page is which. The rail shares the statement's damson, but it is chrome at the window edge, and it never holds figures.

**The Rust Means Late Rule.** Rust is reserved for overdue status. Destructive actions inherit it through `--destructive`, but no decorative use is allowed.

## Typography

**Display Font:** Manrope (with ui-sans-serif, system-ui)
**Body Font:** Manrope
**Label/Mono Font:** none. Codes (INV-2403) are Manrope semibold with tabular figures, on the document as everywhere else. `--font-mono` falls back to the system monospace and is not used in the UI.

**Character:** Manrope's rounded geometry and heavy weights give the figures presence without a separate display face. Everywhere else in the app, invoice codes are Manrope with tabular figures, so they align without switching face mid-row. Manrope's variable is set on `<html>`, so portals can use it; Geist Sans is not loaded.

### Hierarchy
The ramp is a set of Tailwind tokens in `app/styles/theme.css` (`text-caption` … `text-display`), and nothing else sets a font size. Each step has one role. 12, 13, 14 and 15px sit close together on purpose: they are told apart by role and weight (a 15px bold row title over a 13px medium meta line), and merging them would change every form control.

| Token | Size | Role |
|---|---|---|
| `text-display` | 52px | The dashboard's Owed-to-you amount, wide layouts. One per screen. |
| `text-hero` | 36px | Page titles from 40rem; the money strip's owed figure; the display figure on phones; the auth headline. |
| `text-page` | 32px | Page titles on phones; secondary statement figures on wide layouts; the money strip figure on phones. |
| `text-heading` | 22px | The attention title, secondary statement figures on phones, the invoice document's title and total. |
| `text-lead` | 18px | Section and panel titles (`SectionTitle`), dialog titles, the wordmark, the client tile's initials. |
| `text-title` | 15px | Row and card titles (bold), page descriptions (medium). |
| `text-field` | 16px | Form fields (inputs, textareas, selects, input shells) on phones and touch screens only (`max-md:` and `pointer-coarse:`): iOS zooms into any field under 16px when it's focused. Set in the shared field components; a prefix inside a shell inherits it. |
| `text-body` | 14px | Inputs on wide screens with a mouse, buttons, paragraphs, row text. |
| `text-meta` | 13px | Meta lines, dates, field help, in Pewter. |
| `text-caption` | 12px | Rail labels, eyebrows, axis labels, initials in small marks. |

Weights: 500 for reading text, 600 for buttons and labels, 700 for titles and figures; 800 only in the lime count and project initials. `cn()` knows the ramp (`extendTailwindMerge` in `lib/utils.ts`), so a size and a text colour in one class list never cancel each other.

### Named Rules
**The Whole Amount Rule.** Money prints without ".00" when an amount has no cents. Real cents stay. Every amount goes through the currency-aware formatters (`money`, `moneyTotals`). Different currencies are listed side by side, joined with " & ", and never summed; a chart or bar that would need a single total is not drawn when currencies are mixed.

The one exception is the invoice document, on screen, in print and on the share page. It is a financial record, so every amount on it keeps its cents.

**The Tabular Figures Rule.** Every amount, count and percentage sets `tabular-nums`, so the digits stay still when a figure rolls to a new value.

**The Sentence Case Rule.** Titles, buttons, tabs and labels use sentence case: "New invoice", "Edit project", "Personal info". The one exception is the invoice document's stamp (OVERDUE, PAID, DRAFT): it imitates a rubber stamp, appears on screen only and never prints.

## Layout

The authenticated layout's content wrapper is a size container named `page` (`@container/page`). Every responsive change keys off its width, not the viewport's, so pages adapt correctly when the rail opens or closes. Panels are their own unnamed containers, so rows can reflow by panel width.

**Page frame.** Every page is a vertical stack: the page header, then the page's body. The stack gap is 24px (20/24px on the project page). The header wraps on phones: the actions drop below the title and share the row equally.

**Dashboard.**
- **Header:** the "Dashboard" title with today's date under it as its description line (17px medium Pewter), so the date reads as part of the title block, not a floating label.
- **Phone (under 56rem):** one column. The statement comes first, then Client insights joined to its bottom edge when open, then Needs attention, then projects, deadlines, unpaid invoices and recent activity. Each of those four folds behind its heading with a summary (a count, or the latest date for activity); a section with nothing in it shows its empty line instead. Row actions sit inline and stay 44px tall. The header keeps one primary action, New invoice, beside a More actions menu holding Log time and New project.
- **Wide (56rem and up):** two columns in the ratio 728 : 396, with the right column at least 19rem.
  - Left column: Needs attention, then one panel holding Active projects and Unpaid invoices.
  - Right column: the statement, then Deadlines and Recent activity sitting unboxed on the paper.
  - When Client insights opens, the grid switches to three rows: attention and statement, then the insights band spanning both columns, then the rest. Nothing remounts.

**Invoices (master–detail).**
- The money strip runs across the top.
- From 52rem of page width (`@split/page`, so iPad landscape and small laptops beside the rail): the list (17–21.5rem, then 19–23.75rem from 64rem) sits beside the selected invoice. The action bar sits above the document, aligned with the tabs, on one row once it is 42rem wide; narrower, it stacks as on phones. A tab or search with nothing in it keeps the last opened invoice beside the empty list.
- Under 52rem: the list fills the page. Choosing an invoice pushes `?invoice=` and shows the action bar and document in its place; Back returns to the list through history.
- The selection lives in the URL (`?invoice=`), so a link opens the same invoice, and the tab follows what was linked.

**Project and client pages (the sheet).**
- Header with the colour tile (project) or initials tile (client).
- Project only: a row action names its row for screen readers, starting with the visible label ("Invoice for Identity design", "Mark reached (Guidelines and packaging)"). A link or button inside a meta line gets no spoken separator, so its name doesn't begin with a comma. The ⋯ menu's Edit project shows only below a 38rem viewport, where the header's Edit is hidden; the menu renders outside the page container, so it uses a viewport breakpoint.
- Project only: the Invoices tab's "Invoiced" is what the client was sent, so it says what that includes ("incl. tax and €240 of expenses"); the Money column's "Invoiced" counts the work only. Hours show to the quarter hour everywhere (23.75 h). A void invoice's amount is muted and struck through, in every invoice list.
- Project only: on a completed project the header's Close out is filled on Overview and outline on the other tabs. With no time logged, the overview's Time panel is one line ("No time logged, against an estimate of 28 h. Log time"), and a finished project's Tasks panel doesn't offer "Add a task". MoneyStack adds the currency code only when the amount doesn't already spell it.
- Project only: the header's Log time is the filled action on Overview and Time; on Tasks, Expenses and Invoices it turns outline, so the tab's own action (Add task, Add expense, the waiting invoice) is the one filled button. The Invoices tab repeats the Overview's next-step strip, with its action filled and New invoice outline. A milestone shows "Reached {date}" once reached (even when invoiced or paid) and "Due {date}" before that, in Milestones and in the Tasks bands alike. A task's "Waits on …" has its own line.
- Project only: line tabs (Overview, Tasks, Time, Expenses, Invoices), each with its count from `@xl/page` (phones drop the counts so all five fit); `?tab=` opens a tab directly, and `?tab=tasks&add=task` opens the new task form.
- The open tab is written to the address with `history.replaceState` as it changes, so a refresh or a shared link lands on it.
- On Overview the schedule panel spans the page and comes first. It carries the verdict with its reason in the bars' own numbers ("At risk" never stands alone; when the next milestone drives it, the bars are captioned "Whole project"), up to three bars (Time gone, Work done, and Hours used against the estimate once time is logged; a completed project drops the bars that could only read 100%) with a shut "How these are measured" toggle under them (desktop only: it is learned in the first few visits, and phones stay lean) that explains each bar on screen in the project's own numbers ("57 of the 76 days from Oct 22 to Jan 6 have passed"), on a completed project how it finished against the due date, on an hourly project its own facts (hours this month, not invoiced, last logged), the next milestone, and, when money is waiting on the work (a milestone reached but not invoiced, or hourly time not invoiced), one Wash next-step strip with the outline action that bills it; the Money aside's own invoice action then steps back to a link. Invoice actions read "Invoice {amount} of {time, expenses…}" wherever the amount is known. From a 56rem-wide panel, the facts and bars keep to 40rem and the next milestone and the next-step strip sit beside them in a column with a hairline rule, so the bars are compared at a glance rather than across the screen. The next milestone counts its tasks as "N of M tasks done", the same wording as the Milestones rows. When the Schedule shows Hours used, the Time panel keeps its figures but drops its own bar. Overview footer links read "See all N tasks" / "See all N entries" when the list is cut, and "Add a task" / "Edit entries" when it isn't. The Money aside's expenses are your own share, "Not counting {amount} to rebill"; the Expenses tab reads "{total} spent | {amount} of it to rebill". Under 56rem it also carries a one-line glance at the fee and what's left to invoice, since the Money aside sits far below. A start date later than the first time entry gets a one-line note with "Change dates". "Add tasks to compare…" only shows once there is a due date to compare against. Milestones, then Scope, then Tasks, Time, Notes and History follow; on an hourly project Time comes first, since that work runs on its log. On the overview's Time rows, the invoice code gives way to the description on narrow cards.
- A completed project with money still open puts "Close out · {amount} to invoice" in the header as the primary action (it opens the closing checklist), and its empty milestone and task panels shrink to one quiet line rather than inviting planning.
- Then a two-column grid from 56rem: panels on the left, and a 19rem aside on the right that sits unboxed on the paper (Money, Client or Contact, Category and tags). Under 56rem the aside follows the panels.

**Lists (Projects, Clients).** A search field and a status filter on white fields without borders, then panels of rows. From the `@xl/page` width, Projects also offers Kanban and Table views and Clients a Table view; the choice is remembered. Phones show the list only: the view switcher is hidden and a remembered Kanban or Table choice falls back to the list there.

**Forms.** Long forms (Settings, Edit project) are one panel of `FormSection`s: a 13rem column with the section title and one line on what it affects, beside its fields, sections divided by rules. Edit project ends in a save bar that sticks to the bottom of the screen ("Unsaved changes" once the form is touched, or the error; then Cancel, Save changes); there are no steps or side menu. Settings does the same once a field changes (its save row pins to the bottom of the screen with "Unsaved changes"), and the invoice form keeps Cancel and Create/Save in `StickyActions` on phones (the header carries them on wide screens), so a long form never means scrolling back to save. Small fixed sets (billing type, status, priority) are `ChoiceChips`, a row of 40px chips that is a radio group (arrow keys move the choice); the chosen chip is Mulberry. Money fields carry their currency code inside the field on the left. The due date answers with a line under it ("25 days from today.", or how long ago, saying the project shows as overdue). Grids reflow by the page container: one column on phones, two from 28rem, three from 48rem.

**Edit client** (dialog, 42rem wide): three titled sections divided by rules, two columns from `sm`. Contact (name, company, email, phone, website, status), Invoice address ("Printed under Billed to on every invoice.": the address across both columns, then country and VAT number), Billing (currency, payment terms, tax). Cancel beside Save client.

**Log time** (dialog): Hours and Date first, side by side, under the Project picker when there is more than one project. The rate shows as a sentence ("At $95 an hour") with a Change rate link that reveals the field. Description and Task follow, each marked Optional; Task appears only when the project has tasks.

- **Rhythm:** a 16px gap between panels on phone and 20px on wide layouts. Panels pad 18px on phone and 26px from 42rem.
- **Shell:** from 768px a fixed 94px rail floats 16px in from the window's top, left and bottom edges, and content starts 24px after it. Below 768px the rail becomes a sticky 56px top bar holding menu, name and account; the menu opens the rail as a sheet.
- **Demo notice:** for a demo session, the proxy keeps a `demo-session` cookie in step with the account, and a script in the layout marks `<html data-demo-banner>` before first paint, so the notice takes its space from the first frame and the page never shifts down when it appears. Dismissing it sets `demo-banner-dismissed` for two days.
- **Skip link:** the first focusable element on every signed-in page is "Skip to content", visible only on focus, which moves focus to the page content (`#content`).

### Named Rules
**The Names Truncate, Figures Don't Rule.** Only names (clients, projects, tasks) may truncate. Money, dates and codes never truncate: their columns size to the widest value (subgrid `auto` tracks) and use `nowrap`.

**The Container Rule.** Responsive classes in page content use the `page` container (`@xl/page:`, `@4xl/page:` and so on) or a panel's own container, because the rail changes the width the page actually has. Viewport breakpoints (`sm:`, `md:`) belong only to the shell (the rail switches at 768px) and to dialogs, which portal outside the page container.

## Elevation & Depth

Flat. Surfaces never carry a shadow. Depth comes from tone:
- paper sits under white panels;
- the dashboard statement is the darkest plane;
- tiles are tinted wells inside a row;
- kanban columns are a Stone well holding white cards. In dark mode, where Stone and Panel sit too close, the column becomes a 1px Rule outline instead.

In dark mode the ground and panels step up (ground oklch(0.2 0.012 350), panel oklch(0.24 0.016 350)), and the statement is lifted above both to a lighter plum (oklch(0.33 0.05 350)), so it stays the one distinct surface without a border. Text on it holds at least 5.3:1.

The only shadow on the page is a state response, inherited from the app's shared button: outline buttons lift slightly on hover.

### Shadow Vocabulary
- **Hover lift** (`box-shadow: 0 1px 3px oklch(0 0 0 / 7%), 0 1px 2px oklch(0 0 0 / 4%)`): outline buttons on hover only, from the shared `--c-shadow` token.

### Named Rules
**The Tonal Depth Rule.** Surfaces separate by value, not by shadow. If two planes need more separation, widen the tonal step; don't add a shadow. The button hover lift is a state, not a surface.

## Shapes

Seven radius tokens (`rounded-mark` … `rounded-panel`); an inner shape is always smaller than what holds it:
- **panel, 21px:** panels, the statement, the money strip, the invoice document, kanban columns, the navigation rail, the auth slab.
- **card, 16px:** kanban cards, the 56px project and client tiles, the demo banner.
- **row, 14px:** hoverable rows and rail items.
- **control, 12px:** buttons, inputs, icon buttons, date pills, icon tiles, row marks, the logo tile.
- **badge, 10px:** the lime count, the invoice stamp, compact activity rows.
- **chip, 8px:** tags, the task check.
- **mark, 3px:** legend swatches and bar segments.

When Client insights opens on phone, the statement drops its bottom corners and the band drops its top corners, so the two read as one shape. Progress bars are fully rounded, 8px tall. Dividers are 1px rules in the Rule colour, inset from panel edges. The 30-day note on the statement carries a small frost corner bracket (1.5px, 6px radius) that ties it to the figure above.

## Components

Shared building blocks live in `components/workroom.tsx` (classes, `PageHeader`, `CountBadge`, `IconTile`, `SectionTitle`, `FactRow`, `FormSection`, `FoldToggle`, money helpers, and `shortDate` and `projectDateLine` for dates; `shortDate` leaves the year off within about six months of today, where the day and month can only mean the nearest one), `components/status-label.tsx`, `components/segmented.tsx`, `components/not-found-state.tsx`, `components/project-mark.tsx`, `components/invoice-document.tsx`, `components/recently-paid.tsx` and `components/log-time-button.tsx`. Use them before writing a new variant.

### Settings and onboarding
- **Settings** is one panel, not tabs: sections of a 13rem label column (title and one line on what the section affects) beside its fields, separated by rules. Order: On your invoices, Defaults, Region, Photo, then Save, then Password (or Demo workspace). Its skeleton (`SettingsFallback`) draws the same sections and field widths.
- **Onboarding** is one screen, "Set up your invoices": name, business, currency and rate, beside a live preview of the invoice's From block. Skip is always offered.

### Not found
- `NotFoundState`: a "Not found" eyebrow, a page-sized title naming what's missing, one line on why, and a way back. The app, each detail route and the share page have their own; the share page offers no link, since its reader has no account.

### Error
- The signed-in error page has the same shape, left-aligned: an "Error" eyebrow, "This page didn't load", a line saying nothing saved is lost, then Try again and Go to the dashboard.

### Page header
- `PageHeader`: an optional leading tile, the title (Headline), a 15px medium description line in Pewter, and the actions.
- The actions use `headerActionClass` (44px, 12px radius, 14px semibold). At most one primary; the rest are outline. Rare and destructive actions go in a More actions menu (an ellipsis outline button) at the end, such as a project's Archive or Delete, which then asks to confirm.
- On phones the actions wrap below the title and stretch to share the row.

### Buttons
- **Shape:** gently rounded (12px), 44px tall.
- **Primary:** Mulberry with white text, 14px semibold, 14px horizontal padding. One per screen region: the page header's main action, or the action bar's next step.
- **Outline:** a white panel fill with a 1px Rule border and Ink text. On hover it takes the Stone fill and a faint lift. The white fill is part of the definition, not an accident of the page ground: on paper it reads as a control that can be pressed, and inside a white panel the border carries it alone.
- **Cancel** carries no icon; only the action it backs out of may.
- **Row action** (`rowActionClass`): a quiet text button in Mulberry, right-aligned in a 9.5rem column. The row itself is the link to its object (`rowLinkClass` stretches the title link over the row), so the action is only the next step: Record payment, Invoice time. With a fine pointer it appears when the row is hovered or holds focus; on touch it is always visible. A row whose only action would open the row (an overdue task) has none.
- **Icon button in a row:** ghost, 36px, 12px radius (`rounded-control`), for edit and delete. Delete turns Rust on hover only.
- **Primary hover:** Mulberry at 90%.
- **Focus:** the shadcn focus ring in Mulberry.

### Cards / Containers
- **Panel:** a white panel at 21px radius with no border and no shadow. Padding is 18px, or 26px horizontally from 42rem. Panel titles are `SectionTitle` (18px bold); there is no divider under a panel title.
- **Statement (dashboard only):** Damson at 21px radius, with 24px padding (18px on phone). It contains:
  - a header line: "Owed to you" with the count and currency meta;
  - the display figure, with digits that roll to new values;
  - the 30-day note;
  - a two-cell definition list, Received this month and Left to invoice (fees, time and expenses not yet invoiced);
  - the Client insights disclosure button.

  Behind the content sits the sign-in contour map, held still (`StatementContours`, the shader's `still` mode: one frame, redrawn only on resize or a theme change). It shows at 45% opacity in the top-right and fades out before the amount, so no figure sits on a line. The shader's colour variables point at the slab, seam and mint, so it follows every palette and dark mode. It fades in once on first paint and never moves after that, because motion beside the figures would only decorate. This texture belongs to the statement and the auth slab: no other surface gets it.
- **Unboxed aside:** section titles and `FactRow` lists (label left in Pewter, 17px bold figure right, 1px rules between) sitting straight on the paper. Used for a project's Money and Client, and a client's Money and Contact.

### Money strip (Invoices)
- A white panel: "Owed to you" over the owed figure (rolling digits), then a proportional bar in three segments (overdue in Rust, not due yet in Mulberry, drafts in a pale grey), with a legend under it: Overdue, Not due yet, In drafts. "Received this month" sits apart, behind a 1px rule.
- Several currencies never share a line. Each figure stacks one currency per line (`MoneyStack`), the user's own currency first, then the rest largest first: the first at full size, the rest smaller and muted (as on the statement). Each legend item is its swatch and label, its figures, then a note ("1 invoice", "2 invoices, not sent").
- **Many currencies.** A stack never runs past three lines: past that it shows two and a "+ N more currencies" button that unfolds the rest in place ("Show fewer" folds them). Inline totals (`moneyTotals`: rows, tables, sentences) list at most three and count the rest ("$9,190 & £1,344 & 3 more currencies"); list rows and table cells show two and carry the full list as a title. The statement names up to three currencies ("in USD, GBP and EUR"), then counts them ("in 5 currencies").
- The bar is drawn only when every open invoice shares one currency. Otherwise it is left out.

### Invoice form
- New and Edit invoice compose the invoice in the document's own layout, in one panel: "Invoice" with the reference, then Billed to (the client, with their details under it), From (read-only, from Settings, with a link to change it), Issued and Due, then Project and Currency together (choosing a project sets its client and currency), the line items under the document's column heads, totals on the right, and notes last.
- There is no status field. New invoices are drafts; sending, payment, moving back to draft and voiding are actions on the invoice.

### Invoice document
- The invoice as the paper it is: a white panel (its own `doc` container) with "Invoice" at 26px bold (an `h1` on the invoice's own page and the share link, an `h2` beside the list), the code in semibold Pewter tabular figures, and an uppercase outlined stamp in the state's tone (screen only, hidden in print).
- Then the parties (Billed to, From, Issued with Due or Paid, Project), the line items, and the totals: subtotal, discount, the tax line ("VAT 20%") when there is one, then "Total due" or "Total paid" at 20px bold. A part-paid invoice adds Paid and a ruled "Balance due" under the total.
- A reverse-charge client's invoice has no tax line; the reverse-charge statement from Settings sits under the totals. An exempt client's has neither. Then the notes, then the payment details from Settings.
- Below 28rem of document width, Qty and Rate fold under the item name as "qty × rate".
- Amounts keep their cents (see the Whole Amount Rule).

### Invoice action bar
- Above the document: the state in words in its tone ("11 days overdue", "Part paid, due in 11 days", "Paid Dec 3", with ", reminded Dec 8" when it has been chased), then one primary action for the next step (Mark as sent, Send reminder once overdue, or Record payment), then Chase, Edit and Print as outline buttons ("Print or save as PDF" when there is no primary), then a More menu (share link, stop sharing, mark as unpaid, delete).
- Sending and reminding open the same dialog: a subject and message drafted from the invoice, to copy into the user's own mail app (or open there through a mailto link), then Mark as sent or Record reminder. The app never sends mail itself. Opening an invoice with `?chase=1` (from a dashboard Chase row) opens the reminder straight away.
- A sent invoice is edited only as a revision: the form says so, and the document shows "Revised" with the date. An invoice with a payment can't be edited, voided or moved back to draft.
- After a payment, the primary becomes a "Paid" chip in Wash, the list row shows "Payment recorded", collapses, and the next invoice to chase opens.

### Payments (invoice)
- Under the document on the invoice page: each payment as a row (date, method and note, amount), with remove behind a confirmation. Record payment asks for the amount (the balance by default, "Pays the invoice in full" when it does), the date received and how it was paid. The invoice's state, paid date and balance follow from its payments; nothing writes them directly.

### Project mark
- A 56px tile at 16px radius in the project's own colour, normalised by `.project-mark` (see Project colours) so white initials stay readable and every mark sits in one family. Without a colour it falls back to the accent.
- Lists use it at 40px and 12px radius, kanban cards at 36px. It is the only place a project's colour appears.

### Schedule (project)
- One question answered: is the work keeping up with the calendar? The title line carries the verdict on the right: Completed, N days past due (Rust), On track, or Behind schedule (Rust).
- Three facts: Started, Due, and Time left (or Overdue by, or Completed).
- Two bars on the same track: **Time used** (the share of the start-to-due span that has passed, Pewter; Rust once past due; full when completed) and **Work done** (the estimated work ticked off: each task weighs its estimate, and a task without one weighs the project's average, so with no estimates every task counts the same; Mulberry). Behind schedule means the first bar is ahead of the second. Each is a `progressbar` with its label.
- With milestones, the verdict follows the next one: **Milestone overdue** (Rust) when its date has passed unreached, **At risk** (Rust) when its own tasks trail the time since the milestone before it, otherwise On track. The project's own dates still win: past its due date it reads N days past due.
- Without tasks there is no Work done bar, only a line inviting tasks; without both dates, an Add dates link to Edit project.

### Milestones (fee schedule)
- A project's checkpoints, in order, each with a date and optionally a slice of the fee. One panel on the project overview. Each row: the title over a meta line (its date, or "Reached" with the day; "N of M tasks done"), a status label (Upcoming, Due soon, Overdue in Rust, Reached, Invoiced, Paid), the amount, then one action: Mark reached, Invoice once reached, or the invoice's code once billed. A milestone on an invoice can't be removed ("Billed, so it stays") until that invoice is voided or deleted.
- A last row squares the schedule with the fee: "Not on a milestone" with what's left over, or "Milestones over the fee by" when the amounts add up to more.
- Tasks can belong to a milestone and wait on another task; the task row shows both.
- On the Tasks tab, tasks group under their milestone. Each group opens with a Stone band (`bg-wr-tile`, row radius): a flag, the milestone's title, its date and status, and "N of M done" counted over the whole group, not the filtered view. Tasks without one gather under "No milestone" last. Groups sit 24px apart, so the bands, not equal gaps, separate them. On phones the band folds into two lines: the title, then the date and status with the count on the right.
- Invoice part of the fee (on a fixed-fee project) offers a milestone, a percentage, an amount, or everything that's left.

### Scope (project)
- Two short lists side by side, Included and Not included, written by the user, so a request that's out of scope can be answered from the page. Long lists fold behind Show all.

### Closing a project
- Complete project asks for the date it finished, then shows a checklist of what's still open: fee left to invoice (with Create the final invoice), drafts, unpaid invoices, open tasks and milestones (with Tick them all off on the day it finished), and expenses to rebill. Each item links to its fix; when nothing is open it reads "Everything is invoiced, paid and ticked off." Fee that will never be billed is written off with a reason, which the project's money and history show.

### History (project)
- Changes to the fee, dates, status and write-off, newest first: the date, what changed (before and after), and the reason when one was given. Under the notes on the project overview; it folds after a few entries behind "Show all N changes".

### Notes log
- `NotesLog` (`components/notes-log.tsx`) on a client's page and a project's overview: one panel, newest first. Each row is the date in a 4.5rem column, a meta line with the kind (Call, Email, Meeting, Decision, Note, each with its 14px icon; Decision in Ink so agreements stand out) and the project when the log is the client's, then the words. Edit and delete are row icon buttons.
- **Log contact** (header action on a client, panel action on a project) opens the form: the kind as a `Segmented` control (three columns on phones, five from `sm`), the date (never in the future) and the note, with a placeholder per kind.
- Calls, emails, meetings and decisions count as contact: the client's Last contact is the latest of those, of invoices sent or reminded, and of payments received. A plain note doesn't count. Nothing sets Last contact by hand.

### Expenses panel (project)
- The Expenses tab: a header line with what was spent, what's still to rebill, and any amount in another currency, beside Invoice expenses and Add expense.
- Each row: the date, the description over a meta line of the category and its state ("On INV-2396", "Not invoiced" in Mulberry, "Your cost" when it isn't rebillable), then the amount. The actions column is a fixed width (receipt, edit, delete) so amounts line up; delete only shows while it isn't on an invoice, and a billed expense keeps only its words and receipt editable.
- Rebillable expenses are billed through the invoice form like time. They are never counted as fee: the project's money shows them as "Your expenses" with "Plus $X to rebill" under it, and "Left after costs" (Rust when negative).

### Project mark

### Icon tiles and marks
- **Icon tile:** a 40px rounded square (12px radius) holding an 18px line icon. It leads every attention row and every invoice row.
- **Tones:**
  - late: Blush ground, Rust glyph (overdue invoices);
  - muted: Stone ground, Ink glyph (tasks, client initials, drafts and sent invoices);
  - ok: Wash ground, Mulberry glyph (unbilled time, paid invoices, the caught-up state).
- **Client initials tile:** only in the client page header, at 56px and 16px radius on Panel White.

### Count badge
- **Style:** Lime, 28px tall, 10px radius, 14px extra-bold tabular figures in Damson. It sits beside a title or a tab label. Screen readers hear the count followed by what it counts.
- Every other count (tab totals, segment totals, status group sizes) is a plain bold Pewter numeral (`SegmentCount`), never in parentheses.

### Tabs and filters
- **Page tabs (line):** on the project page. Labels hug their text over a 1px Rule baseline; the active tab is Mulberry with a 2px rounded underline. They scroll sideways on phones.
- **Segmented control:** switching a view or filtering a list. Projects' view switcher (List, Kanban, Table) is the default `TabsList`; filters (Invoices' Unpaid, To send, Paid, Void, All; a project's task status) are `Segmented`, toggle buttons with `aria-pressed`. Both are 44px, 12px radius, with one highlight that slides to the chosen segment: Panel White on the page ground, Stone inside a panel.
- Two control styles only: underline tabs for sections of a page, the segmented control for views and filters.

### Rows
- **Attention row:**
  - layout: tile, title over meta, status, action;
  - title: the money first ("$6,250 from Fieldnote"), the meta line under it carrying the code, the project and when it was last chased;
  - status: Rust for overdue, Mulberry for everything else.
  - The kinds, in order, each with its next step:
    - overdue invoice (late tile): "Chase again" or "Send reminder" when it hasn't been chased for 7 days, otherwise Record payment; a part-paid one reads "$X still owed";
    - overdue task (muted tile): no action, the row opens the task's project;
    - unbilled hourly time (ok tile): "Invoice time";
    - completed project with fee left (ok tile): "Final invoice";
    - milestone reached, not invoiced (ok tile, flag icon): "$3,400 for “Identity design” to invoice", Reached date, "Invoice it";
    - expenses to rebill (ok tile, paperclip icon): "$203 of expenses to rebill", the count, "Invoice them".
  - Fixed-fee time is effort, not money owed, so it never makes an Invoice time row.
  - When a payment is recorded, the row swaps to a Paid label, then collapses its height over 250ms (ease-out) so the rows below slide up.
- **Project row:** the whole row is one link. It shows the project mark, name over client, the date line from `projectDateLine` ("Due Dec 3", "Overdue since Nov 28" in Rust, "No due date", or "Completed Dec 1"), the fee, an 8px progress bar with `role="progressbar"`, the percent. Progress is the share of tasks done (`ProgressCells`); a project with no tasks shows "No tasks" in place of the bar, never 0%.
- **Client row:** the whole row is one link: name (with a status label only when the client isn't active) over the contact and last contact, then Billed and Owed (Owed in bold when above zero). On wide panels the column heads (Client, Last contact, Billed, Owed) show once above the list, Last contact moves out of the meta line into its own column, and the per-row figure labels become screen-reader only.
- **Contact list (client aside):** only the fields on file, then one "Add phone, website or address" link, naming what's missing, that opens Edit client. Nothing prints "Not added".
- **Invoice row** (`InvoiceRow`, on client and project pages): a tile in the state's tone, the code (and the project when the page doesn't already say it) over the state in words, and the amount.
- **Row actions** (`RowActions`, on task, time, expense and note rows): edit and delete icons on a wide card (`@xl`), one 44px ⋯ menu on a narrow one, so delete is never a stray tap beside edit. Every label names its row ("Edit the 3 h on Dec 12"). A billed row has no delete. Delete confirmations name the item, say "removed for good", and offer "Keep it" against "Delete {thing}".
- **Task row:** a 24px tick box with a 44px hit area, the title over status, priority and description, then the due date (Rust when overdue), then its row actions, so a task stays one row. Unticking a task returns it to the status it had before the tick (In progress stays In progress). Milestone bands on the Tasks tab show the work's state only (a billed milestone reads Reached, with the day it was reached). On the Tasks tab, milestone groups whose shown tasks are all done sort after those with open work.
- **Time row:** the date, the description over a meta line of hours × rate and "On INV-x" (or "not invoiced" in Mulberry), then the amount.
- **Deadline row (dashboard Deadlines):** open tasks and unreached milestones due in the next 14 days, soonest first (a milestone before a task on the same day). The date, then the title over a meta line: the project for a task; a flag, "Milestone" and the project for a milestone, which links to the project.
- **Ledger row (unpaid invoices, dashboard):** client, code, due status, amount and action. From 32rem it becomes a subgrid table.

### Kanban
- Columns are Stone wells at 21px radius with the status in 15px bold and its count in Pewter. Cards are white at 16px radius: project mark, name over client, fee and due date, then the progress bar and percent.
- The whole column, header to foot, is the drop target, and the target is the column under the pointer (falling back to the most overlapped column for the keyboard). The board is at least 28rem tall, so short columns still take a drop. The card being dragged follows the pointer as an overlay at its own width; its place in the column stays as a faint outline. Moves are announced to screen readers by project and column name, and the keyboard can pick up and move a card.
- While archived work is hidden, the Archived column collapses to a 48px dashed strip with "Drop to archive" set vertically.

### Loading states
- Every page's fallback draws the same frame as the page it stands in for: header, panels and rows, at the same radii and heights, so nothing jumps when the data lands.
- Each route has its own `loading.tsx` rendering that page's fallback, the same one its `Suspense` boundary uses, so a navigation shows one skeleton, not the parent's and then the page's. Skeletons never fade in; they are simply there.

### Empty states
- `EmptyState` (`components/empty-state.tsx`): a small drawing built from the product's own parts, a title, one line on what fills the space, and the action that fills it when there is one. `size="compact"` for sections inside a panel or aside.
- The drawings are fanned mini cards in panel tones: project marks for projects, an invoice sheet with a Draft stamp, tick boxes for tasks, a clock tile for time, a receipt with a paperclip row for expenses, a date pill for deadlines, a magnifier for a search with no results. They use the palette's own tokens, so they follow dark mode.
- A filtered list that comes up empty says so and offers the way back ("No projects match"), not the first-run message.

### Meta lines
- Small facts on one line (client, due date, code, priority) are separated by a 1px hairline in Pewter at 45%, never a dot or a slash. `MetaLine` (`components/workroom.tsx`) draws it with the `.meta-line` class, as an inline box at the start of each later fact that sits on the text's own baseline, one cap height tall, like a capital I. Because the text line places it, it rounds to the same pixel as the words in every row; a rule positioned by arithmetic (a background, an absolute box) lands up to a pixel off in some rows and not others. Screen readers hear a comma. So facts are plain text runs, never flex rows: an icon or dot inside one is an `inline-block` centred on the capitals with `align-[calc(0.5cap-<half its size>)]` (`StatusLabel`, the notes kind, the Milestone flag). The facts stay separate elements so each can truncate on its own.

### Navigation
- **Rail (768px and up):**
  - A 94px Damson column with a 22px radius, floating 16px from the window edge. In dark mode it gets a 1px seam edge.
  - Top: the Mist logo tile (40px, 12px radius, "W" in extra-bold Damson).
  - Then the four destinations as stacked items: a 20px icon over a 12px semibold label, 74px wide, 14px radius.
  - Below them, after a 40px seam rule, the **New** item: the same shape, with a plus. It is an action, not a place, so the pill never lands on it. It opens a menu to the right: Log time (only while a project is active or in review), New invoice, New project, New client. These open the same dialogs as the page headers (New invoice goes to its form), and closing one returns focus to New.
  - **Settings** sits at the foot, above the avatar. It is a destination like the four above, so it carries the pill and `aria-current` on its page.
  - Item colours: inactive items are Frost; hover tints them with Rail Plum at 50%; the current page is solid Rail Plum with Panel White text and `aria-current="page"`.
  - At the very foot: the account avatar (36px, Mist fallback initials). Its menu opens to the right and holds the name and email, Settings and Log out. Theme lives in Settings.
  - The rail is pinned open. It is already the compact form, and the only smaller form would be icon-only navigation.
- **Phone bar (under 768px):**
  - A sticky 56px bar on the page ground with a 1px rule below.
  - Contents: a 44px menu button, "Workroom" in 17px bold, then the avatar.
  - The menu opens the rail as an 18rem sheet. It holds the logo and name, then 48px rows with icon and label side by side: the four destinations, then Settings. New stays off phones; each page header keeps its own create action there.
  - Choosing a destination closes the sheet.
- **Focus:** inside the rail, focus rings are Rose.

### Motion
Motion explains a change: where something came from, where it went, or that a press was heard. It never decorates. If removing an animation loses no information, remove it.

**Curves and timing** (theme tokens in `app/styles/theme.css`, so also Tailwind `ease-arrive` / `ease-leave`; the animation classes are in `app/styles/motion.css`):

| Token | Curve | Use |
|---|---|---|
| `--ease-arrive` | `cubic-bezier(0.22, 1, 0.36, 1)` | Anything arriving or settling. The default. |
| `--ease-leave` | `cubic-bezier(0.25, 1, 0.5, 1)` | Exits. An ease-out like arrivals, so a leaving element settles instead of snapping away; exits run shorter than arrivals. |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets entering from a screen edge. |

- **100ms or less:** acknowledge a press.
- **150–250ms:** change a state.
- **300–400ms:** move layout.
- Nothing runs longer than 500ms (the digit roll).
- Only `transform` and `opacity` animate. The two exceptions are the row collapse (`grid-template-rows`) and the toast collapse.

**Patterns, and where they live:**
- **Press.** Buttons scale to 0.97 for 75ms. Rail items scale to 0.94.
- **Pending.** The `Button` `pending` prop swaps the leading icon for a spinner in the same slot. The button keeps its size and stops taking presses. Every form submit and server action uses it.
- **Optimistic tick.** A task box shows its new state within a frame, before the save returns. It squashes (0.84, then 1.08) and its check draws in. A failed save puts it back and shows the error.
- **Reorder and filter (FLIP).** `useFlip` moves task, project and invoice rows from their old place to their new one: a ticked task sinks, and a search closes gaps. Moves are interruptible. Rows that are new to the list fade in.
- **Stagger.** The `stagger` class staggers list rows by 30ms each, capped at 240ms in total. It is used on index lists and the Needs attention list only, never on secondary panels.
- **Enter.** `animate-enter` (6px rise, 240ms) is for empty states, the Client insights band and a newly opened invoice.
- **Depth on phones.** An invoice opened from the list slides in from the right (`animate-open`). Beside the list it has no animation: flicking between invoices swaps the document in place. Back slides the list in from the left (`animate-back`).
- **Shared layout.** The Client insights toggle runs in a view transition: the dashboard panels carry `view-transition-name` and morph to their new grid areas. The insights band unrolls from its top edge (340ms) and rolls back up when closed (220ms), clipped to its own box, so it never shows over the content moving up.
- **Menus and selects** (`.menu-surface`) open below their trigger by default, aligned to its start edge, and flip or shift to stay in view (8px from the window edge). They grow from the side of the trigger (Radix's transform origin): 180ms in, 120ms out, both ease-out, shrinking back into the trigger as they close. Radix Select removes its menu at once, so `Select` keeps it open for the closing animation (`data-closing`) and ignores the pointer meanwhile. Tooltips use the same motion.
- **Dialogs** fade and scale in over 200ms and out over 150ms. Every dialog closes with its content in place: one mounted only while wanted goes through `DialogExit`, which keeps it for the closing animation, and one opened by setting what it edits (`open={!!editing}`) reads that through `useRetained`, so it never empties or switches mid-close.
- **Fold.** Needs attention's "Show N more" unrolls the folded rows below the visible ones (grid rows 0fr to 1fr, 300ms, with a fade) and rolls them back up on Show less; folded rows are `inert`.
- **Opening an invoice** beside the list swaps it in place. The document fades in only when it had to be fetched, over its skeleton; one already loaded simply appears.
- **Pages** appear without a fade. Navigating is the most frequent action in the app, and a page-wide fade only delays it (and blinks after a skeleton). Entrances belong to what's new on a page, not to the page.
- **Indicators that travel.** The tab underline (or pill) and the rail's active pill slide to the new item. The rail pill moves on click, before the route finishes loading.
- **Completion.** "Paid" settles in (scale 0.9, then 1.04, then 1) and its check draws. The paid row then collapses (250ms), so the list closes up. This is the peak of the payment flow and its one flourish.
- **Overshoot.** Only two animations overshoot, and both mark something finished: `animate-settle` (Paid) and `animate-pop`, the caught-up check when the last item needing attention clears. `animate-pop`'s `cubic-bezier(0.34, 1.56, 0.64, 1)` is the one overshooting curve in the app; nothing else bounces.
- **Numbers.** Money figures and counts (including the lime Count badge) roll digit by digit when they change. Nothing rolls on first render.
- **Toasts** rise in from below, can be swiped right to dismiss, pause while hovered and collapse their space when they leave.
- **Sheets** (the phone menu) slide in from their edge (320ms, `ease-drawer`) and back out (220ms, `ease-leave`), with the overlay fading in step. They follow the finger. Dragging past the edge rubber-bands, and a fling or a drag past 35% closes the sheet; a swiped sheet's own slide is its only exit.
- **Dialogs on phones** (under 768px) are sheets from the bottom edge instead of centred boxes: full width, 21px top corners, a grabber, the header (title and close) and footer (the actions, side by side) held in place while the form between them scrolls. They slide up over 320ms with `ease-drawer` and down over 220ms with `ease-leave`, and close with a downward drag or flick on the grabber or header, never the form body, so scrolling stays scrolling. Once anything in the sheet has been typed or chosen, a swipe that would close it springs back and asks "Discard changes?" (Keep editing / Discard changes), as iOS sheets do. The form body scrolls only vertically and doesn't rubber-band. They open without focusing a field, so the keyboard doesn't cover the form before it's been seen, and they ride above the iOS keyboard once it's open. Alert dialogs (confirmations) stay centred: they're short, and the decision is the point. Under reduced motion they fade.
- **Kanban.** A picked-up card lifts and tilts (160ms). Columns snap to the edge when scrolled sideways, except while dragging.

**Reduced motion:** state stays, travel goes.
- Arrivals become fades.
- Overshoots, squashes, lifts and slides are removed.
- Checks appear already drawn.
- FLIP and view transitions are skipped.
- Digit rolls switch off.

## Do's and Don'ts

### Do:
- **Do** open every page with `PageHeader`, and give it one primary action at most.
- **Do** build screens from the Workroom primitives, not `Card` or `Typography`.
- **Do** give each page its one signature, and keep the shared header, panels and rows the same everywhere else.
- **Do** keep Lime on the count that asks for action, at most once per screen.
- **Do** print every amount through the currency-aware formatter. Whole amounts drop ".00" (except on the invoice document), and mixed currencies are joined with " & ", never summed.
- **Do** give every row action the same box: 152px wide, 44px tall on touch layouts, 40px from 56rem, 12px radius.
- **Do** lead list rows with a 40px tile when the row is an event or a project: an icon tile in one of the three tones, or the project mark. Client rows lead with the name.
- **Don't** end rows with ↗. A whole-row link shows itself with a hover tint and the underline on its title; ↗ is kept for links that leave the app, such as a client's website.
- **Do** key responsive changes off the `page` container or a panel's own container, not the viewport.
- **Do** keep 44px touch targets on phone layouts.
- **Do** make a page's loading state draw the same frame as the page.

### Don't:
- **Don't** put shadows on surfaces. Depth is tonal (paper, panel, statement).
- **Don't** add a dark slab to any page but the dashboard. The statement is the only dark surface in the content; the rail is the only dark chrome.
- **Don't** use Rust for anything but overdue status.
- **Don't** use blue, or any hue outside the palette, for a status.
- **Don't** truncate money, dates or invoice codes. Only names may truncate.
- **Don't** put a divider under a panel title, or wrap a panel's content in a nested card.
- **Don't** put claims on the auth slab that the product can't back: no stats, logos, testimonials or "trusted by". It says what the product does, once.
- **Don't** ship icon-only primary navigation. Rail items always carry their label.
