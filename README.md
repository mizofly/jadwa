# JADWA (جَدوى) — Small-Business Feasibility Analysis Platform

JADWA is a Computing Diploma graduation project. Users register, save their small-business ideas, and run a **financial feasibility analysis** on their own assumptions (price, costs, investment, expected volume). Every analysis produces a 0–100 feasibility score, KPIs (breakeven, payback, contribution margin), a 24-month projection, a sensitivity grid, and findings with evidence and recommendations. Results are saved, compared over time, and downloadable as a PDF report.

> **بالعربية:** «جَدوى» منصة تحوّل افتراضات مشروعك الصغير إلى أرقام قرار: نقطة تعادل، فترة استرداد، حساسية السعر والطلب، وتقرير PDF — قبل أن تدفع ريالًا واحدًا.

**Stack:** Next.js 15 (App Router) · TypeScript · React 19 · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Row Level Security) · Zod · pdf-lib · Vitest · Playwright.

## What the engine computes

| Area | Output |
|------|--------|
| Unit economics | Unit contribution (price − variable cost − fees) and contribution ratio |
| Breakeven | Units/month needed to cover fixed costs, and its share of expected volume |
| Profit | First-month profit, monthly projection series with growth and capacity cap |
| Payback & ROI | First month whose cumulative profit covers the investment; horizon ROI |
| Sensitivity | 5×5 grid of first-month profit when price/demand move ±10% / ±20% |
| Score & findings | 0–100 score with A–F grade, and 15 bilingual rules with evidence and recommendations |

It is **not** accounting software and does not predict demand: it shows the consequences of the entered assumptions. See [docs/engine.md](docs/engine.md).

## Quick start

Requirements: Node.js 20+ and a free Supabase project.

```bash
npm install
cp .env.example .env.local      # fill in your Supabase URL and anon key
```

1. In the Supabase dashboard → **SQL Editor**, run `supabase/migrations/20261202000000_initial_schema.sql` (or `supabase db push` with the Supabase CLI).
2. Supabase → Authentication → URL configuration: set the Site URL to your app URL (e.g. `http://localhost:3000`).
3. Run `npm run dev` and open http://localhost:3000.

Without Supabase variables the public pages work and protected pages show a setup notice.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` · `npm run typecheck` | ESLint · TypeScript |
| `npm test` | Unit + engine + report tests (Vitest) |
| `npm run e2e` | Browser tests of public pages and PWA (needs `npm run build` first) |

## Deployment (Vercel)

The app is a standard Next.js app and deploys to Vercel directly from GitHub:

1. Push this repository to GitHub, then in Vercel choose **Add New → Project → Import** the repo.
2. Add the environment variables from `.env.example` in Vercel → Settings → Environment Variables.
3. Deploy. Every push to `main` rebuilds automatically; the GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and build on every pull request.

Full step-by-step guide with screenshots-level detail: [docs/deployment.md](docs/deployment.md).

## Project structure

```
app/                 pages, layout, server actions (actions.ts), PDF route
components/          shared UI (badges, score ring, forms, analysis form, charts)
lib/engine.ts        the feasibility engine (metrics, projections, sensitivity)
lib/findings.ts      the 15 finding rules (bilingual, evidence-based)
lib/scoring.ts       the 0–100 feasibility score and A–F grades
lib/templates.ts     six ready-made business starting points
lib/report.ts        loads an analysis and builds the PDF report
lib/validation.ts    Zod schemas for all forms
lib/i18n.ts          Arabic / English text (Arabic default, RTL)
lib/supabase/        Supabase server client + auth helper
middleware.ts        refreshes the login session cookie
supabase/migrations/ database schema + RLS policies
public/              manifest, service worker, offline page, icons
tests/  e2e/         automated tests
docs/                documentation
```

## Team division (3 students)

The work is split into three clear roles with file-level ownership — see [docs/team-division.md](docs/team-division.md).

| Role | Student | Owns |
|------|---------|------|
| Frontend & UX | Student A | Landing page, app pages, components, i18n/RTL, PWA, accessibility |
| Engine & Backend | Student B | Feasibility engine, finding rules, validation, database schema + RLS, server actions |
| Reports, QA & Deployment | Student C | PDF reports, unit tests, e2e tests, CI workflow, Vercel deployment, documentation |

## Documentation

- [Requirements & checklist](docs/requirements.md) · [Architecture](docs/architecture.md) · [The engine](docs/engine.md)
- [Testing](docs/testing.md) · [Deployment](docs/deployment.md) · [Decisions](docs/decisions.md)
- [Team division](docs/team-division.md) · [Demonstration guide & viva preparation](docs/demo-and-viva.md)

## Responsible use

JADWA supports decisions; it does not make them. A high score means the entered plan is internally coherent — not that the market will buy it. Re-run the analysis whenever a number changes.
