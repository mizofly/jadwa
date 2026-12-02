import Link from "next/link";
import { getDict } from "@/lib/i18n";
import { TEMPLATES } from "@/lib/templates";
import { computeMetrics, type AnalysisInputs } from "@/lib/engine";
import { buildFindings } from "@/lib/findings";
import { feasibilityScore, SEVERITY_ORDER } from "@/lib/scoring";
import { formatMoney, formatMonths, formatUnits } from "@/lib/format";
import Reveal from "@/components/Reveal";

/**
 * The landing page. Every section explains one thing the engine does, and the
 * "product preview" block computes a real demo analysis with the same engine
 * the app uses (marked clearly as demonstration data).
 */
export default async function LandingPage() {
  const { lang, t } = await getDict();

  // A real run of the engine on a small food-business example, for the preview.
  const demoInputs: AnalysisInputs = {
    price: 10,
    variable_cost: 4,
    fixed_costs: 2900,
    initial_investment: 8700,
    units_per_month: 560,
    growth_pct: 0,
    months: 24,
    fees_pct: 2,
    capacity: 1200,
  };
  const demo = computeMetrics(demoInputs);
  const demoFindings = buildFindings(demoInputs, demo, "SAR");
  const demoScore = feasibilityScore(demoFindings);
  const warnings = demoFindings.filter((f) => f.status === "alert" || f.status === "watch");
  const goods = demoFindings.filter((f) => f.status === "good");
  const severityCount = (sev: string) => warnings.filter((f) => f.severity === sev).length;

  return (
    <>
      {/* ===================== Hero ===================== */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20">
          <div className="animate-rise">
            <p className="eyebrow">{t.home.eyebrow}</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-deep sm:text-5xl">
              {t.home.title1}
              <span className="mt-1 block text-emerald">{t.home.title2}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">{t.home.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn-accent px-6 py-3 text-base">
                {t.home.ctaPrimary}
              </Link>
              <Link href="/#how" className="btn-secondary px-6 py-3 text-base">
                {t.home.ctaSecondary}
              </Link>
            </div>
          </div>

          {/* Hero illustration: rising bars over a coin, pure SVG. */}
          <div className="relative hidden items-end justify-center lg:flex" aria-hidden>
            <svg width="360" height="300" viewBox="0 0 360 300" fill="none">
              <rect x="10" y="150" width="340" height="140" rx="12" fill="var(--color-emerald-soft)" opacity="0.5" />
              <rect x="60" y="210" width="44" height="80" rx="6" fill="#0f5546" />
              <rect x="120" y="170" width="44" height="120" rx="6" fill="#0e7c66" />
              <rect x="180" y="130" width="44" height="160" rx="6" fill="#c9a227" />
              <path d="M60 196 C 120 150, 200 120, 320 70" stroke="#0e7c66" strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" />
              <circle cx="320" cy="70" r="7" fill="#0a3d32" />
              <circle cx="52" cy="98" r="26" fill="none" stroke="#c9a227" strokeWidth="4" />
              <text x="52" y="106" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0a3d32" fontFamily="inherit">
                ﷼
              </text>
            </svg>
          </div>
        </div>
      </section>

      {/* ===================== Capabilities ===================== */}
      <section id="features" className="border-t border-line bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.home.capabilities.map(([title, text], i) => (
              <Reveal key={title} delay={i * 70}>
                <div className="card card-hover h-full">
                  <span aria-hidden className="mb-3 flex size-10 items-center justify-center rounded-lg bg-emerald-soft text-lg font-bold text-emerald-strong">
                    {i + 1}
                  </span>
                  <h2 className="mb-2 text-base font-bold text-deep">{title}</h2>
                  <p className="text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== Product preview (engine-computed demo) ===================== */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="eyebrow">{t.home.previewEyebrow}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-deep">{t.home.previewTitle}</h2>
            <p className="mt-2 max-w-2xl text-muted">{t.home.previewText}</p>
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold-soft px-3 py-1 text-xs font-semibold text-[#8a6100]">
              ⚑ {t.home.sampleBadge}
            </p>
          </Reveal>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.9fr]">
            <Reveal delay={80}>
              <div className="card">
                <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-muted">{t.home.previewFindings}</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    [t.analysis.breakeven, formatUnits(demo.breakeven_units, lang)],
                    [t.analysis.monthlyProfit, formatMoney(demo.monthly_profit, "SAR", lang)],
                    [t.analysis.payback, demo.payback_months === null ? `24+ ${t.project.months}` : formatMonths(demo.payback_months, lang)],
                    [t.analysis.contribution, formatMoney(demo.unit_contribution, "SAR", lang)],
                    [t.analysis.safety, `${Math.round((demo.safety_margin ?? 0) * 100)}%`],
                    [t.analysis.roi, `${demo.roi_horizon?.toFixed(1)}×`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-lg border border-line bg-paper p-3">
                      <div className="text-xs text-muted">{k}</div>
                      <div className="mt-1 font-bold tabular-nums text-deep" dir="ltr">
                        {v}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Mini cumulative-profit chart of the demo analysis. */}
                <svg viewBox="0 0 560 150" className="mt-5 w-full" role="img" aria-label="cumulative profit">
                  <rect x="28" y="10" width="512" height="108" fill="var(--color-emerald-soft)" opacity="0.35" rx="6" />
                  <line x1="28" y1="92" x2="540" y2="92" stroke="var(--color-line)" />
                  <path
                    d={demo.series.map((p, i) => `${i === 0 ? "M" : "L"}${(28 + (i * 512) / 23).toFixed(1)},${(92 - (p.cumulative / demo.series[23].cumulative) * 78).toFixed(1)}`).join(" ")}
                    fill="none"
                    stroke="var(--color-emerald)"
                    strokeWidth="2.5"
                  />
                  <circle cx={28 + (23 * 512) / 23} cy="14" r="4" fill="var(--color-deep)" />
                </svg>
              </div>
            </Reveal>

            <Reveal delay={140}>
              <div className="card flex flex-col justify-between bg-deep text-white">
                <div>
                  <p className="text-sm text-white/70">{t.analysis.score}</p>
                  <p className="mt-2 text-6xl font-bold tabular-nums">
                    {demoScore.score}
                    <span className="text-2xl font-semibold text-white/60">/100</span>
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#e7c96a]">
                    {demoScore.grade} — {lang === "ar" ? demoScore.label.ar : demoScore.label.en}
                  </p>
                </div>
                <ul className="mt-6 space-y-2 text-sm text-white/85">
                  {SEVERITY_ORDER.filter((s) => s !== "info").map((s) => (
                    <li key={s} className="flex items-center gap-2">
                      <span aria-hidden className="inline-block size-2 rounded-full" style={{ background: s === "critical" ? "#e57368" : s === "high" ? "#e8a06a" : s === "medium" ? "#e7c96a" : "#8fd6c6" }} />
                      {t.severity[s]}: {severityCount(s)}
                    </li>
                  ))}
                  <li className="flex items-center gap-2">
                    <span aria-hidden className="inline-block size-2 rounded-full bg-white/40"> </span>
                    {t.analysis.good}: {goods.length}
                  </li>
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===================== Templates ===================== */}
      <section className="border-t border-line bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="eyebrow">{t.home.templatesEyebrow}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-deep">{t.home.templatesTitle}</h2>
            <p className="mt-2 max-w-2xl text-muted">{t.home.templatesText}</p>
          </Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATES.map((tpl, i) => (
              <Reveal key={tpl.key} delay={i * 60}>
                <div className="card card-hover h-full">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold text-deep">{tpl.name.ar}</h3>
                  <span className="whitespace-nowrap rounded-md bg-emerald-soft px-2 py-0.5 text-xs font-semibold text-emerald-strong" dir="ltr">
                    {Math.round(tpl.inputs.units_per_month * tpl.inputs.price).toLocaleString("en-US")} / mo
                  </span>
                </div>
                  <p className="mt-2 text-sm text-muted">{tpl.hint.ar}</p>
                  <p className="mt-3 text-xs text-muted" dir="ltr">
                    {tpl.name.en}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== How it works ===================== */}
      <section id="how" className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="eyebrow">{t.home.howEyebrow}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-deep">{t.home.howTitle}</h2>
          </Reveal>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.home.steps.map(([title, text], i) => (
              <Reveal as="li" key={title} delay={i * 70}>
                <div className="card h-full">
                  <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-deep font-bold text-white">
                    {i + 1}
                  </span>
                  <h3 className="mt-3 font-bold text-deep">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted">{text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ===================== About + final CTA ===================== */}
      <section id="about" className="border-t border-line bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-2">
            <Reveal>
              <h2 className="text-2xl font-bold text-deep">{t.home.aboutTitle}</h2>
              <p className="mt-3 leading-relaxed text-muted">{t.home.aboutText}</p>
            </Reveal>
            <Reveal delay={90}>
              <div className="card bg-deep text-white">
                <h2 className="text-2xl font-bold">{t.home.finalTitle}</h2>
                <p className="mt-2 text-sm text-white/75">{t.home.finalText}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/register" className="btn-accent px-5 py-2.5">
                    {t.nav.register}
                  </Link>
                  <Link href="/help" className="btn-secondary border-white/30 bg-transparent px-5 py-2.5 text-white hover:bg-white/10">
                    {t.nav.help}
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
