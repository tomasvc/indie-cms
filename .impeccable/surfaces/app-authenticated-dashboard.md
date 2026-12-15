---
version: 1
slug: "app-authenticated-dashboard"
primary_target: "app/(authenticated)/dashboard"
related_targets: []
---

# Dashboard surface brief

Scope: `app/(authenticated)/dashboard/` and the app shell's navigation. Mode: Operate. The navigation (desktop rail, phone bar and sheet) is Workroom on every page because it is shared chrome. Every other page's content stays on the incumbent system until a separate decision.

Audience and job: a freelancer's morning check and a reviewer's first demo screen. Read what needs acting on, how much money is outstanding, how projects are tracking, what is due soon. Act inline: record payment, open task, invoice unbilled time, log time.

Constraints: currency-aware money everywhere (multi-currency stacks, never sums); WCAG AA in light and dark; 44px touch targets on phone; keep Needs attention rules, revenue-risk strip, recently-paid Paid state and rolling digits from the previous dashboard pass.

Decisions confirmed with the user (2026-12-15): Manrope on the dashboard (and, later the same day, on the navigation shell); derive a dark Workroom. The mock's dark rail was first left out, then requested by the user, so the sidebar now matches the redesign. It is a pinned, always-labelled 94px rail, with no collapse to icon-only.

## Direction contract

THESIS: A workroom, not a report. The queue of things to act on and the balance owed sit side by side at the top; analytics wait behind one disclosure. Refuses the KPI-tile row plus chart grid.

OWN-WORLD: Sage paper ground (#edf2ef), white panels at 21px radius, ink #162e2a, one deep-green statement slab (#112e28) with frost and mint text, accent #125f4b for primary action and progress, lime #dcfa87 only on the open-action count, rust #ad3b27 for overdue. Manrope throughout, Geist Mono for invoice codes. 40px rounded icon tiles; outline buttons at 12px radius.

STORY: The visitor sees at once what is overdue and how much is owed, acts from the row, and checks projects and deadlines below without leaving the page.

FIRST VIEWPORT: Title 36px with date and a one-line catch-up beneath; actions top right, New invoice primary. Left two thirds: Needs attention card with lime count. Right third: dark Owed-to-you statement, 52px figure, 30-day note, Paid this month and Left to invoice, Client insights disclosure. Below: projects and unpaid invoices in one panel; deadlines and activity unboxed on paper. Phone: statement first, then attention, projects and invoices collapsible.

FORM: User-pinned Workroom V2 mock (.impeccable/mocks/dashboard-workroom), chosen over Daybook and Ledger; concept-seed not run, no seed key. Signature move: the dark statement slab whose Client insights opens into a full-width band.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
