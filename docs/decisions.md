# Decisions

Key engineering decisions and their trade-offs, in the spirit of ADRs (lightweight).

1. **Same architecture as the reference graduation project (HISN), new domain.**
   The target → analysis → findings → report → compare pipeline was proven by a
   security-scanner project; JADWA applies it to financial feasibility, which
   keeps the strong bits (evidence-based findings, immutable snapshots) while
   demonstrating the pattern in a completely different problem space.

2. **PDF reports print English (Latin) text.** pdf-lib's standard fonts are
   WinAnsi-only; shaping Arabic (bidi + ligatures) without a headless browser is
   out of scope for a diploma project and risky on serverless. The findings are
   stored bilingual, and the UI shows Arabic by default; the PDF prints the
   English side. Same trade-off as the reference project, documented here.

3. **Findings stored bilingual inside the analysis snapshot.** `analyses.findings`
   is a JSONB array carrying both `ar` and `en` texts, generated once by the
   engine. Pages just pick a language; reports read `.en`; comparisons can never
   drift when texts are edited later.

4. **Snapshot immutability.** Each run saves inputs + metrics + findings + score.
   Comparing runs over time stays correct even if formulas change later.

5. **SVG charts, no chart library.** Server-rendered inline SVG keeps the first
   load at ~107 kB, avoids a client library, and the projection chart stays
   identical in PDF (re-drawn with pdf-lib primitives) and on the page.

6. **Zod on the server only.** The browser gets instant feedback from native
   HTML validation; the server action re-validates everything. One source of
   truth for bounds (lib/validation.ts) with Arabic messages.

7. **Anon key only in the browser.** All queries run as the logged-in user
   through RLS. The secret key exists solely to create pre-confirmed accounts
   and is never imported by client code.

8. **Supabase instead of a custom API layer.** Server Actions + PostgREST keep
   the project small; the RLS policies (written by hand in the migration) carry
   the authorization, not application code.

9. **Templates are code, not data.** The six starting points live in
   `lib/templates.ts` and are unit-tested; shipping them as database rows would
   add seeding steps without user value.

10. **Grade thresholds A/B/C/D/F at 90/80/65/50.** Mirrors the reference
    project's security grades so the two projects tell one consistent story in
    the viva, while penalties (35/20/10/4) reflect how fatal each finance rule is.
