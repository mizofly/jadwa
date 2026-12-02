/**
 * Ready-made starting points for common small businesses. A template only
 * pre-fills the analysis form with realistic local numbers; every value stays
 * editable, and the engine always recomputes from what the user actually saved.
 * All templates must produce finite, computable metrics (unit-tested).
 */
import type { AnalysisInputs } from "./engine";

export type TemplateKey = "coffee_cart" | "home_bakery" | "online_store" | "cleaning" | "tutoring" | "photography";

export interface Template {
  key: TemplateKey;
  name: { ar: string; en: string };
  /** Short line under the name in the template picker. */
  hint: { ar: string; en: string };
  /** Icon shown on the landing template cards (one glyph, no image dependency). */
  emoji: string;
  /** Landing card photo (under public/, shipped with the app). Unit-tested to exist. */
  image: string;
  category: string;
  inputs: AnalysisInputs;
}

export const TEMPLATES: Template[] = [
  {
    key: "coffee_cart",
    name: { ar: "عربة قهوة", en: "Coffee cart" },
    hint: { ar: "قهوة مختصة في الفعاليات والتجمعات", en: "Specialty coffee at events and gatherings" },
    emoji: "☕",
    image: "/images/templates/coffee_cart.webp",
    category: "food",
    inputs: {
      price: 14,
      variable_cost: 5,
      fixed_costs: 3200,
      initial_investment: 28000,
      units_per_month: 640,
      growth_pct: 3,
      months: 24,
      fees_pct: 0,
      capacity: 900,
    },
  },
  {
    key: "home_bakery",
    name: { ar: "مخبز منزلي", en: "Home bakery" },
    hint: { ar: "كيك وحلويات بطلب مسبق عبر التواصل", en: "Cakes and desserts on pre-order via chat" },
    emoji: "🧁",
    image: "/images/templates/home_bakery.webp",
    category: "food",
    inputs: {
      price: 85,
      variable_cost: 34,
      fixed_costs: 900,
      initial_investment: 6500,
      units_per_month: 45,
      growth_pct: 4,
      months: 24,
      fees_pct: 0,
      capacity: 80,
    },
  },
  {
    key: "online_store",
    name: { ar: "متجر إلكتروني", en: "Online store" },
    hint: { ar: "منتجات عبر منصات التواصل والبيع", en: "Products sold through social and e-commerce platforms" },
    emoji: "🛒",
    image: "/images/templates/online_store.webp",
    category: "retail",
    inputs: {
      price: 120,
      variable_cost: 72,
      fixed_costs: 1500,
      initial_investment: 15000,
      units_per_month: 130,
      growth_pct: 5,
      months: 24,
      fees_pct: 8,
      capacity: 400,
    },
  },
  {
    key: "cleaning",
    name: { ar: "خدمات تنظيف", en: "Cleaning services" },
    hint: { ar: "مواعيد أسبوعية للمنازل والمكاتب", en: "Weekly home and office appointments" },
    emoji: "🧹",
    image: "/images/templates/cleaning.webp",
    category: "services",
    inputs: {
      price: 180,
      variable_cost: 35,
      fixed_costs: 2100,
      initial_investment: 12000,
      units_per_month: 55,
      growth_pct: 2,
      months: 24,
      fees_pct: 5,
      capacity: 110,
    },
  },
  {
    key: "tutoring",
    name: { ar: "دروس خصوصية", en: "Private tutoring" },
    hint: { ar: "حصص فردية أو مجموعات صغيرة عن بُعد", en: "One-to-one or small remote group sessions" },
    emoji: "📚",
    image: "/images/templates/tutoring.webp",
    category: "education",
    inputs: {
      price: 100,
      variable_cost: 8,
      fixed_costs: 350,
      initial_investment: 2500,
      units_per_month: 40,
      growth_pct: 2,
      months: 24,
      fees_pct: 6,
      capacity: 60,
    },
  },
  {
    key: "photography",
    name: { ar: "تصوير احترافي", en: "Photography" },
    hint: { ar: "جلسات ومناسبات في نهاية الأسبوع", en: "Sessions and weekend events" },
    emoji: "📷",
    image: "/images/templates/photography.webp",
    category: "services",
    inputs: {
      price: 900,
      variable_cost: 180,
      fixed_costs: 1300,
      initial_investment: 22000,
      units_per_month: 10,
      growth_pct: 3,
      months: 24,
      fees_pct: 4,
      capacity: 18,
    },
  },
];

/** Look up a template by key (used by the analysis form's pre-fill selector). */
export function templateByKey(key: string): Template | null {
  return TEMPLATES.find((t) => t.key === key) ?? null;
}
