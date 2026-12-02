# Testing

## Unit tests — `npm test` (Vitest)

| File | Covers |
|------|--------|
| `tests/engine.test.ts` | Unit contribution maths, the hand-checked reference case (breakeven 500, payback 5, ROI 4.8), growth compounding with capacity capping, revenue−costs=profit consistency in every month, negative-contribution and zero-fixed edge cases, the 25 sensitivity cells |
| `tests/findings.test.ts` | Every rule fires / does not fire on constructed cases, severities, bilingual non-empty texts, grade mapping |
| `tests/templates.test.ts` | The six templates: field ranges, finite metrics, capacity respected, score always 0–100 |
| `tests/validation.test.ts` | Zod coercion of form strings, all documented bounds, Arabic messages, email/password rules |
| `tests/report.test.ts` | `buildReport` returns a loadable PDF with ≥ 6 pages for healthy, mixed and critical plans |

**Status at delivery: 41 / 41 passing.**

## Browser tests — `npm run e2e` (Playwright)

`e2e/public.spec.ts` runs against the production build with **no Supabase configured**
(so it works on any machine and in CI):

- homepage is Arabic RTL by default with no horizontal scroll (desktop + mobile projects)
- the language switch turns the page English and LTR
- the six templates render on the landing page
- the help page explains the five formulas
- `/login` redirects to the setup notice when no backend is configured
- `/api/health` returns `{status:"ok", supabase:false}`
- PWA assets (manifest, icons, offline page, service worker) are served

## CI — `.github/workflows/ci.yml`

On every push to `main` and every pull request:
`npm ci` → lint → typecheck → unit tests → build (without Supabase) → e2e with Chromium.

## Manual QA checklist (viva demo)

- [ ] Register with a real email/password, log out, log in again
- [ ] Create two projects with different currencies; confirm each analysis uses its own currency
- [ ] Run an analysis from the "coffee cart" template without edits — expect a green result
- [ ] Run the critical case (price below variable cost) — expect score F and the critical alert first
- [ ] Compare two runs of the same project — score deltas with ▲▼ arrows
- [ ] Download the PDF — 6+ pages, score badge on the cover matches the page
- [ ] Switch the interface to English — every page switches, numbers stay Latin digits
- [ ] Open the site on a phone — no horizontal scroll, mobile menu works
- [ ] Turn off the network and reload — the offline page appears (service worker)
