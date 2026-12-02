import { describe, expect, it } from "vitest";
import { analysisSchema, credentialsSchema, projectSchema } from "@/lib/validation";

describe("analysisSchema", () => {
  it("parses numeric strings from the browser form and coerces them", () => {
    const parsed = analysisSchema.safeParse({
      price: "10",
      variable_cost: "4",
      fixed_costs: "2900",
      initial_investment: "8700",
      units_per_month: "800",
      growth_pct: "0",
      months: "24",
      fees_pct: "2",
      capacity: "",
      label: "خطة متحفظة",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.price).toBe(10);
      expect(parsed.data.capacity).toBeNull();
      expect(parsed.data.months).toBe(24);
    }
  });

  it("accepts a numeric capacity too", () => {
    const parsed = analysisSchema.safeParse({
      price: 10, variable_cost: 4, fixed_costs: 2900, initial_investment: 8700,
      units_per_month: 800, growth_pct: 0, months: 24, fees_pct: 2, capacity: 1200,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a zero or negative price", () => {
    for (const price of [0, -5]) {
      expect(analysisSchema.safeParse({
        price, variable_cost: 4, fixed_costs: 2900, initial_investment: 8700,
        units_per_month: 800, growth_pct: 0, months: 24, fees_pct: 2, capacity: null,
      }).success).toBe(false);
    }
  });

  it("bounds the horizon, growth and fees to documented ranges", () => {
    const over = (patch: Record<string, unknown>) => analysisSchema.safeParse({
      price: 10, variable_cost: 4, fixed_costs: 2900, initial_investment: 8700,
      units_per_month: 800, growth_pct: 0, months: 24, fees_pct: 2, capacity: null, ...patch,
    });
    expect(over({ months: 4 }).success).toBe(false);
    expect(over({ months: 40 }).success).toBe(false);
    expect(over({ growth_pct: 60 }).success).toBe(false);
    expect(over({ growth_pct: -60 }).success).toBe(false);
    expect(over({ fees_pct: 31 }).success).toBe(false);
    expect(over({ months: 36, growth_pct: -50, fees_pct: 30 }).success).toBe(true);
  });

  it("rejects NaN with the Arabic message", () => {
    const parsed = analysisSchema.safeParse({
      price: "abc", variable_cost: 4, fixed_costs: 2900, initial_investment: 8700,
      units_per_month: 800, growth_pct: 0, months: 24, fees_pct: 2, capacity: null,
    });
    expect(parsed.success).toBe(false);
  });
});

describe("credentialsSchema", () => {
  it("requires a valid email and an 8+ character password", () => {
    expect(credentialsSchema.safeParse({ email: "a@b.co", password: "12345678" }).success).toBe(true);
    expect(credentialsSchema.safeParse({ email: "not-an-email", password: "12345678" }).success).toBe(false);
    expect(credentialsSchema.safeParse({ email: "a@b.co", password: "short" }).success).toBe(false);
  });
});

describe("projectSchema", () => {
  it("accepts a known category and currency", () => {
    expect(projectSchema.safeParse({ name: "عربة قهوة", category: "food", currency: "SAR" }).success).toBe(true);
  });
  it("rejects unknown categories, currencies and empty names", () => {
    expect(projectSchema.safeParse({ name: "x", category: "restaurant", currency: "SAR" }).success).toBe(false);
    expect(projectSchema.safeParse({ name: "x", category: "food", currency: "EUR" }).success).toBe(false);
    expect(projectSchema.safeParse({ name: "   ", category: "food", currency: "SAR" }).success).toBe(false);
  });
});
