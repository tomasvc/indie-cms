# Workroom

Workroom is a workspace for freelancers: projects, clients, time and invoices, with each project's progress shown next to what it has earned and what you're still owed.

It's built with Next.js and Supabase. The repo is called `indie-cms`, but the product is Workroom.

## Try the demo

Choose **Try the demo** on the sign-in page. You get your own workspace, seeded with a fictional London design studio and its clients in the US, UK, Germany and Canada. Nothing you change there affects anyone else, and the workspace is deleted after 24 hours.

## What's in it

- **Dashboard.** What needs attention and the next step for each item, what's been paid this month and what's left to invoice, upcoming deadlines, unpaid invoices, recent activity, and which clients your revenue depends on.
- **Projects.** Fixed fee or hourly. Each project has a scope (what's included and what isn't), milestones that double as the fee schedule, tasks with estimates, time entries, expenses with receipts, and a history of changes with the reason for each. There's also a kanban board.
- **Clients.** Contact details, defaults for currency, payment terms and tax, a log of calls, emails and decisions, and everything billed to them.
- **Invoices.** Line items, discounts and one tax line (VAT, reverse charge or exempt, set per client). An invoice moves from draft to sent to part paid to paid, or to void, only through explicit actions. You can send reminders, revise a sent invoice, and share a read-only link with the client.
- **Settings.** The business and payment details printed on invoices, default rate, currency and terms, language and timezone, and light or dark theme.

Money, numbers and dates are formatted for each client's currency and locale.

## Tech stack

| Layer | Technology |
|-------|------------|
| Framework | [Next.js](https://nextjs.org) (App Router, Turbopack in dev) |
| Language | TypeScript |
| UI | [React 19](https://react.dev), [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on Radix |
| Forms | React Hook Form and Zod, with schemas shared between client and server |
| Backend | [Supabase](https://supabase.com): Postgres, Auth and Row Level Security |
| Animation | [GSAP](https://gsap.com), CSS, and a WebGL shader on the sign-in page |
| Font | Manrope |

## Running it locally

You'll need Node.js 20 or later and a Supabase project.

### 1. Install

```bash
git clone https://github.com/tomasvc/indie-cms.git
cd indie-cms
npm install
```

### 2. Environment variables

Create `.env.local` in the project root:

```env
# From Supabase: Project Settings, API
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key

# Optional: render the dashboard from mock data instead of the database
NEXT_PUBLIC_USE_MOCK_DASHBOARD=false
```

The publishable key and the older anon key both work here. See [Supabase's announcement](https://github.com/orgs/supabase/discussions/29260).

### 3. Database

The migrations in `supabase/migrations/` create every table, policy and function the app uses, including the demo seed.

```bash
npx supabase link --project-ref your-project-ref   # first time only
npx supabase db push
```

For a local Supabase instance, run `npx supabase start`, then `npx supabase db reset`.

The demo needs two things in the Supabase project:

1. **Anonymous sign-ins enabled** in the Authentication settings. Each demo visitor is an anonymous user with their own seeded workspace.
2. **The `pg_cron` extension**, if you want expired demos cleaned up. The migration schedules the hourly cleanup job when the extension is present.

### 4. Start

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000). Signed-out visitors are sent to `/auth/login`, and new accounts go through a short onboarding step first.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Dev server with Turbopack |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm test` | Unit tests for the money, invoice, project and auth logic in `lib/` |
| `npm run lint` | ESLint |
| `npm run lint:css` | Stylelint for the CSS in `app/` and `components/` |

## Project structure

```
app/
├── (authenticated)/   # dashboard, projects, clients, invoices, settings, onboarding
├── auth/              # sign in, sign up, password reset, demo
├── share/invoice/     # the read-only invoice page clients open from a share link
└── styles/            # theme, tokens, base, motion and Workroom styles

components/            # app components; components/ui holds the shadcn/ui primitives
hooks/                 # shared React hooks
lib/
├── actions/           # server actions, one folder per domain
├── queries/           # data reads
├── schemas/           # Zod schemas shared by forms and actions
├── dashboard/         # dashboard calculations
├── helpers/           # money, date and domain helpers
└── supabase/          # Supabase clients and session handling
supabase/migrations/   # SQL migrations
```

## Authentication

Supabase Auth with cookie-based sessions through `@supabase/ssr`. Sessions are refreshed in `proxy.ts`, Next.js 16's replacement for middleware.

## Design

The visual design and its rules are written up in [`DESIGN.md`](DESIGN.md). Product scope and principles are in [`PRODUCT.md`](PRODUCT.md).

## Deploying

Any host that runs Next.js works. On Vercel, connect the repository, add the environment variables above, run `npx supabase db push` against the production project, and deploy.
