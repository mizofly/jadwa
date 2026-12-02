# Demonstration guide & viva preparation

## 10-minute demo script

1. **Landing page (1 min).** Arabic RTL by default. Scroll through the four
   capabilities, then the preview card — point out that its numbers are computed
   by the same engine the app uses, not hardcoded. Show the six templates.
2. **Register (1 min).** Create an account (with `SUPABASE_SECRET_KEY` set, no
   email confirmation is needed). Show the dashboard's empty state.
3. **Create a project (1 min).** "عربة قهوة", category أغذية, currency SAR.
4. **Run the template analysis (2 min).** On the project page pick the coffee-cart
   template — fields pre-fill — and run. Walk through the results page: score
   ring, KPI tiles, findings with evidence and recommendations, the projection
   chart (point at the gold investment line), the sensitivity table (why is the
   corner cell red?).
5. **Break the plan (2 min).** Run a second analysis: raise the variable cost to
   13 SAR (above the price). Show the critical alert first in the list and the
   F grade. Then fix it: price 18, units 500 — run again.
6. **Compare (1 min).** Back on the project page: the compare table shows the
   three runs with ▲▼ score deltas.
7. **Report (1 min).** Download the PDF: cover with score badge, executive
   summary with the gauge, charts, findings, methodology. Match the score on the
   cover with the page.
8. **Language + mobile (1 min).** Switch to English (header button) — the whole
   app flips to LTR. Open DevTools responsive mode at 375 px — no horizontal
   scroll. Show the help page formulas.

## Likely questions and answers

- **Where is the calculation?** `lib/engine.ts` — pure functions, 41 unit tests
  with hand-checked values (breakeven 500, payback month 5, ROI 4.8×).
- **How do you know the alerts are correct?** Every finding carries its evidence
  line with the numbers that triggered it, and the PDF methodology page repeats
  the exact formulas.
- **Can one user read another's analyses?** No — Row Level Security: every table
  is filtered by `user_id = auth.uid()`; the app never queries with the service
  key. The login error is identical for wrong email and wrong password.
- **Why is the PDF in English?** pdf-lib standard fonts are Latin-only; Arabic
  shaping needs a headless browser, which serverless hosting doesn't allow.
  Documented in `docs/decisions.md` — same trade-off as the reference project.
- **What happens on a serverless host with no database connection?** Public
  pages render; protected pages redirect to `/setup` with instructions; the
  e2e suite covers exactly this state.
- **How does the score work?** 100 minus 35/20/10/4 per critical/high/medium/low
  warning; healthy checks are shown but never penalized. Same thresholds on the
  help page, the PDF and `lib/scoring.ts`.

## Division of the live presentation

- **Student A (frontend):** demo steps 1, 7 (UI part), 8 + the design system.
- **Student B (engine/backend):** demo steps 4, 5 + the database/RLS answer.
- **Student C (reports/QA/deployment):** demo steps 6, 7 (PDF) + run the test
  suite live and show the Vercel deployment.
