import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { formatDate, getDict } from "@/lib/i18n";
import { deleteProject } from "@/app/actions";
import { categoryLabel, uuidSchema } from "@/lib/validation";
import { TEMPLATES } from "@/lib/templates";
import { formatMoney, formatUnits } from "@/lib/format";
import AnalysisForm from "@/components/AnalysisForm";
import { EmptyState, PageHeader } from "@/components/ui";
import Reveal from "@/components/Reveal";

export const metadata = { title: "تفاصيل المشروع" };

interface AnalysisRow {
  id: string;
  label: string | null;
  created_at: string;
  score: number;
  grade: string;
  issues: number;
  metrics: {
    breakeven_units: number | null;
    monthly_profit: number;
    payback_months: number | null;
    contribution_ratio: number;
  };
}

/** Score colour, shared by the history cards and the compare table. */
const scoreColor = (score: number) => (score >= 80 ? "var(--color-ok)" : score >= 65 ? "#b97a0f" : score >= 50 ? "#c15a1b" : "#b3392e");

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  const { supabase, user } = await requireUser();
  const { lang, t } = await getDict();

  // Ownership is enforced by the user_id filter (and RLS below it).
  const { data: project } = await supabase
    .from("projects")
    .select("id, user_id, name, category, currency, created_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();
  if (!project) notFound();

  const { data: analyses } = await supabase
    .from("analyses")
    .select("id, label, created_at, score, grade, issues, metrics")
    .eq("project_id", project.id)
    .order("created_at", { ascending: false })
    .limit(12);
  const rows = (analyses as AnalysisRow[] | null) ?? [];

  return (
    <div className="space-y-8">
      <PageHeader title={project.name} subtitle={`${categoryLabel(project.category, lang)} · ${project.currency} · ${formatDate(project.created_at, lang)}`}>
        <form action={deleteProject}>
          <input type="hidden" name="id" value={project.id} />
          <button className="btn-danger text-sm">{t.projects.delete}</button>
        </form>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        {/* ---- History + comparison ---- */}
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-bold text-deep">{t.project.history}</h2>
            {rows.length === 0 ? (
              <EmptyState title={t.project.compareEmpty} text={t.dashboard.none} />
            ) : (
              rows.map((a, i) => (
                <Reveal key={a.id} delay={Math.min(i, 6) * 50}>
                  <div className="card card-hover flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <Link href={`/analyses/${a.id}`} className="font-bold text-deep hover:text-emerald-strong">
                        {a.label ?? `${t.project.newAnalysis} ${rows.length - i}`}
                      </Link>
                      <p className="mt-1 text-sm text-muted">{formatDate(a.created_at, lang)}</p>
                    </div>
                    <div className="flex items-center gap-6 text-sm">
                      <div>
                        <div className="text-xs text-muted">{t.analysis.breakeven}</div>
                        <div className="font-semibold tabular-nums">{formatUnits(a.metrics.breakeven_units, lang).replace(/ (units|وحدة)/, "")}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted">{t.analysis.monthlyProfit}</div>
                        <div className="font-semibold tabular-nums" style={{ color: a.metrics.monthly_profit >= 0 ? "var(--color-ok)" : "var(--color-danger)" }}>
                          {formatMoney(a.metrics.monthly_profit, project.currency, lang)}
                        </div>
                      </div>
                      <div className="text-end">
                        <div className="text-xs text-muted">{t.analysis.score}</div>
                        <div className="text-2xl font-bold tabular-nums" style={{ color: scoreColor(a.score) }}>
                          {a.score}
                        </div>
                      </div>
                    </div>
                    <Link href={`/analyses/${a.id}`} className="btn-secondary !py-2 text-sm">
                      {t.projects.open}
                    </Link>
                  </div>
                </Reveal>
              ))
            )}
          </section>

          {/* Compare table: key metric per run, newest first. */}
          {rows.length >= 2 && (
            <section className="card overflow-x-auto">
              <h2 className="mb-4 font-bold text-deep">{t.project.compare}</h2>
              <table className="data-table min-w-[34rem]">
                <thead>
                  <tr>
                    <th>{t.project.metricsTitle}</th>
                    {rows.slice(0, 5).map((a) => (
                      <th key={a.id} className="text-center">
                        {a.label ?? formatDate(a.created_at, lang)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-semibold">{t.analysis.score}</td>
                    {rows.slice(0, 5).map((a, i) => {
                      const prev = rows[i + 1];
                      const delta = prev ? a.score - prev.score : null;
                      return (
                        <td key={a.id} className="text-center">
                          <span className="font-bold tabular-nums" style={{ color: scoreColor(a.score) }}>
                            {a.score}
                          </span>
                          {delta !== null && delta !== 0 && (
                            <span className={`ms-1 text-xs font-semibold ${delta > 0 ? "text-ok" : "text-danger"}`} dir="ltr">
                              {delta > 0 ? "▲" : "▼"} {Math.abs(delta)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="font-semibold">{t.analysis.breakeven}</td>
                    {rows.slice(0, 5).map((a) => (
                      <td key={a.id} className="text-center tabular-nums">
                        {a.metrics.breakeven_units === null ? t.analysis.noBreakeven : Math.round(a.metrics.breakeven_units).toLocaleString("en-US")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="font-semibold">{t.analysis.monthlyProfit}</td>
                    {rows.slice(0, 5).map((a) => (
                      <td key={a.id} className="text-center tabular-nums" style={{ color: a.metrics.monthly_profit >= 0 ? "inherit" : "var(--color-danger)" }}>
                        {formatMoney(a.metrics.monthly_profit, project.currency, lang)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="font-semibold">{t.analysis.payback}</td>
                    {rows.slice(0, 5).map((a) => (
                      <td key={a.id} className="text-center tabular-nums">
                        {a.metrics.payback_months === null ? "—" : `${a.metrics.payback_months} ${t.project.months}`}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </section>
          )}
        </div>

        {/* ---- New analysis form ---- */}
        <div className="card h-fit lg:sticky lg:top-24">
          <h2 className="mb-4 font-bold text-deep">{t.project.newAnalysis}</h2>
          <AnalysisForm
            projectId={project.id}
            templates={TEMPLATES.map((x) => ({
              key: x.key,
              name: x.name[lang],
              hint: x.hint[lang],
              inputs: { ...x.inputs, months: x.inputs.months },
            }))}
            fields={[
              { id: "price", label: t.fields.price, placeholder: "10" },
              { id: "variable_cost", label: t.fields.variable_cost, placeholder: "4" },
              { id: "fixed_costs", label: t.fields.fixed_costs, placeholder: "2900" },
              { id: "initial_investment", label: t.fields.initial_investment, placeholder: "8700" },
              { id: "units_per_month", label: t.fields.units_per_month, placeholder: "800" },
              { id: "growth_pct", label: t.fields.growth_pct, placeholder: "0" },
              { id: "months", label: t.fields.months, placeholder: "24", step: "1" },
              { id: "fees_pct", label: t.fields.fees_pct, placeholder: "0" },
              { id: "capacity", label: t.fields.capacity, placeholder: "—" },
            ]}
            labels={{
              templatePick: t.project.templatePick,
              templateNone: t.project.templateNone,
              run: t.project.run,
              running: t.ui.running,
              runHint: t.project.runHint,
              assumptions: t.project.assumptions,
              label: t.project.label,
              labelHint: t.project.labelHint,
            }}
          />
        </div>
      </div>
    </div>
  );
}
