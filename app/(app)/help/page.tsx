import { getDict } from "@/lib/i18n";
import { SEVERITY_ORDER } from "@/lib/scoring";
import { PageHeader } from "@/components/ui";
import Reveal from "@/components/Reveal";

export const metadata = { title: "المساعدة" };

/** The methodology page: formulas, scoring rules, limits and FAQ — all in the UI language. */
export default async function HelpPage() {
  const { t } = await getDict();

  return (
    <div className="space-y-8">
      <PageHeader title={t.help.title} subtitle={t.help.intro} />

      <section className="card">
        <h2 className="mb-4 font-bold text-deep">{t.help.formulasTitle}</h2>
        <dl className="space-y-3">
          {t.help.formulas.map(([name, formula]) => (
            <div key={name} className="rounded-lg border border-line bg-paper px-4 py-3">
              <dt className="font-semibold text-deep">{name}</dt>
              <dd className="mt-1 font-mono text-sm text-emerald-strong" dir="ltr">
                {formula}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <Reveal className="card">
        <h2 className="mb-2 font-bold text-deep">{t.help.rulesTitle}</h2>
        <p className="mb-4 text-sm leading-relaxed text-muted">{t.help.rulesText}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {SEVERITY_ORDER.map((s) => (
            <div key={s} className="rounded-lg bg-paper px-3 py-2 text-center text-sm">
              <div className="font-bold text-deep">{t.severity[s]}</div>
              <div className="text-xs text-muted" dir="ltr">
                −{s === "critical" ? 35 : s === "high" ? 20 : s === "medium" ? 10 : s === "low" ? 4 : 0}
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal className="card">
        <h2 className="mb-3 font-bold text-deep">{t.help.limitsTitle}</h2>
        <ul className="space-y-2">
          {t.help.limits.map((l) => (
            <li key={l} className="flex items-start gap-2 text-sm text-muted">
              <span aria-hidden className="mt-0.5 text-gold">
                ◆
              </span>
              {l}
            </li>
          ))}
        </ul>
      </Reveal>

      <Reveal className="card">
        <h2 className="mb-4 font-bold text-deep">{t.help.faqTitle}</h2>
        <div className="space-y-4">
          {t.help.faq.map(([q, aText]) => (
            <details key={q} className="rounded-lg border border-line bg-paper px-4 py-3">
              <summary className="cursor-pointer font-semibold text-deep">{q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted">{aText}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </div>
  );
}
