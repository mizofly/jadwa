import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { TEMPLATES, templateByKey } from "@/lib/templates";
import { computeMetrics } from "@/lib/engine";
import { buildFindings } from "@/lib/findings";
import { feasibilityScore } from "@/lib/scoring";

describe("TEMPLATES", () => {
  it("provides the six documented starting points", () => {
    expect(TEMPLATES.map((t) => t.key)).toEqual(["coffee_cart", "home_bakery", "online_store", "cleaning", "tutoring", "photography"]);
  });

  it("looks templates up by key", () => {
    expect(templateByKey("coffee_cart")?.name.ar).toBe("عربة قهوة");
    expect(templateByKey("nope")).toBeNull();
  });

  it("ships a landing photo for every template, and the file really exists", () => {
    for (const t of TEMPLATES) {
      expect(t.image).toMatch(new RegExp(`^/images/templates/${t.key}\\.webp$`));
      expect(fs.existsSync(path.join(process.cwd(), "public", t.image))).toBe(true);
    }
  });

  it("fills every analysis field with in-range values", () => {
    for (const t of TEMPLATES) {
      expect(t.inputs.price).toBeGreaterThan(0);
      expect(t.inputs.variable_cost).toBeGreaterThanOrEqual(0);
      expect(t.inputs.months).toBeGreaterThanOrEqual(6);
      expect(t.inputs.months).toBeLessThanOrEqual(36);
      expect(t.inputs.capacity === null || t.inputs.capacity > 0).toBe(true);
    }
  });

  it("gives every template a landing icon and a category badge", () => {
    for (const t of TEMPLATES) {
      expect(t.emoji).toMatch(/\p{Extended_Pictographic}/u);
      expect(t.category.trim().length).toBeGreaterThan(0);
    }
  });

  it("produces computable, finite metrics for every template", () => {
    for (const t of TEMPLATES) {
      const m = computeMetrics(t.inputs);
      expect(Number.isFinite(m.monthly_profit)).toBe(true);
      expect(Number.isFinite(m.horizon_profit)).toBe(true);
      expect(m.series).toHaveLength(t.inputs.months);
      // Fees share is never negative and volume never exceeds capacity.
      for (const p of m.series) {
        expect(p.units).toBeLessThanOrEqual((t.inputs.capacity ?? Infinity) + 1e-9);
        expect(p.revenue).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("scores every template within 0-100 and yields findings", () => {
    for (const t of TEMPLATES) {
      const findings = buildFindings(t.inputs, computeMetrics(t.inputs), "SAR");
      const { score } = feasibilityScore(findings);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
      expect(findings.length).toBeGreaterThan(0);
    }
  });
});
