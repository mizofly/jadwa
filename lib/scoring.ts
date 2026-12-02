/**
 * The JADWA feasibility score.
 *
 * Rule: start at 100 and subtract points for every warning finding by severity.
 * The score reflects only the checks JADWA performs on the numbers given — a
 * high score does not guarantee the business will succeed, exactly as a clean
 * security report does not prove a website is secure.
 */
import type { Finding, Severity } from "./findings";

// Re-exported for convenience: pages import severity types together with the score.
export type { Severity } from "./findings";

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];

const PENALTY: Record<Severity, number> = { critical: 35, high: 20, medium: 10, low: 4, info: 0 };

export interface Scored {
  score: number;
  grade: string;
  /** "ar" and "en" risk labels, e.g. "خطر تعثّر منخفض" / "Low failure risk". */
  label: { ar: string; en: string };
}

/** Score and grade for one analysis from its findings. */
export function feasibilityScore(findings: Finding[]): Scored {
  let score = 100;
  for (const f of findings) if (f.status !== "good") score -= PENALTY[f.severity];
  return gradeFor(Math.max(0, score));
}

/** Grade and risk label for any 0–100 score (also used for dashboard averages). */
export function gradeFor(score: number): Scored {
  if (score >= 90) return { score, grade: "A", label: { ar: "خطر تعثّر منخفض", en: "Low failure risk" } };
  if (score >= 80) return { score, grade: "B", label: { ar: "مستقر مع نقاط انتباه", en: "Stable with cautions" } };
  if (score >= 65) return { score, grade: "C", label: { ar: "هامش أمان محدود", en: "Limited safety margin" } };
  if (score >= 50) return { score, grade: "D", label: { ar: "خطر تعثّر مرتفع", en: "High failure risk" } };
  return { score, grade: "F", label: { ar: "غير مجدٍ بالأرقام الحالية", en: "Not viable as entered" } };
}
