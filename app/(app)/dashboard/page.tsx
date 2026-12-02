import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { formatDate, getDict } from "@/lib/i18n";
import { gradeFor } from "@/lib/scoring";
import type { Finding } from "@/lib/findings";
import { EmptyState, PageHeader, Stat } from "@/components/ui";
import Reveal from "@/components/Reveal";

export const metadata = { title: "لوحة التحكم" };

export default async function DashboardPage() {
  const { supabase } = await requireUser();
  const { lang, t } = await getDict();

  // All numbers come from the database; RLS limits every query to this user's rows.
  const [{ count: projectCount }, { data: analyses }] = await Promise.all([
    supabase.from("projects").select("id", { count: "exact", head: true }),
    supabase
      .from("analyses")
      .select("id, score, issues, created_at, label, projects(name), findings")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const rows = (analyses ?? []) as {
    id: string;
    score: number;
    issues: number;
    created_at: string;
    label: string | null;
    projects: { name: string } | { name: string }[];
    findings: Finding[];
  }[];

  // The latest analysis per project decides the current scores; the average
  // uses the same rule as the PDF report so both always agree.
  const seenProjects = new Set<string>();
  let scoreSum = 0;
  let scoreCount = 0;
  for (const a of rows) {
    const name = Array.isArray(a.projects) ? a.projects[0]?.name : a.projects?.name;
    if (name && !seenProjects.has(name)) {
      seenProjects.add(name);
      scoreSum += a.score;
      scoreCount++;
    }
  }
  const avg = scoreCount ? gradeFor(Math.round(scoreSum / scoreCount)) : null;
  const openAlerts = rows.slice(0, 10).reduce((sum, a) => sum + (a.findings ?? []).filter((f) => f.status === "alert").length, 0);

  return (
    <div className="space-y-8">
      <PageHeader title={t.dashboard.title} subtitle={t.tagline} />

      {rows.length === 0 && !projectCount ? (
        <EmptyState title={t.ui.emptyDashTitle} text={t.ui.emptyDashText}>
          <Link href="/projects" className="btn mt-2">
            {t.projects.add}
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label={t.dashboard.projects} value={projectCount ?? 0} accent="emerald" />
            <Stat label={t.dashboard.analyses} value={rows.length} accent="muted" />
            <Stat label={t.dashboard.avgScore} value={avg ? `${avg.score} (${avg.grade})` : t.dashboard.noScore} accent="gold" />
            <Stat label={t.dashboard.openAlerts} value={openAlerts} accent={openAlerts > 0 ? "danger" : "emerald"} />
          </div>

          {/* Score trend of the latest analyses (simple SVG sparkline). */}
          {rows.length >= 2 && (
            <Reveal className="card">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">{t.dashboard.trend}</h2>
              <svg viewBox="0 0 560 120" className="w-full" role="img" aria-label={t.dashboard.trend}>
                {rows.slice(0, 8).reverse().map((a, i, arr) => {
                  const x = 24 + (i * 512) / Math.max(1, arr.length - 1);
                  const y = 104 - (a.score / 100) * 88;
                  return (
                    <g key={a.id}>
                      {i > 0 && (
                        <line
                          x1={24 + ((i - 1) * 512) / Math.max(1, arr.length - 1)}
                          y1={104 - (arr[i - 1].score / 100) * 88}
                          x2={x}
                          y2={y}
                          stroke="var(--color-emerald)"
                          strokeWidth="2"
                        />
                      )}
                      <circle cx={x} cy={y} r="3.5" fill={a.score >= 80 ? "var(--color-ok)" : a.score >= 65 ? "#b97a0f" : "#b3392e"} />
                      <text x={x} y={y - 8} textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--color-deep)">
                        {a.score}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </Reveal>
          )}

          {/* Recent analyses table. */}
          <section className="space-y-3">
            <h2 className="font-bold text-deep">{t.dashboard.recent}</h2>
            {!rows.length ? (
              <p className="text-sm text-muted">{t.dashboard.none}</p>
            ) : (
              <div className="card overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t.projects.name}</th>
                      <th>{t.project.label}</th>
                      <th>{t.projects.created}</th>
                      <th>{t.analysis.score}</th>
                      <th>{t.analysis.findings}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((a) => {
                      const name = Array.isArray(a.projects) ? a.projects[0]?.name : a.projects?.name;
                      return (
                        <tr key={a.id}>
                          <td className="font-semibold text-deep">
                            <Link href={`/analyses/${a.id}`} className="hover:text-emerald-strong">
                              {name ?? "—"}
                            </Link>
                          </td>
                          <td className="text-muted">{a.label ?? "—"}</td>
                          <td className="text-muted">{formatDate(a.created_at, lang)}</td>
                          <td>
                            <span className="font-bold tabular-nums" style={{ color: a.score >= 80 ? "var(--color-ok)" : a.score >= 65 ? "#b97a0f" : a.score >= 50 ? "#c15a1b" : "#b3392e" }}>
                              {a.score}
                            </span>
                          </td>
                          <td>{a.issues}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
