# Deployment — Vercel + Supabase

The app is a standard Next.js 15 project with Supabase as its only backend. Both
platforms have free tiers sufficient for a graduation project.

## 1. Supabase (database + authentication)

1. Create a free project at [supabase.com](https://supabase.com) (pick a region close to your users, e.g. Frankfurt for Saudi Arabia).
2. Open **SQL Editor → New query**, paste the whole content of `supabase/migrations/20261202000000_initial_schema.sql`, and run it. This creates the three tables, triggers and Row Level Security policies.
3. **Authentication → URL configuration**: set *Site URL* to your Vercel URL (e.g. `https://jadwa.vercel.app`) and add `http://localhost:3000` to the redirect list for local development.
4. **Project Settings → API**: copy the project URL and the **publishable/anon** key. Optionally copy the **secret/service** key (server-only; enables sign-ups without email confirmation).

## 2. Vercel (hosting)

1. Push the repository to GitHub.
2. In Vercel: **Add New → Project**, import the repository (framework auto-detects Next.js; no build settings needed).
3. **Settings → Environment Variables** — add:

   | Name | Value | Environments |
   |------|-------|--------------|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` | Production, Preview, Development |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your publishable/anon key | Production, Preview, Development |
   | `SUPABASE_SECRET_KEY` | your secret/service key | Production, Preview (optional, server-only) |

4. **Deploy**. Every push to `main` redeploys automatically; pull requests get preview URLs.

## 3. After the first deployment

- Visit `https://<your-app>.vercel.app/api/health` — expect `{"status":"ok","supabase":true}`.
- Register an account, create a project, run an analysis from the coffee-cart template, and download the PDF.
- The GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and build on every pull request before it merges.

## Troubleshooting: "permission denied" on every table (SQL error 42501)

If the app authenticates fine (register / login work) but saving anything fails
with "تعذر حفظ المشروع" and the Supabase logs show
`42501 permission denied for table projects`, the schema was applied by a role
whose default privileges do not include the API roles. Run
`supabase/migrations/20261202190000_api_grants.sql` once in the Supabase SQL
editor — it grants the standard privileges to `anon`, `authenticated` and
`service_role`. Row Level Security remains the guard: the tables stay protected
by their policies. Fresh projects that run the initial schema in the SQL editor
normally get these grants automatically and never need this step.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the three values
npm run dev                  # http://localhost:3000
```

Without Supabase variables the public pages still work; protected pages show a
setup notice instead (this is also how the e2e tests run in CI).

## Cost & limits

Both free tiers are enough for a diploma project: Supabase free includes 500 MB
database and 50,000 monthly active users; Vercel Hobby includes generous
serverless bandwidth. The PDF is generated on demand in a serverless function
(pdf-lib is pure JavaScript — no headless browser), so it fits the platform limits.
