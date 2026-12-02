import { describe, expect, it } from "vitest";
import { computeMetrics, projectionSeries, sensitivityGrid, unitContribution, type AnalysisInputs } from "@/lib/engine";

// The reference case used across the project (also on the landing page):
// a small food business with a healthy but not perfect plan.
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

describe("unitContribution", () => {
  it("subtracts the variable cost and the fees share of the price", () => {
    expect(unitContribution(base)).toBeCloseTo(5.8); // 10 − 4 − 10×2%
    expect(unitContribution({ ...base, fees_pct: 0, variable_cost: 0 })).toBe(10);
  });
  it("can be negative when the price does not cover the unit costs", () => {
    expect(unitContribution({ ...base, variable_cost: 12 })).toBeLessThan(0);
  });
});

describe("computeMetrics", () => {
  it("computes the full reference case with hand-checked values", () => {
    const m = computeMetrics(base);
    expect(m.unit_contribution).toBeCloseTo(5.8);
    expect(m.contribution_ratio).toBeCloseTo(0.58);
    expect(m.monthly_profit).toBeCloseTo(1740); // 800×5.8 − 2900
    expect(m.monthly_revenue).toBe(8000);
    expect(m.breakeven_units).toBeCloseTo(500); // 2900 ÷ 5.8
    expect(m.breakeven_ratio).toBeCloseTo(0.625);
    expect(m.safety_margin).toBeCloseTo(0.375);
    expect(m.payback_months).toBe(5); // 8700 ÷ 1740
    expect(m.roi_horizon).toBeCloseTo(4.8); // 1740×24 ÷ 8700
    expect(m.horizon_profit).toBeCloseTo(41760);
    expect(m.horizon_revenue).toBe(192000);
    expect(m.series).toHaveLength(24);
  });

  it("keeps revenue − costs equal to profit in every projected month", () => {
    for (const p of projectionSeries(base)) {
      expect(p.revenue - p.costs).toBeCloseTo(p.profit);
    }
  });

  it("accumulates profit into the cumulative column", () => {
    const series = projectionSeries(base);
    let sum = 0;
    for (const p of series) {
      sum += p.profit;
      expect(p.cumulative).toBeCloseTo(sum);
    }
  });

  it("compounds volume monthly and caps it at capacity", () => {
    const m = computeMetrics({ ...base, units_per_month: 100, growth_pct: 10, months: 3, capacity: 110 });
    expect(m.series[0].units).toBeCloseTo(100);
    expect(m.series[1].units).toBeCloseTo(110); // 110 exactly at capacity
    expect(m.series[2].units).toBeCloseTo(110); // capped, not 121
    const uncapped = computeMetrics({ ...base, units_per_month: 100, growth_pct: 10, months: 3, capacity: null });
    expect(uncapped.series[2].units).toBeCloseTo(121);
  });

  it("handles a negative contribution: breakeven unreachable, profit negative", () => {
    const m = computeMetrics({ ...base, variable_cost: 12 });
    expect(m.breakeven_units).toBeNull();
    expect(m.breakeven_ratio).toBeNull();
    expect(m.monthly_profit).toBeLessThan(0);
  });

  it("treats zero fixed costs as already at breakeven", () => {
    const m = computeMetrics({ ...base, fixed_costs: 0 });
    expect(m.breakeven_units).toBe(0);
    expect(m.monthly_profit).toBeCloseTo(800 * 5.8);
  });

  it("returns null payback and ROI when there is no investment", () => {
    const m = computeMetrics({ ...base, initial_investment: 0 });
    expect(m.payback_months).toBeNull();
    expect(m.roi_horizon).toBeNull();
  });

  it("reports null payback when the investment is not recovered within the horizon", () => {
    const m = computeMetrics({ ...base, initial_investment: 1_000_000 });
    expect(m.payback_months).toBeNull();
    expect(m.horizon_profit).toBeGreaterThan(0);
  });
});

describe("sensitivityGrid", () => {
  it("has 25 cells and the centre cell equals the first-month profit", () => {
    const grid = sensitivityGrid(base);
    expect(grid.deltas).toEqual([-20, -10, 0, 10, 20]);
    expect(grid.cells).toHaveLength(25);
    const centre = grid.cells[2 * 5 + 2];
    expect(centre.price_delta).toBe(0);
    expect(centre.units_delta).toBe(0);
    expect(centre.profit).toBeCloseTo(1740);
  });

  it("recomputes the unit economics for each price scenario", () => {
    const grid = sensitivityGrid(base);
    // Price +20%: 12 − 4 − 12×2% = 7.76 per unit → 800×7.76 − 2900
    const plus20 = grid.cells[4 * 5 + 2];
    expect(plus20.profit).toBeCloseTo(800 * 7.76 - 2900);
    // Demand −20%: 640 units × 5.8 − 2900
    const minus20 = grid.cells[2 * 5 + 0];
    expect(minus20.profit).toBeCloseTo(640 * 5.8 - 2900);
  });
});
