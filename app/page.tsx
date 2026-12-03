import Link from "next/link";
import Image from "next/image";
import { getDict } from "@/lib/i18n";
import { TEMPLATES } from "@/lib/templates";
import { categoryLabel } from "@/lib/validation";
import { computeMetrics, type AnalysisInputs } from "@/lib/engine";
import { buildFindings } from "@/lib/findings";
import { feasibilityScore, SEVERITY_ORDER } from "@/lib/scoring";
import { formatMoney, formatMonths, formatUnits } from "@/lib/format";
import BreakevenChart from "@/components/BreakevenChart";
import { ScoreRing } from "@/components/ui";
import Reveal from "@/components/Reveal";
import { getOptionalUser } from "@/lib/supabase/server";

/**
 * The landing page. Every section explains one thing the engine does, and the
 * "product preview" block computes a real demo analysis with the same engine
 * the app uses (marked clearly as demonstration data). The hero is layered
 * like a print: photo, theme wash, blueprint grid and glow — never a flat color.
 */
export default async function LandingPage() {
  const { lang, t } = await getDict();
  // A signed-in visitor is never pushed to the register screen again: every
  // "start" call-to-action points straight at their projects.
  const loggedIn = Boolean(await getOptionalUser());
  const startHref = loggedIn ? "/projects" : "/register";

  // A real run of the engine on a small food-business example, for the preview.
  // Modest monthly growth so the revenue line visibly crosses the cost line
  // inside the 24-month horizon (the break-even moment on the chart).
  const demoInputs: AnalysisInputs = {
    price: 10,
    variable_cost: 4,
    fixed_costs: 2900,
    initial_investment: 8700,
    units_per_month: 560,
    growth_pct: 4,
    months: 24,
    fees_pct: 2,
    capacity: 1500,
  };
  const demo = computeMetrics(demoInputs);
  const demoFindings = buildFindings(demoInputs, demo, "SAR");
  const demoScore = feasibilityScore(demoFindings);
  const warnings = demoFindings.filter((f) => f.status === "alert" || f.status === "watch");
  const goods = demoFindings.filter((f) => f.status === "good");
  const severityCount = (sev: string) => warnings.filter((f) => f.severity === sev).length;
  const demoPayback = demo.payback_months === null ? `24+ ${t.project.months}` : formatMonths(demo.payback_months, lang);

  return (
    <>
      {/* ===================== Hero ===================== */}
      <section className="relative overflow-hidden">
        {/* Layered backdrop: photo, theme wash, blueprint grid, glow orbs. */}
        <div aria-hidden className="absolute inset-0">
          <Image src="/images/hero.webp" alt="" fill priority sizes="100vw" className="object-cover" />
          {/* The paper wash keeps text contrast in both themes; at night it
              becomes a deep emerald veil instead of white frost. */}
          <div className="absolute inset-0 bg-gradient-to-b from-paper/85 via-paper/70 to-paper dark:from-[#071310]/85 dark:via-[#071310]/60 dark:to-[#071310]" />
          <div className="absolute -top-32 start-1/3 size-[38rem] rounded-full bg-emerald/15 blur-3xl dark:bg-emerald/20" />
          <div className="absolute -bottom-40 -end-24 size-[30rem] rounded-full bg-gold/10 blur-3xl dark:bg-gold/15" />
          <div className="absolute inset-0 grid-lines opacity-60" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
          <div className="animate-rise">
            <p className="eyebrow">{t.home.eyebrow}</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-deep sm:text-5xl">
              {t.home.title1}
              <span className="relative mt-1 block w-fit text-emerald">
                {t.home.title2}
                {/* A hand-drawn gold underline under the promise. */}
                <svg aria-hidden viewBox="0 0 220 10" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-2 h-2.5 w-full">
                  <path d="M3 7 C 60 1, 150 2, 217 5" fill="none" stroke="var(--color-gold)" strokeWidth="3" strokeLinecap="round" opacity="0.8" pathLength={1} strokeDasharray={1} className="animate-draw-line" />
                </svg>
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">{t.home.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={startHref} className="btn-hero px-7 py-3.5 text-base">
                {t.home.ctaPrimary}
                <span aria-hidden>{lang === "ar" ? "←" : "→"}</span>
              </Link>
              <Link href="/#how" className="btn-ghost px-6 py-3 text-base">
                {t.home.ctaSecondary}
              </Link>
            </div>
          </div>

          {/* Hero illustration: a frosted panel holding the rising-bars mark,
              with two floating stat chips carrying live numbers from the same
              demo analysis the preview section below expands. */}
          <div className="relative hidden items-center justify-center lg:flex">
            <div className="relative w-full max-w-md">
              <div aria-hidden className="absolute inset-x-8 top-10 bottom-10 grid-lines opacity-80" />
              <div className="glass relative animate-rise p-8 shadow-e3">
                <svg width="100%" height="300" viewBox="0 0 360 300" fill="none" aria-hidden>
                  <rect x="10" y="150" width="340" height="140" rx="12" fill="var(--color-emerald-soft)" opacity="0.5" />
                  <rect x="60" y="210" width="44" height="80" rx="6" fill="var(--color-emerald)" opacity="0.85" />
                  <rect x="120" y="170" width="44" height="120" rx="6" fill="var(--color-emerald-strong)" />
                  <rect x="180" y="130" width="44" height="160" rx="6" fill="var(--color-gold)" />
                  <path d="M60 196 C 120 150, 200 120, 320 70" stroke="var(--color-emerald-strong)" strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" />
                  <circle cx="320" cy="70" r="7" fill="var(--color-deep)" />
                  <circle cx="52" cy="98" r="26" fill="none" stroke="var(--color-gold)" strokeWidth="4" />
                  <text x="52" y="106" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--color-deep)" fontFamily="inherit">
                    ﷼
                  </text>
                </svg>
              </div>
              {/* Floating chips: real engine numbers, gently drifting. */}
              <div className="glass absolute -top-5 start-0 animate-float px-4 py-3 text-start" style={{ animationDelay: "0.4s" }}>
                <div className="text-[0.65rem] font-semibold text-muted">{t.analysis.payback}</div>
                <div className="text-lg font-bold tabular-nums text-deep" dir="ltr">{demoPayback}</div>
              </div>
              <div className="glass absolute -bottom-5 end-0 animate-float px-4 py-3 text-start">
                <div className="text-[0.65rem] font-semibold text-muted">{t.analysis.monthlyProfit}</div>
                <div className="text-lg font-bold tabular-nums text-emerald-strong" dir="ltr">
                  {formatMoney(demo.monthly_profit, "SAR", lang)}
                </div>
              </div>
            </div>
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
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold-soft px-3 py-1 text-xs font-semibold text-gold-ink">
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
                {/* Live revenue-vs-costs chart of the same demo analysis. */}
                <h3 className="mb-1 mt-6 text-sm font-bold uppercase tracking-wide text-muted">{t.home.chartTitle}</h3>
                <BreakevenChart
                  inputs={demoInputs}
                  metrics={demo}
                  lang={lang}
                  labels={{ revenue: t.home.chartRevenue, costs: t.home.chartCosts, breakeven: t.home.chartBreakeven }}
                />
              </div>
            </Reveal>

            <Reveal delay={140}>
              <div className="card relative flex flex-col justify-between overflow-hidden bg-panel text-white">
                <div aria-hidden className="absolute inset-0 grid-lines opacity-70" />
                <div aria-hidden className="absolute -bottom-24 -end-16 size-64 rounded-full bg-gold/15 blur-3xl" />
                <div className="relative">
                  <ScoreRing
                    dark
                    score={demoScore.score}
                    grade={demoScore.grade}
                    label={t.analysis.score}
                    caption={lang === "ar" ? demoScore.label.ar : demoScore.label.en}
                    size={148}
                  />
                </div>
                <ul className="relative mt-6 space-y-2.5 text-sm text-white/95">
                  {SEVERITY_ORDER.filter((s) => s !== "info").map((s) => (
                    <li key={s} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span aria-hidden className="inline-block size-2 rounded-full" style={{ background: s === "critical" ? "#e57368" : s === "high" ? "#e8a06a" : s === "medium" ? "#e7c96a" : "#8fd6c6" }} />
                        {t.severity[s]}
                      </span>
                      <span className="font-bold tabular-nums text-white">{severityCount(s)}</span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span aria-hidden className="inline-block size-2 rounded-full bg-white/40" />
                      {t.analysis.good}
                    </span>
                    <span className="font-bold tabular-nums text-white">{goods.length}</span>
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
                {/* Whole card is the link: one click starts the trial with this template. */}
                <Link href={startHref} className="card card-hover card-flush group block h-full">
                  {/* Photo header with an emoji badge and the monthly revenue chip. */}
                  <div className="relative h-44 overflow-hidden">
                    <Image
                      src={tpl.image}
                      alt={lang === "ar" ? tpl.name.ar : tpl.name.en}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-[1.06]"
                    />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-surface via-surface/30 to-transparent" />
                    <span aria-hidden className="glass absolute start-3 top-3 flex size-10 items-center justify-center text-xl">
                      {tpl.emoji}
                    </span>
                    <span className="glass absolute end-3 top-3 px-2.5 py-1 text-xs font-bold tabular-nums text-emerald-strong" dir="ltr">
                      {formatMoney(tpl.inputs.units_per_month * tpl.inputs.price, "SAR", lang)}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-deep">{lang === "ar" ? tpl.name.ar : tpl.name.en}</h3>
                      <span className="rounded bg-paper px-1.5 py-0.5 text-[0.68rem] font-semibold text-muted">
                        {categoryLabel(tpl.category, lang)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted">{lang === "ar" ? tpl.hint.ar : tpl.hint.en}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-strong transition-all duration-200 group-hover:gap-2">
                      {t.home.tryTemplate}
                      <span aria-hidden>{lang === "ar" ? "←" : "→"}</span>
                    </span>
                  </div>
                </Link>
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
                  <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-panel font-bold text-white">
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
              <div className="card relative overflow-hidden bg-panel text-white">
                <div aria-hidden className="absolute inset-0 grid-lines opacity-70" />
                <div aria-hidden className="absolute -bottom-24 -end-16 size-64 rounded-full bg-gold/20 blur-3xl" />
                <div className="relative">
                  <h2 className="text-2xl font-bold">{t.home.finalTitle}</h2>
                  <p className="mt-2 text-sm text-white/75">{t.home.finalText}</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href={loggedIn ? "/dashboard" : "/register"} className="btn-accent px-5 py-2.5">
                      {loggedIn ? t.nav.dashboard : t.nav.register}
                    </Link>
                    <Link href="/help" className="btn-secondary border-white/30 bg-transparent px-5 py-2.5 text-white hover:bg-white/10">
                      {t.nav.help}
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
