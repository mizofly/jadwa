# Architecture

## System overview

```
 Browser (AR/RTL default, EN/LTR toggle)
   │  Server Components + Server Actions (forms)
   ▼
 Next.js 15 App Router (Vercel serverless functions)
   │                        │
   │ lib/engine.ts           │ Supabase (PostgreSQL + Auth)
   │ lib/findings.ts         │   profiles · projects · analyses
   │ lib/scoring.ts          │   Row Level Security on every table
   ▼                        ▼
 analysis saved as an immutable snapshot (inputs + metrics + findings + score)
   │
   ├─ results page  (score ring, KPIs, findings, SVG charts, sensitivity)
   ├─ compare view  (key metrics of the last runs side by side)
   └─ PDF report    (lib/report.ts → pdf-lib, pure function)
```

## Request flow of one analysis

1. The user opens a project page and fills the assumptions form (optionally pre-filled from a template — client side only).
2. The form posts to the `runAnalysis` **server action**, which:
   - validates every field with Zod (`lib/validation.ts`),
   - loads the project with an ownership filter (RLS as a second line of defence),
   - computes metrics with `computeMetrics`, findings with `buildFindings`, and the score with `feasibilityScore`,
   - inserts one row into `analyses` containing the complete snapshot,
   - redirects to the results page.
3. The results page and the PDF route read that same snapshot, so the two always agree.

## Why the snapshot shape

Each analysis stores its inputs **and** its computed metrics/findings/score. This keeps
runs immutable: comparing two runs of the same idea can never drift when a formula
changes later, and reports re-download correctly years afterwards. The same
decision (storing each scan's findings) was made by the graduation reference
project that inspired this architecture.

## Database

Three tables, all under Row Level Security:

- `profiles` — display name and language, auto-created on signup by a trigger.
- `projects` — one business idea (name, category, currency), unique per user.
- `analyses` — one engine run per project: `inputs jsonb`, `metrics jsonb`,
  `findings jsonb`, `score`, `grade`, `issues`, optional `label`.

Policies: every table is readable/writable **only** by its owner
(`user_id = auth.uid()`); inserting an analysis additionally requires owning the
parent project, so a foreign project id matches nothing.

## Rendering choices

- Arabic is the default; a `lang` cookie switches the whole app to English and
  `dir` between RTL/LTR. Latin digits everywhere (like the dates) so numbers stay copyable.
- Charts are inline SVG server-rendered — no client chart library, no hydration cost.
- The score ring animates with a CSS keyframe on the existing SVG stroke.
- The PWA manifest, service worker and offline page make the public pages usable without a connection.
