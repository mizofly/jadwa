/**
 * The JADWA feasibility engine.
 *
 * Receives: the business assumptions of one analysis (prices, costs, volumes).
 * Returns:  financial metrics, a monthly projection series and a sensitivity
 *           grid — all pure functions with no network or database access,
 *           which makes every number easy to unit-test.
 * Used by:  app/actions.ts (when saving an analysis), the results page,
 *           the PDF report and the tests.
 *
 * The model is deliberately small and explainable (unit economics):
 *
 *   unit contribution   = price − variable cost − price × fees %
 *   monthly profit      = units × unit contribution − fixed costs
 *   breakeven units     = fixed costs ÷ unit contribution     (if positive)
 *   payback month       = first month whose cumulative profit covers the
 *                         initial investment (volume grows monthly, capped
 *                         by capacity when provided)
 *
 * It is a decision-support tool, not an accounting system: taxes, payroll
 * nuance, inventory timing and cash-flow seasonality are out of scope — see
 * docs/engine.md and the limitations printed in every report.
 */

export interface AnalysisInputs {
  /** Selling price of one unit, in the project currency. Always > 0. */
  price: number;
  /** Variable cost of one unit (materials, packaging, platform fees are separate). */
  variable_cost: number;
  /** Fixed costs per month (rent, salaries, subscriptions). */
  fixed_costs: number;
  /** One-time starting investment (equipment, licenses, stock). */
  initial_investment: number;
  /** Expected sales in the first month, in units. */
  units_per_month: number;
  /** Expected monthly change in volume, in % (negative = shrinking demand). */
  growth_pct: number;
  /** Projection horizon in months (6–36). */
  months: number;
  /** Payment / platform fees as a % of price (0–30). */
  fees_pct: number;
  /** Maximum units per month the business can deliver, or null for unlimited. */
  capacity: number | null;
}

export interface MonthPoint {
  month: number;
  units: number;
  revenue: number;
  costs: number;
  profit: number;
  /** Cumulative profit from month 1 to this month. */
  cumulative: number;
}

export interface AnalysisMetrics {
  /** Price minus variable cost and fees — what one sale truly adds. */
  unit_contribution: number;
  /** Unit contribution ÷ price. How much of every riyal of sales is left. */
  contribution_ratio: number;
  /** Profit of the first month at the expected volume. */
  monthly_profit: number;
  /** First-month revenue at the expected volume. */
  monthly_revenue: number;
  /** Units per month needed to cover fixed costs, or null when impossible. */
  breakeven_units: number | null;
  /** Breakeven units ÷ expected units, or null when not computable. */
  breakeven_ratio: number | null;
  /** 1 − breakeven ratio: how far volume can fall before losses. */
  safety_margin: number | null;
  /** First month whose cumulative profit covers the investment, or null. */
  payback_months: number | null;
  /** Cumulative profit over the horizon ÷ investment, or null. */
  roi_horizon: number | null;
  /** Cumulative profit over the whole horizon. */
  horizon_profit: number;
  /** Total revenue over the whole horizon. */
  horizon_revenue: number;
  series: MonthPoint[];
}

/** Unit contribution: price minus variable cost and payment fees. */
export function unitContribution(inputs: AnalysisInputs): number {
  return inputs.price - inputs.variable_cost - inputs.price * (inputs.fees_pct / 100);
}

/**
 * Monthly projection. Volume compounds at growth_pct per month and is capped
 * by capacity. Costs include fixed costs plus the variable cost of every unit
 * (fees are already inside the unit contribution and shown inside costs too,
 * so revenue − costs always equals profit).
 */
export function projectionSeries(inputs: AnalysisInputs): MonthPoint[] {
  const uc = unitContribution(inputs);
  const g = inputs.growth_pct / 100;
  const series: MonthPoint[] = [];
  let cumulative = 0;
  for (let m = 1; m <= inputs.months; m++) {
    const grown = inputs.units_per_month * Math.pow(1 + g, m - 1);
    const units = inputs.capacity === null ? grown : Math.min(grown, inputs.capacity);
    const revenue = units * inputs.price;
    const costs = inputs.fixed_costs + units * (inputs.variable_cost + inputs.price * (inputs.fees_pct / 100));
    const profit = units * uc - inputs.fixed_costs;
    cumulative += profit;
    series.push({ month: m, units, revenue, costs, profit, cumulative });
  }
  return series;
}

/** All metrics for one analysis, from the formulas above. */
export function computeMetrics(inputs: AnalysisInputs): AnalysisMetrics {
  const uc = unitContribution(inputs);
  const series = projectionSeries(inputs);
  const last = series[series.length - 1];

  // Breakeven: with no fixed costs the business is already at breakeven at any
  // volume; with a non-positive contribution it can never be reached.
  const breakeven_units =
    inputs.fixed_costs === 0 ? (uc >= 0 ? 0 : null) : uc > 0 ? inputs.fixed_costs / uc : null;
  const breakeven_ratio =
    breakeven_units !== null && inputs.units_per_month > 0 ? breakeven_units / inputs.units_per_month : null;

  // Payback: the first month whose cumulative profit covers the investment.
  // With no investment there is nothing to recover (null), documented in the findings.
  let payback_months: number | null = null;
  if (inputs.initial_investment > 0) {
    const hit = series.find((p) => p.cumulative >= inputs.initial_investment);
    payback_months = hit ? hit.month : null;
  }

  return {
    unit_contribution: uc,
    contribution_ratio: inputs.price > 0 ? uc / inputs.price : 0,
    monthly_profit: inputs.units_per_month * uc - inputs.fixed_costs,
    monthly_revenue: inputs.units_per_month * inputs.price,
    breakeven_units,
    breakeven_ratio,
    safety_margin: breakeven_ratio === null ? null : 1 - breakeven_ratio,
    payback_months,
    roi_horizon: inputs.initial_investment > 0 ? last.cumulative / inputs.initial_investment : null,
    horizon_profit: last.cumulative,
    horizon_revenue: series.reduce((sum, p) => sum + p.revenue, 0),
    series,
  };
}

export interface SensitivityCell {
  price_delta: number;
  units_delta: number;
  /** First-month profit for this scenario. */
  profit: number;
}

/**
 * What-if grid: first-month profit when price moves ±10% / ±20% and volume
 * moves ±10% / ±20%. Rows follow price changes, columns volume changes —
 * a quick way to see whether the plan survives small shocks.
 */
export function sensitivityGrid(inputs: AnalysisInputs): { deltas: number[]; cells: SensitivityCell[] } {
  const deltas = [-20, -10, 0, 10, 20];
  const cells: SensitivityCell[] = [];
  for (const price_delta of deltas) {
    for (const units_delta of deltas) {
      const price = inputs.price * (1 + price_delta / 100);
      const uc = price - inputs.variable_cost - price * (inputs.fees_pct / 100);
      const units = inputs.units_per_month * (1 + units_delta / 100);
      cells.push({ price_delta, units_delta, profit: units * uc - inputs.fixed_costs });
    }
  }
  return { deltas, cells };
}
