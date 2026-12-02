"use client";
/**
 * The analysis form. The template selector pre-fills the numeric fields
 * client-side only; every value is re-validated by the runAnalysis server
 * action, which is also the only place metrics are computed.
 */
import { useState } from "react";
import { runAnalysis } from "@/app/actions";
import { ActionForm, SubmitButton } from "./forms";
import type { Template } from "@/lib/templates";

interface Field {
  id: keyof Template["inputs"];
  label: string;
  hint?: string;
  type?: string;
  step?: string;
  placeholder?: string;
}

export default function AnalysisForm({
  projectId,
  templates,
  fields,
  labels,
}: {
  projectId: string;
  templates: { key: string; name: string; hint: string; inputs: Template["inputs"] }[];
  fields: Field[];
  labels: {
    templatePick: string;
    templateNone: string;
    run: string;
    running: string;
    runHint: string;
    assumptions: string;
    label: string;
    labelHint: string;
  };
}) {
  const [template, setTemplate] = useState<string>("");

  // Pre-fill every numeric field from the chosen template (editable afterwards).
  const apply = (key: string) => {
    setTemplate(key);
    const t = templates.find((x) => x.key === key);
    if (!t) return;
    for (const [name, value] of Object.entries(t.inputs)) {
      const el = document.querySelector<HTMLInputElement>(`#f-${name}`);
      if (el && el.type !== "hidden") el.value = String(value);
    }
  };

  return (
    <ActionForm action={runAnalysis} messages={{ saved: labels.runHint }} className="space-y-5">
      <input type="hidden" name="project_id" value={projectId} />

      <div>
        <label className="label" htmlFor="tpl">
          {labels.templatePick}
        </label>
        <select id="tpl" className="input" value={template} onChange={(e) => apply(e.target.value)}>
          <option value="">{labels.templateNone}</option>
          {templates.map((t) => (
            <option key={t.key} value={t.key}>
              {t.name} — {t.hint}
            </option>
          ))}
        </select>
        <p className="hint">{labels.runHint}</p>
      </div>

      <div>
        <label className="label" htmlFor="label">
          {labels.label}
        </label>
        <input id="label" name="label" type="text" maxLength={60} placeholder={labels.labelHint} className="input" />
      </div>

      <fieldset className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <legend className="label mb-0">{labels.assumptions}</legend>
        {fields.map((f) => (
          <div key={String(f.id)} className={f.id === "capacity" ? "sm:col-span-1" : undefined}>
            <label className="label" htmlFor={`f-${String(f.id)}`}>
              {f.label}
            </label>
            <input
              id={`f-${String(f.id)}`}
              name={String(f.id)}
              type={f.type ?? "number"}
              step={f.step ?? "any"}
              min={0}
              placeholder={f.placeholder}
              dir="ltr"
              className="input text-start"
              required={f.id !== "capacity" && f.id !== "growth_pct"}
            />
            {f.hint && <p className="hint">{f.hint}</p>}
          </div>
        ))}
      </fieldset>

      <SubmitButton className="btn-accent" pendingLabel={labels.running}>
        {labels.run}
      </SubmitButton>
    </ActionForm>
  );
}
