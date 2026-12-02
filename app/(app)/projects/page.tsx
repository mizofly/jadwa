import { requireUser } from "@/lib/supabase/server";
import { getDict } from "@/lib/i18n";
import { createProject } from "@/app/actions";
import { CATEGORIES, CURRENCIES, categoryLabel } from "@/lib/validation";
import { ActionForm, SubmitButton } from "@/components/forms";
import { EmptyState, PageHeader } from "@/components/ui";
import { gradeFor } from "@/lib/scoring";
import Reveal from "@/components/Reveal";
import Link from "next/link";

export const metadata = { title: "المشاريع" };

export default async function ProjectsPage() {
  const { supabase } = await requireUser();
  const { lang, t } = await getDict();

  // RLS limits every query to this user's projects; each project also gets its
  // latest analysis score for the overview table.
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, category, currency, created_at, analyses(score, created_at)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <PageHeader title={t.projects.title} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* ---- Project list ---- */}
        <div className="space-y-3">
          {!projects?.length ? (
            <EmptyState title={t.ui.emptyProjectsTitle} text={t.ui.emptyProjectsText} />
          ) : (
            projects.map((p, i) => {
              const latest = (p.analyses as { score: number; created_at: string }[] | null)?.[0] ?? null;
              const graded = latest ? gradeFor(latest.score) : null;
              const count = (p.analyses as unknown[] | null)?.length ?? 0;
              return (
                <Reveal key={p.id} delay={Math.min(i, 6) * 50}>
                  <div className="card card-hover flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <Link href={`/projects/${p.id}`} className="text-lg font-bold text-deep hover:text-emerald-strong">
                        {p.name}
                      </Link>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                        <span>{categoryLabel(p.category, lang)}</span>
                        <span dir="ltr">{p.currency}</span>
                        <span>
                          {count} {t.projects.analyses}
                        </span>
                      </p>
                    </div>
                    <div className="text-end">
                      <div className="text-xs text-muted">{t.projects.lastScore}</div>
                      {graded ? (
                        <div className="text-2xl font-bold tabular-nums" style={{ color: graded.score >= 80 ? "var(--color-ok)" : graded.score >= 65 ? "#b97a0f" : "#b3392e" }}>
                          {graded.score}
                          <span className="ms-1 text-sm font-semibold">{graded.grade}</span>
                        </div>
                      ) : (
                        <div className="text-xl font-bold text-muted">—</div>
                      )}
                    </div>
                    <Link href={`/projects/${p.id}`} className="btn-secondary !py-2 text-sm">
                      {t.projects.open}
                    </Link>
                  </div>
                </Reveal>
              );
            })
          )}
        </div>

        {/* ---- New project form ---- */}
        <div className="card h-fit">
          <h2 className="mb-4 font-bold text-deep">{t.projects.add}</h2>
          <ActionForm action={createProject} messages={{ saved: t.ui.saved }}>
            <div>
              <label className="label" htmlFor="name">
                {t.projects.name}
              </label>
              <input id="name" name="name" type="text" maxLength={80} required className="input" />
            </div>
            <div>
              <label className="label" htmlFor="category">
                {t.projects.category}
              </label>
              <select id="category" name="category" className="input" defaultValue="food">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(c, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="currency">
                {t.projects.currency}
              </label>
              <select id="currency" name="currency" className="input" defaultValue="SAR" dir="ltr">
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <SubmitButton className="btn w-full" pendingLabel={t.ui.saving}>
              {t.projects.create}
            </SubmitButton>
          </ActionForm>
        </div>
      </div>
    </div>
  );
}
