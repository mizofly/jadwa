import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { formatDateTime, getDict } from "@/lib/i18n";
import { loadAnalysis } from "@/lib/report";
import { uuidSchema } from "@/lib/validation";
import { formatMoney, formatMonths, formatNumber, formatPercent, formatRatio, formatUnits } from "@/lib/format";
import { SEVERITY_ORDER, type Severity } from "@/lib/scoring";
import type { Finding } from "@/lib/findings";
import { KpiTile, PageHeader, ScoreRing, SeverityBadge, StatusText } from "@/components/ui";
import ProjectionChart from "@/components/ProjectionChart";
import SensitivityTable from "@/components/SensitivityTable";
import Reveal from "@/components/Reveal";

export const metadata = { title: "نتائج التحليل" };

/** Status bar colour on the inline start edge (correct in RTL and LTR). */
const sevBar: Record<Severity, string> = {
  critical: "bg-danger",
  high: "bg-[#c15a1b]",
  medium: "bg-gold",
  low: "bg-[#3b7ea1]",
  info: "bg-deep-2",
};

export default async function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  const { supabase } = await requireUser();
  const { lang, t } = await getDict();
  const a = await loadAnalysis(supabase, id);
  if (!a) notFound();

  const m = a.metrics;
  const i = a.inputs;
  const cur = a.project.currency;
  const warnings = a.findings.filter((f) => f.status === "alert" || f.status === "watch");
  const goods = a.findings.filter((f) => f.status === "good");
  const notes = a.findings.filter((f) => f.status === "note");
  const ordered: Finding[] = [...warnings, ...goods, ...notes];
  const counts: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const f of warnings) counts[f.severity]++;

  const summary = t.analysis.findingsSummary
    .replace("{alerts}", String(warnings.filter((f) => f.status === "alert").length))
    .replace("{watches}", String(warnings.length - warnings.filter((f) => f.status === "alert").length))
    .replace("{goods}", String(goods.length));

  return (
    <div className="space-y-6">
      <PageHeader title={`${t.analysis.title}${a.label ? ` — ${a.label}` : ""}`} subtitle={`${a.project.name} · ${formatDateTime(a.created_at, lang)}`}>
        <div className="flex flex-wrap gap-2">
          <Link href={`/projects/${a.project.id}`} className="btn-secondary !py-2 text-sm">
            {t.analysis.back}
          </Link>
          <a className="btn !py-2 text-sm" href={`/analyses/${a.id}/report`}>
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
            {t.analysis.report}
          </a>
        </div>
      </PageHeader>

      {/* ---- Score + narrative ---- */}
      <Reveal className="card">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <ScoreRing score={a.score} grade={a.grade} label={t.analysis.score} caption={t.analysis.scoreCaption} size={116} />
          <p className="max-w-sm text-sm text-muted">{summary}</p>
        </div>
      </Reveal>

      {/* ---- KPI tiles ---- */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label={t.analysis.breakeven} hint={t.analysis.breakevenHint} accent="emerald" value={m.breakeven_units === null ? t.analysis.noBreakeven : formatUnits(m.breakeven_units, lang)} />
        <KpiTile
          label={t.analysis.monthlyProfit}
          accent={m.monthly_profit >= 0 ? "emerald" : "danger"}
          value={formatMoney(m.monthly_profit, cur, lang)}
        />
        <KpiTile label={t.analysis.payback} hint={t.analysis.paybackHint} accent="gold" value={formatMonths(m.payback_months, lang)} />
        <KpiTile label={t.analysis.contribution} hint={t.analysis.contributionHint} accent="muted" value={formatMoney(m.unit_contribution, cur, lang)} />
        <KpiTile label={t.analysis.safety} hint={t.analysis.safetyHint} accent={m.safety_margin !== null && m.safety_margin >= 0.3 ? "emerald" : "gold"} value={formatPercent(m.safety_margin, lang)} />
        <KpiTile label={t.analysis.roi} hint={t.analysis.roiHint} accent="gold" value={formatRatio(m.roi_horizon, lang)} />
        <KpiTile label={t.fields.months} hint={t.project.months} accent="muted" value={`${i.months}`} />
        <KpiTile label={t.analysis.good} hint={`${ordered.length} ${t.analysis.findings}`} accent="emerald" value={`${goods.length} ✓`} />
      </div>

      {/* ---- Findings ---- */}
      <section className="space-y-3">
        <h2 className="font-bold text-deep">{t.analysis.findings}</h2>
        {/* Severity summary strip */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {SEVERITY_ORDER.map((s) => (
            <div key={s} className={`rounded-lg px-3 py-2 text-sm font-semibold ${counts[s] > 0 ? "bg-surface ring-1 ring-line" : "bg-paper text-muted"}`}>
              <span className="me-1.5 inline-block size-2 rounded-full" style={{ background: s === "critical" ? "#b3392e" : s === "high" ? "#c15a1b" : s === "medium" ? "#c9a227" : s === "low" ? "#3b7ea1" : "#5c6f66" }} />
              {t.severity[s]} ({counts[s]})
            </div>
          ))}
        </div>

        {ordered.map((f, idx) => (
          <Reveal as="article" key={f.check_key} delay={Math.min(idx, 6) * 50}>
            <div className="card card-hover relative space-y-3 overflow-hidden ps-6">
              <span aria-hidden className={`absolute inset-y-0 start-0 w-1.5 ${sevBar[f.severity]}`} />
              <div className="flex flex-wrap items-center gap-3">
                <SeverityBadge severity={f.severity} label={t.severity[f.severity]} />
                <StatusText status={f.status} label={t.status[f.status]} />
                <h3 className="font-semibold text-ink">{f.title[lang]}</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted">{f.description[lang]}</p>
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{t.analysis.evidence}</div>
                <bdi dir="auto" className="block rounded-lg bg-paper px-3 py-2 font-mono text-xs text-deep-2">
                  {f.evidence[lang]}
                </bdi>
              </div>
              <div className="rounded-lg border border-emerald/25 bg-emerald-soft/50 px-3 py-2 text-sm text-emerald-strong">
                <span className="font-semibold">{t.analysis.recommendation}: </span>
                {f.recommendation[lang]}
              </div>
            </div>
          </Reveal>
        ))}
      </section>

      {/* ---- Projection chart ---- */}
      <section className="card">
        <h2 className="mb-4 font-bold text-deep">{t.project.chartTitle}</h2>
        <ProjectionChart inputs={i} metrics={m} currency={cur} lang={lang} labels={{ investment: lang === "ar" ? "الاستثمار" : "Investment", payback: lang === "ar" ? "استرداد:" : "Payback:" }} />
      </section>

      {/* ---- Sensitivity ---- */}
      <section className="card">
        <h2 className="mb-1 font-bold text-deep">{t.project.sensitivityTitle}</h2>
        <p className="mb-4 text-xs text-muted">{t.project.sensitivityHint}</p>
        <SensitivityTable inputs={i} currency={cur} lang={lang} labels={{ price: t.fields.price, demand: t.fields.units_per_month, heading: t.project.sensitivityHint }} />
      </section>

      {/* ---- Assumptions recap ---- */}
      <section className="card">
        <h2 className="mb-4 font-bold text-deep">{t.analysis.inputsTitle}</h2>
        <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {[
            [t.fields.price, formatMoney(i.price, cur, lang)],
            [t.fields.variable_cost, formatMoney(i.variable_cost, cur, lang)],
            [t.fields.fixed_costs, formatMoney(i.fixed_costs, cur, lang)],
            [t.fields.initial_investment, formatMoney(i.initial_investment, cur, lang)],
            [t.fields.units_per_month, formatUnits(i.units_per_month, lang)],
            [t.fields.growth_pct, formatNumber(i.growth_pct, lang, 1) + "%"],
            [t.fields.months, `${i.months}`],
            [t.fields.fees_pct, formatNumber(i.fees_pct, lang, 1) + "%"],
            [t.fields.capacity, i.capacity === null ? "∞" : formatUnits(i.capacity, lang)],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 border-b border-line py-1.5">
              <dt className="text-muted">{k}</dt>
              <dd className="font-semibold tabular-nums text-deep" dir="ltr">
                {v}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
