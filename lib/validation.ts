/**
 * Shared input validation (Zod). Used by server actions so that every value
 * coming from a browser form is checked on the server before it reaches the
 * engine or the database. Arabic messages are returned straight to the forms.
 */
import { z } from "zod";

export const CATEGORIES = ["food", "retail", "services", "education", "crafts", "tech", "other"] as const;
export const CURRENCIES = ["SAR", "USD", "EGP"] as const;

export const categoryLabel = (category: string, lang: "ar" | "en"): string => {
  const labels: Record<string, { ar: string; en: string }> = {
    food: { ar: "أغذية", en: "Food" },
    retail: { ar: "تجارة", en: "Retail" },
    services: { ar: "خدمات", en: "Services" },
    education: { ar: "تعليم", en: "Education" },
    crafts: { ar: "حِرف", en: "Crafts" },
    tech: { ar: "تقنية", en: "Tech" },
    other: { ar: "أخرى", en: "Other" },
  };
  return labels[category]?.[lang] ?? labels.other[lang];
};

export const credentialsSchema = z.object({
  email: z.string().trim().email("أدخل بريدًا إلكترونيًا صحيحًا"),
  password: z.string().min(8, "كلمة المرور 8 أحرف على الأقل").max(72),
});

export const profileSchema = z.object({
  display_name: z.string().trim().min(1, "الاسم مطلوب").max(60, "الاسم طويل جدًا"),
  preferred_language: z.enum(["ar", "en"]),
});

export const projectSchema = z.object({
  name: z.string().trim().min(1, "اسم المشروع مطلوب").max(80, "الاسم طويل جدًا"),
  category: z.enum(CATEGORIES, { message: "اختر تصنيفًا صحيحًا" }),
  currency: z.enum(CURRENCIES, { message: "اختر عملة صحيحة" }),
});

/** Every numeric bound is generous on purpose: the engine must never see NaN or Infinity. */
const money = (label: string) =>
  z.coerce
    .number({ message: `${label}: أدخل رقمًا صحيحًا` })
    .finite(`${label}: الرقم غير صالح`)
    .min(0, `${label}: لا يمكن أن يكون سالبًا`)
    .max(10_000_000, `${label}: القيمة كبيرة جدًا`);

export const analysisSchema = z.object({
  label: z.string().trim().max(60, "التسمية طويلة جدًا").optional(),
  price: money("السعر").refine((v) => v > 0, "السعر يجب أن يكون أكبر من صفر"),
  variable_cost: money("التكلفة المتغيرة"),
  fixed_costs: money("التكاليف الثابتة"),
  initial_investment: money("الاستثمار الأولي"),
  units_per_month: money("المبيعات المتوقعة"),
  growth_pct: z.coerce
    .number({ message: "النمو: أدخل رقمًا صحيحًا" })
    .finite("النمو: الرقم غير صالح")
    .min(-50, "النمو الشهري بين -50% و 50%")
    .max(50, "النمو الشهري بين -50% و 50%"),
  months: z.coerce
    .number({ message: "الأفق الزمني: أدخل رقمًا صحيحًا" })
    .int("الأفق الزمني بالأشهر الصحيحة")
    .min(6, "الأفق الزمني 6 أشهر على الأقل")
    .max(36, "الأفق الزمني 36 شهرًا كحد أقصى"),
  fees_pct: z.coerce
    .number({ message: "الرسوم: أدخل رقمًا صحيحًا" })
    .finite("الرسوم: الرقم غير صالح")
    .min(0, "الرسوم لا يمكن أن تكون سالبة")
    .max(30, "الرسوم حتى 30% كحد أقصى"),
  capacity: z
    .union([z.string(), z.number(), z.null()])
    .transform((v) => (v === null || v === "" || v === undefined ? null : Number(v)))
    .refine((v) => v === null || (Number.isFinite(v) && v > 0 && v <= 1_000_000), "الطاقة القصوى قيمة غير صالحة"),
});

export const uuidSchema = z.string().uuid();

/** The validated shape saved with an analysis (after Zod transforms). */
export type AnalysisPayload = z.infer<typeof analysisSchema>;
