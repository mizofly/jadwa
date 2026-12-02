# Requirements

## Goal

A bilingual (Arabic-first) web platform that turns a small-business idea's
assumptions into decision-ready numbers, with saved analyses, comparisons and
downloadable reports.

## Functional requirements

| # | Requirement | Status |
|---|-------------|--------|
| F1 | Register / log in with email + password (Supabase Auth) | Done |
| F2 | Create, list and delete projects (name, category, currency) | Done |
| F3 | Enter analysis assumptions with validation, optionally pre-filled from a template | Done |
| F4 | Compute unit contribution, breakeven, monthly profit, payback, ROI, safety margin | Done |
| F5 | Project the business monthly (growth + capacity cap) over 6–36 months | Done |
| F6 | Produce findings with severity, evidence and recommendation (15 rules, bilingual) | Done |
| F7 | Score every analysis 0–100 with A–F grades | Done |
| F8 | Show a projection chart and a 5×5 sensitivity table on the results page | Done |
| F9 | Save every analysis and compare runs side by side with score deltas | Done |
| F10 | Download a PDF feasibility report (cover, summary, charts, findings, methodology) | Done |
| F11 | Dashboard with statistics and a score trend | Done |
| F12 | Help page explaining formulas, scoring and limitations | Done |
| F13 | Arabic RTL by default with English toggle, Latin digits everywhere | Done |
| F14 | PWA: manifest, icons, service worker, offline page | Done |
| F15 | Every row protected by Row Level Security | Done |

## Non-functional requirements

| # | Requirement | How |
|---|-------------|-----|
| N1 | Runs on Vercel free tier | Pure serverless (no headless browser; pdf-lib only) |
| N2 | No user data exposed | RLS on every table; anon key only in the browser; no service-role key in client code |
| N3 | Testable | Engine, rules, validation and PDF are pure functions (41 unit tests) |
| N4 | Accessible | Semantic landmarks, skip link, form labels, `aria-busy` on pending buttons, focus rings |
| N5 | Responsive | Works at 375 px (verified by e2e in both projects) |
| N6 | Fast | Server components; no client chart library; 107 kB first-load JS |
| N7 | Private by default | Same error for wrong email and password (no account enumeration) |

## Out of scope (documented)

Taxes, payroll, inventory timing, seasonal curves, market predictions, multi-user collaboration.
