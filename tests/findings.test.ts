import { describe, expect, it } from "vitest";
import { buildFindings, type Finding } from "@/lib/findings";
import { computeMetrics, type AnalysisInputs } from "@/lib/engine";
import { gradeFor } from "@/lib/scoring";

const base: AnalysisInputs = {
  price: 10,
  variable_cost: 4,
  fixed_costs: 2900,
  initial_investment: 8700,
  units_per_month: 800,
  growth_pct: 0,
  months: 24,
  fees_pct: 2,
  capacity: 1200,
};

const run = (inputs: AnalysisInputs) => buildFindings(inputs, computeMetrics(inputs), "SAR");
const keys = (findings: Finding[]) => new Set(findings.map((f) => f.check_key));

describe("buildFindings rules", () => {
  it("flags a price that does not cover the unit cost as critical", () => {
    const out = run({ ...base, variable_cost: 12 });
    const f = out.find((x) => x.check_key === "unit.negative_contribution")!;
    expect(f).toBeDefined();
    expect(f.severity).toBe("critical");
    expect(f.status).toBe("alert");
    expect(f.evidence.en).toContain("SAR");
  });

  it("flags a breakeven point beyond the physical capacity as high", () => {
    const out = run({ ...base, variable_cost: 0, fees_pct: 0, fixed_costs: 5000, units_per_month: 100, capacity: 200 });
    const f = out.find((x) => x.check_key === "breakeven.unreachable")!;
    expect(f.severity).toBe("high");
    // Breakeven 5000 ÷ 10 = 500 units > capacity 200.
    expect(f.evidence.ar).toContain("500");
  });

  it("flags a first-month loss even when breakeven is reachable", () => {
    const out = run({ ...base, units_per_month: 400 }); // 400×5.8 = 2320 < 2900
    const f = out.find((x) => x.check_key === "profit.monthly_loss")!;
    expect(f.severity).toBe("high");
  });

  it("warns when breakeven eats almost all expected volume", () => {
    const out = run({ ...base, units_per_month: 560 }); // ratio 500/560 = 0.893
    const f = out.find((x) => x.check_key === "breakeven.tight")!;
    expect(f).toBeDefined();
    expect(f.severity).toBe("medium");
    expect(f.status).toBe("watch");
  });

  it("warns on a thin contribution margin", () => {
    const out = run({ ...base, variable_cost: 8.9, fees_pct: 0, fixed_costs: 20, units_per_month: 100 });
    // uc = 1.1, ratio 0.11; profit = 90 > 0 so only the thin-margin rule fires.
    expect(out.find((x) => x.check_key === "margin.thin")).toBeDefined();
  });

  it("warns when the investment is not recovered within the horizon", () => {
    const out = run({ ...base, units_per_month: 560 }); // payback month 25 > 24
    expect(out.find((x) => x.check_key === "payback.slow")).toBeDefined();
  });

  it("doubts a suspiciously high margin", () => {
    const out = run({ ...base, price: 100, variable_cost: 1, fees_pct: 0 });
    expect(out.find((x) => x.check_key === "margin.very_high")).toBeDefined();
  });

  it("checks assumption sanity: aggressive or declining growth, high fees, tight capacity", () => {
    expect(keys(run({ ...base, growth_pct: 20 })).has("growth.aggressive")).toBe(true);
    expect(keys(run({ ...base, growth_pct: -10 })).has("growth.declining")).toBe(true);
    expect(keys(run({ ...base, fees_pct: 15 })).has("fees.high")).toBe(true);
    expect(keys(run({ ...base, units_per_month: 1100, capacity: 1200 })).has("capacity.tight")).toBe(true);
  });

  it("notes a very small scale without penalizing it", () => {
    const f = run({ ...base, units_per_month: 40 }).find((x) => x.check_key === "scale.tiny")!;
    expect(f.severity).toBe("info");
    expect(f.status).toBe("note");
  });

  it("records healthy checks for the reference plan", () => {
    const out = run(base);
    expect(out.find((x) => x.check_key === "margin.healthy")?.status).toBe("good");
    expect(out.find((x) => x.check_key === "payback.fast")?.status).toBe("good");
    // No warnings at all in the reference plan.
    expect(out.filter((x) => x.status === "alert" || x.status === "watch")).toHaveLength(0);
  });

  it("writes every finding in both languages with non-empty text", () => {
    for (const f of run({ ...base, units_per_month: 560, growth_pct: 25, fees_pct: 12 })) {
      for (const part of [f.title, f.description, f.evidence, f.recommendation]) {
        expect(part.ar.trim().length).toBeGreaterThan(3);
        expect(part.en.trim().length).toBeGreaterThan(3);
      }
    }
  });
});

describe("gradeFor", () => {
  it("maps scores to the documented grades", () => {
    expect([95, 85, 70, 55, 20].map((s) => gradeFor(s).grade)).toEqual(["A", "B", "C", "D", "F"]);
  });
  it("labels the grades bilingually", () => {
    expect(gradeFor(95).label.ar).toContain("منخفض");
    expect(gradeFor(20).label.en).toContain("Not viable");
  });
});
