# Workroom dashboard — design mock

Durable preview of the **Workroom** dashboard redesign for Freelance OS. This is a design study, not a live product surface.

## Open it

| File | Use |
|---|---|
| [`index.html`](./index.html) | Interactive desktop mock (open in a browser). Toggle **Client insights**. |
| [`desktop.png`](./desktop.png) | Static desktop, insights collapsed |
| [`desktop-insights.png`](./desktop-insights.png) | Static desktop, insights open |
| [`mobile.png`](./mobile.png) | Phone opening view |
| [`mobile-expanded.png`](./mobile-expanded.png) | Phone with lists expanded |

From the repo root:

```bash
open .impeccable/mocks/dashboard-workroom/index.html
```

Related Cursor canvas (session artifact, not required):  
`~/.cursor/projects/Users-tomv-Desktop-projects-indie-cms/canvases/freelance-os-dashboard.canvas.tsx`

## What this is

- Visual direction chosen after comparing Daybook, Ledger, and Workroom.
- Same sample workspace as the exploration: 15 December 2026, USD.
- Preserves existing product intent: attention queue, money, projects, deadlines, activity.
- Does **not** change app routes, components, or business logic.

## Design decisions to preserve

1. **Attention before analytics.** A dedicated Needs attention queue sits above projects. It is not derived only from the visible active-project list (completed projects can still owe money).
2. **Outstanding balance first.** The dark statement leads with *Owed to you*. The 30-day figure is a subset of that balance, not additional income.
3. **Lime is scarce.** Use lime only for the open-action count (and similar rare emphasis). Do not decorate logos, charts, and deadlines all in lime.
4. **Progressive disclosure.** Client revenue mix, repeat %, and average days to pay live under Client insights by default.
5. **Consistent actions.** Identical verbs (e.g. Record payment) share the same button treatment wherever they appear.
6. **Catch-up under the title.** “Since yesterday…” belongs in the header, not buried in Recent activity.
7. **Project progress stays simple.** Continuous bars, not segmented meters.
8. **Labelled navigation.** Keep text labels on the rail; do not ship icon-only primary nav.

## Tokens (Workroom)

| Role | Value |
|---|---|
| Page | `#edf2ef` |
| Ink | `#162e2a` |
| Muted | `#506761` |
| Panel | `#ffffff` |
| Accent | `#125f4b` |
| Statement | `#112e28` |
| Lime | `#dcfa87` |
| Overdue | `#ad3b27` |
| Type | Manrope + Geist Mono |

## For agents implementing later

- Start from the real dashboard under `app/(authenticated)/dashboard/`.
- Keep currency-aware formatting and existing attention / recently-paid behaviour.
- Reuse existing data helpers; this mock’s numbers are illustrative.
- Do not treat Daybook or Ledger as the chosen direction unless the product owner says so.
- Scope of this folder: dashboard visual language only. Do not roll the rest of the app yet without a separate decision.

## Status

- Exploration complete; Workroom V2 is the recommended visual direction.
- Application code has **not** been updated to match this mock.
