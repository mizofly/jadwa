# Team division — تقسيم العمل

The project is split into three roles with file-level ownership. Every file in the
repository belongs to exactly one student, so each member can present and defend
their own work during the viva. Shared integration points are listed at the end.

**تقسيم العمل بين ثلاثة طلاب — كل ملف في المشروع يعود لطالب واحد بوضوح.**

## Student A — Frontend & UX (الواجهة وتجربة الاستخدام)

**Scope:** everything the user sees and interacts with, in both languages.

| Files | What they contain |
|-------|-------------------|
| `app/page.tsx` | Landing page: hero, capabilities, engine-computed demo preview, templates, how-it-works |
| `app/layout.tsx`, `app/globals.css` | Root layout, RTL/LTR switching, the design system (tokens, buttons, cards, forms) |
| `app/(app)/layout.tsx` | Inner-pages content column |
| `components/SiteHeader.tsx`, `MobileMenu.tsx`, `LanguageSwitch.tsx` | Sticky header, mobile navigation, AR/EN switch |
| `components/ui.tsx` | Badges, stat cards, KPI tiles, animated score ring, page headers, empty states |
| `components/Reveal.tsx` | Scroll-reveal animation (progressive enhancement, no-JS safe) |
| `components/AnalysisForm.tsx` | The assumptions form with template pre-fill (client side only) |
| `components/ProjectionChart.tsx`, `SensitivityTable.tsx` | SVG projection chart and the sensitivity heat table |
| `lib/i18n.ts` | Full Arabic/English dictionaries, date formatting |
| `lib/format.ts` | Money / number / percent formatting per project currency |
| `public/*` | PWA manifest, icons, service worker, offline page |

## Student B — Engine & Backend (محرك التحليل وقاعدة البيانات)

**Scope:** every number the platform produces, and every row it stores.

| Files | What they contain |
|-------|-------------------|
| `lib/engine.ts` | The feasibility engine: unit contribution, breakeven, monthly projection series, payback, ROI, sensitivity grid |
| `lib/findings.ts` | The 15 finding rules (bilingual, evidence + recommendation), severity model |
| `lib/scoring.ts` | The 0–100 score and A–F grades |
| `lib/templates.ts` | The six business starting points with realistic local numbers |
| `lib/validation.ts` | Zod schemas for every form (bounds, Arabic messages) |
| `lib/supabase/server.ts`, `lib/supabase/admin.ts` | Server client + verified-user helper, admin client |
| `app/actions.ts` | All server actions: auth, settings, projects, running an analysis |
| `middleware.ts` | Session refresh |
| `supabase/migrations/20261202000000_initial_schema.sql` | Tables, triggers, indexes, Row Level Security policies |

## Student C — Reports, QA & Deployment (التقارير والجودة والنشر)

**Scope:** the outputs of the analysis, the automated tests, and running in production.

| Files | What they contain |
|-------|-------------------|
| `lib/report.ts` | The PDF report: cover, contents, executive summary, projection + sensitivity charts, findings, methodology |
| `app/(app)/analyses/[id]/report/route.ts` | The download route (ownership via RLS) |
| `tests/*.test.ts` | 41 unit tests: engine maths, finding rules, templates, validation, PDF structure |
| `e2e/public.spec.ts` | Browser tests: RTL default, language switch, responsive overflow, setup notice, PWA assets |
| `.github/workflows/ci.yml` | CI: lint → typecheck → tests → build → e2e on every pull request |
| `docs/*`, `README.md` | Requirements, architecture, engine maths, testing, deployment, viva guide |
| Vercel + Supabase setup | Environment variables, deployment, production checklist |

## Integration points (jointly owned)

- `app/(app)/analyses/[id]/page.tsx` — the results page binds the engine's output (B) to the UI components (A) and the report link (C); reviewed together.
- The `analyses` table schema (B) matches the snapshot shape written by the action (B) and read by the report (C).
- The scoring thresholds in `lib/scoring.ts` (B) are the same ones documented on the help page (A) and in the PDF methodology section (C).

## Timeline the three students followed

| Week | Milestone | Owner |
|------|-----------|-------|
| 1 | Requirements, similar projects, wireframes | All |
| 2 | Design system, landing page, i18n | A |
| 2 | Database schema, RLS, validation | B |
| 3 | Engine + finding rules + unit tests | B + C |
| 3 | App pages wired to server actions | A + B |
| 4 | PDF report, e2e tests, CI | C |
| 4 | Deployment to Vercel + Supabase, demo data, docs | C |
| 5 | Viva rehearsal (each member presents their part) | All |
