import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { buildReport, type LoadedAnalysis } from "@/lib/report";
import { computeMetrics, type AnalysisInputs } from "@/lib/engine";
import { buildFindings } from "@/lib/findings";
import { feasibilityScore } from "@/lib/scoring";

// A real run of the engine, in the same shape the database returns.
const inputs: AnalysisInputs = {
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
const metrics = computeMetrics(inputs);
const findings = buildFindings(inputs, metrics, "SAR");
const { score, grade } = feasibilityScore(findings);

const analysis: LoadedAnalysis = {
  id: "20000000-0000-0000-0000-00000000000a",
  label: "خطة متحفظة",
  created_at: "2026-12-02T10:00:00Z",
  score,
  grade,
  issues: 2,
  inputs,
  metrics,
  findings,
  project: { id: "30000000-0000-0000-0000-00000000000b", name: "Demo Bakery", category: "food", currency: "SAR" },
};

describe("buildReport", () => {
  it("returns a loadable PDF with all the sections", async () => {
    const bytes = await buildReport(analysis);
    expect(bytes.byteLength).toBeGreaterThan(5000);
    const pdf = await PDFDocument.load(bytes);
    // cover + contents + executive summary + overview + findings + methodology
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(6);
    expect(pdf.getTitle()).toContain("JADWA Feasibility Report");
  });

  it("works for a plan with only healthy findings", async () => {
    const healthy: AnalysisInputs = { ...inputs, units_per_month: 800 };
    const m = computeMetrics(healthy);
    const f = buildFindings(healthy, m, "SAR");
    const bytes = await buildReport({
      ...analysis,
      inputs: healthy,
      metrics: m,
      findings: f,
      score: feasibilityScore(f).score,
      grade: feasibilityScore(f).grade,
      label: null,
    });
    expect(bytes.byteLength).toBeGreaterThan(5000);
  });

  it("renders the critical-path plan (negative contribution) without failing", async () => {
    const bad: AnalysisInputs = { ...inputs, variable_cost: 12, initial_investment: 0 };
    const m = computeMetrics(bad);
    const f = buildFindings(bad, m, "USD");
    const bytes = await buildReport({ ...analysis, inputs: bad, metrics: m, findings: f, score: feasibilityScore(f).score, grade: feasibilityScore(f).grade, project: { ...analysis.project, currency: "USD" } });
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(6);
  });
});
