/**
 * Number formatting for the UI. Latin digits with Arabic locale (like the
 * dates in lib/i18n.ts) so numbers stay readable and copyable in both
 * languages. Currency is formatted per project (SAR / USD / EGP).
 */
import type { Lang } from "./i18n";

const locale = (lang: Lang) => (lang === "ar" ? "ar-SA-u-nu-latn" : "en-GB");

/** 1234.5 → "1,234.5" in both languages. */
export function formatNumber(value: number, lang: Lang, maximumFractionDigits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(locale(lang), { maximumFractionDigits }).format(value);
}

/** 0.375 → "37.5%". */
export function formatPercent(value: number | null, lang: Lang): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(locale(lang), { style: "percent", maximumFractionDigits: 1 }).format(value);
}

/** Money with the project currency; 2 decimals only when needed. */
export function formatMoney(value: number | null, currency: string, lang: Lang): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const formatted = new Intl.NumberFormat(locale(lang), { maximumFractionDigits: Math.abs(value) < 100 ? 2 : 0 }).format(value);
  return currency === "SAR" ? (lang === "ar" ? `${formatted} ر.س` : `SAR ${formatted}`) : `${currency} ${formatted}`;
}

/** Units: whole numbers with a unit word in the page language. */
export function formatUnits(value: number | null, lang: Lang): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const formatted = new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 1 }).format(value);
  return lang === "ar" ? `${formatted} وحدة` : `${formatted} units`;
}

/** Months: "5 أشهر" / "5 months". */
export function formatMonths(value: number | null, lang: Lang): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return lang === "ar" ? `${new Intl.NumberFormat(locale(lang)).format(value)} شهرًا` : `${value} months`;
}

/** Ratio (×): "4.8×". */
export function formatRatio(value: number | null, lang: Lang): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 2 }).format(value)}×`;
}
