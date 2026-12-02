/**
 * The JADWA finding rules.
 *
 * Receives: the analysis inputs and the metrics computed by lib/engine.ts.
 * Returns:  a list of findings, each with a severity, the numbers that
 *           triggered it (evidence) and a practical recommendation. Texts are
 *           built in both Arabic and English so the database keeps one
 *           language-independent snapshot and the page simply picks a language
 *           (the PDF report prints the English side — see docs/decisions.md).
 * Used by:  app/actions.ts (before saving) and the results page.
 *
 * Rules mirror the graduation reference project's finding style: every finding
 * carries the evidence actually observed, and healthy checks are recorded as
 * "good" rather than hidden, so the report also shows what is already right.
 */
import type { AnalysisInputs, AnalysisMetrics } from "./engine";

export type Severity = "critical" | "high" | "medium" | "low" | "info";
/** alert = a real problem now · watch = a risk to keep an eye on · good = passed · note = context. */
export type FindingStatus = "alert" | "watch" | "good" | "note";

export interface Bilingual {
  ar: string;
  en: string;
}

export interface Finding {
  check_key: string;
  severity: Severity;
  status: FindingStatus;
  title: Bilingual;
  description: Bilingual;
  evidence: Bilingual;
  recommendation: Bilingual;
}

// Latin digits with thousands separators inside every language, like the UI itself.
const n = (x: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(x);
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const cur = (code: string) => (x: number) => `${code} ${n(x)}`;

/** All findings for one analysis, worst first. Pure function, unit-tested. */
export function buildFindings(inputs: AnalysisInputs, m: AnalysisMetrics, currency: string): Finding[] {
  const f = cur(currency);
  const out: Finding[] = [];
  const push = (x: Finding) => out.push(x);

  // 1. Price does not even cover the cost of one unit.
  if (m.unit_contribution <= 0) {
    push({
      check_key: "unit.negative_contribution",
      severity: "critical",
      status: "alert",
      title: { ar: "السعر لا يغطي كلفة الوحدة", en: "Price does not cover the unit cost" },
      description: {
        ar: `هامش المساهمة لكل وحدة سالب، أي أن كل عملية بيع تزيد خسارتك بدل أن تقللها. لا يوجد حجم مبيعات يستطيع إنقاذ هذا السعر.`,
        en: `The contribution per unit is negative: every sale deepens the loss instead of reducing it. No sales volume can rescue this price.`,
      },
      evidence: {
        ar: `السعر ${f(inputs.price)} − التكلفة المتغيرة ${f(inputs.variable_cost)} − رسوم ${pct(inputs.fees_pct / 100)} = هامش مساهمة ${f(m.unit_contribution)} للوحدة`,
        en: `Price ${f(inputs.price)} − variable cost ${f(inputs.variable_cost)} − fees ${pct(inputs.fees_pct / 100)} = contribution ${f(m.unit_contribution)} per unit`,
      },
      recommendation: {
        ar: `ارفع السعر فوق ${f(inputs.variable_cost + inputs.price * (inputs.fees_pct / 100))} على الأقل، أو خفّض الكلفة المتغيرة أو الرسوم قبل أي خطوة أخرى.`,
        en: `Raise the price above ${f(inputs.variable_cost + inputs.price * (inputs.fees_pct / 100))} at minimum, or reduce the variable cost or fees before anything else.`,
      },
    });
  }

  // 2. Breakeven needs more units than the business can physically deliver.
  if (inputs.capacity !== null && m.breakeven_units !== null && m.breakeven_units > inputs.capacity) {
    push({
      check_key: "breakeven.unreachable",
      severity: "high",
      status: "alert",
      title: { ar: "نقطة التعادل خارج الطاقة القصوى", en: "Breakeven exceeds maximum capacity" },
      description: {
        ar: `الوصول إلى التعادل يحتاج مبيعات شهرية أعلى من أقصى ما يستطيع مشروعك إنتاجه أو تقديمه، فالخسارة حتمية بهذه الأرقام.`,
        en: `Breaking even needs more monthly sales than your business can physically produce or serve, so losses are unavoidable with these numbers.`,
      },
      evidence: {
        ar: `مطلوب ${n(m.breakeven_units)} وحدة شهريًا للتعادل، بينما الطاقة القصوى ${n(inputs.capacity)} وحدة.`,
        en: `Breakeven needs ${n(m.breakeven_units)} units per month, but capacity is ${n(inputs.capacity)} units.`,
      },
      recommendation: {
        ar: `قلّل التكاليف الثابتة أو ارفع السعر لتخفيض نقطة التعادل، أو وسّع الطاقة الإنتاجية قبل الإطلاق.`,
        en: `Cut fixed costs or raise the price to lower the breakeven point, or expand capacity before launching.`,
      },
    });
  }

  // 3. Expected volume is below breakeven.
  if (m.monthly_profit < 0) {
    push({
      check_key: "profit.monthly_loss",
      severity: "high",
      status: "alert",
      title: { ar: "الخطة تبدأ بخسارة شهرية", en: "The plan starts with a monthly loss" },
      description: {
        ar: `المبيعات المتوقعة لا تغطي التكاليف الثابتة في الشهر الأول، والنمو الشهري وحده قد لا يعوّض الفرق بسرعة كافية.`,
        en: `Expected sales do not cover fixed costs in the first month, and monthly growth alone may not close the gap fast enough.`,
      },
      evidence: {
        ar: `ربح الشهر الأول ${f(m.monthly_profit)}؛ التعادل يحتاج ${m.breakeven_units === null ? "أكثر من ذلك" : `${n(m.breakeven_units)} وحدة`} شهريًا مقابل ${n(inputs.units_per_month)} متوقعة.`,
        en: `Month-1 profit is ${f(m.monthly_profit)}; breakeven needs ${m.breakeven_units === null ? "more than that" : `${n(m.breakeven_units)} units`} per month against ${n(inputs.units_per_month)} expected.`,
      },
      recommendation: {
        ar: `ارفع حجم المبيعات المتوقع بواقعية (تسويق، قنوات إضافية)، أو خفّض التكاليف الثابتة حتى تصبح نقطة التعادل في متناول الخطة.`,
        en: `Raise expected sales realistically (marketing, more channels) or cut fixed costs until breakeven is within reach of the plan.`,
      },
    });
  }

  // 4. Breakeven eats almost all expected volume.
  if (m.breakeven_ratio !== null && m.breakeven_ratio > 0.85 && m.monthly_profit >= 0) {
    push({
      check_key: "breakeven.tight",
      severity: "medium",
      status: "watch",
      title: { ar: "نقطة التعادل قريبة جدًا من المبيعات المتوقعة", en: "Breakeven is dangerously close to expected sales" },
      description: {
        ar: `معظم مبيعاتك المتوقعة تذهب لتغطية التكاليف، ويكفي انخفاض بسيط في الطلب ليدخل المشروع منطقة الخسارة.`,
        en: `Most expected sales go to covering costs; a small demand dip would push the project into a loss.`,
      },
      evidence: {
        ar: `التعادل عند ${pct(m.breakeven_ratio)} من المبيعات المتوقعة، وهامش الأمان ${pct(m.safety_margin ?? 0)} فقط.`,
        en: `Breakeven sits at ${pct(m.breakeven_ratio)} of expected sales, leaving a safety margin of only ${pct(m.safety_margin ?? 0)}.`,
      },
      recommendation: {
        ar: `استهدف هامش أمان 30% على الأقل: إمّا خفض التكاليف الثابتة أو رفع سعر أو حجم المبيعات.`,
        en: `Aim for a safety margin of at least 30%: lower fixed costs, or raise price or volume.`,
      },
    });
  }

  // 5. Thin contribution margin.
  if (m.unit_contribution > 0 && m.contribution_ratio < 0.2) {
    push({
      check_key: "margin.thin",
      severity: "medium",
      status: "watch",
      title: { ar: "هامش المساهمة ضئيل", en: "Contribution margin is thin" },
      description: {
        ar: `لا يتبقى من كل ريال مبيعات سوى نسبة صغيرة لتغطية التكاليف الثابتة وتكوين الربح، فأي ارتفاع بسيط في الكلفة يلغي الربحية.`,
        en: `Only a small share of every unit of revenue is left to cover fixed costs and build profit, so any small cost increase wipes out profitability.`,
      },
      evidence: {
        ar: `هامش المساهمة ${pct(m.contribution_ratio)} (${f(m.unit_contribution)} من كل ${f(inputs.price)}).`,
        en: `Contribution margin is ${pct(m.contribution_ratio)} (${f(m.unit_contribution)} out of ${f(inputs.price)}).`,
      },
      recommendation: {
        ar: `افحص أكبر بندين في الكلفة المتغيرة وحاول ضغطهما، أو راجع السعر مقارنة بالمنافسين.`,
        en: `Examine the two largest variable-cost items and squeeze them, or review the price against competitors.`,
      },
    });
  }

  // 6. Investment is not recovered within the horizon.
  if (inputs.initial_investment > 0 && (m.payback_months === null || m.payback_months > inputs.months)) {
    push({
      check_key: "payback.slow",
      severity: "medium",
      status: "watch",
      title: { ar: "رأس المال لا يسترد خلال أفق الخطة", en: "Investment is not recovered within the horizon" },
      description: {
        ar: `الأرباح المتراكمة خلال ${n(inputs.months)} شهرًا لا تكفي لاسترداد الاستثمار الأولي، وهذا يعني ضغطًا طويلًا على سيولتك.`,
        en: `Cumulative profit over ${n(inputs.months)} months does not cover the initial investment, meaning long pressure on your cash.`,
      },
      evidence: {
        ar: `الاستثمار ${f(inputs.initial_investment)} مقابل أرباح متراكمة ${f(m.horizon_profit)} خلال ${n(inputs.months)} شهرًا.`,
        en: `Investment ${f(inputs.initial_investment)} against cumulative profit ${f(m.horizon_profit)} over ${n(inputs.months)} months.`,
      },
      recommendation: {
        ar: `ابدأ بنطاق أصغر لتقليل الاستثمار، أو حسّن الهامش، أو اختر فترة أفق أطول عن قصد مع خطة تمويل تغطي الفترة.`,
        en: `Start smaller to cut the investment, improve the margin, or consciously choose a longer horizon with financing that covers it.`,
      },
    });
  }

  // 7. Suspiciously high margin — costs may be under-counted.
  if (m.contribution_ratio > 0.85) {
    push({
      check_key: "margin.very_high",
      severity: "low",
      status: "watch",
      title: { ar: "هامش مرتفع بشكل غير معتاد", en: "Unusually high margin" },
      description: {
        ar: `الهامش أعلى من المعتاد في أغلب المشاريع الصغيرة؛ غالبًا هناك تكاليف لم تُحتسب مثل التغليف أو النقل أو عمولات المنصات.`,
        en: `The margin is higher than most small businesses see; usually some cost is missing — packaging, delivery or platform commissions.`,
      },
      evidence: { ar: `هامش المساهمة ${pct(m.contribution_ratio)}.`, en: `Contribution margin is ${pct(m.contribution_ratio)}.` },
      recommendation: {
        ar: `راجع قائمة التكاليف المتغيرة بندًا بندًا قبل الاعتماد على هذه النتيجة.`,
        en: `Re-check the variable cost list item by item before trusting this result.`,
      },
    });
  }

  // 8–10. Assumption sanity checks.
  if (inputs.growth_pct > 15) {
    push({
      check_key: "growth.aggressive",
      severity: "low",
      status: "watch",
      title: { ar: "افتراض نمو متفائل", en: "Optimistic growth assumption" },
      description: {
        ar: `نموًا شهريًا مركبًا بهذه النسبة يعني تضاعف المبيعات خلال أقل من نصف سنة تقريبًا، وهو نادر الحدوث عمليًا.`,
        en: `Compounding at this rate roughly doubles sales within about half a year, which rarely happens in practice.`,
      },
      evidence: { ar: `النمو المفترض ${n(inputs.growth_pct)}% شهريًا.`, en: `Assumed growth is ${n(inputs.growth_pct)}% per month.` },
      recommendation: {
        ar: `اختبر الخطة بنمو أكثر تحفظًا (0–5%) لتعرف هل تصمد دون معجزة مبيعات.`,
        en: `Re-run the plan with more conservative growth (0–5%) to see if it survives without a sales miracle.`,
      },
    });
  }
  if (inputs.growth_pct < -5) {
    push({
      check_key: "growth.declining",
      severity: "low",
      status: "watch",
      title: { ar: "الخطة تفترض تراجع الطلب", en: "The plan assumes shrinking demand" },
      description: {
        ar: `المبيعات تنخفض كل شهر بهذا الافتراض؛ تأكد أن هذا انعكاس لطبيعة الموسم وليس مجرد تشاؤم في الإدخال.`,
        en: `Sales shrink every month under this assumption; make sure it reflects a real seasonal pattern rather than pessimistic input.`,
      },
      evidence: { ar: `التغير الشهري ${n(inputs.growth_pct)}%.`, en: `Monthly change is ${n(inputs.growth_pct)}%.` },
      recommendation: {
        ar: `خطط لتجديد المنتج أو التسويق لإيقاف التراجع، أو اقبل أفقًا قصيرًا وتوقف عند نقطة واضحة.`,
        en: `Plan product or marketing renewal to stop the decline, or accept a short horizon with a clear exit point.`,
      },
    });
  }
  if (inputs.fees_pct > 10) {
    push({
      check_key: "fees.high",
      severity: "low",
      status: "watch",
      title: { ar: "رسوم بيع مرتفعة", en: "High selling fees" },
      description: {
        ar: `منصات الدفع والتوصيل تستهلك جزءًا كبيرًا من سعر البيع قبل أن ترى أي ربح.`,
        en: `Payment and delivery platforms consume a large share of the price before you see any profit.`,
      },
      evidence: { ar: `الرسوم ${pct(inputs.fees_pct / 100)} من السعر.`, en: `Fees are ${pct(inputs.fees_pct / 100)} of the price.` },
      recommendation: {
        ar: `قارن المنصات، أو ارفع السعر قليلًا ليعكس الرسوم، أو وفّرها عبر البيع المباشر.`,
        en: `Compare platforms, let the price absorb the fees, or avoid them with direct sales.`,
      },
    });
  }

  // 11. Expected volume already at capacity.
  if (inputs.capacity !== null && inputs.units_per_month >= 0.9 * inputs.capacity) {
    push({
      check_key: "capacity.tight",
      severity: "low",
      status: "watch",
      title: { ar: "الخطة على حدود الطاقة", en: "The plan sits at the capacity limit" },
      description: {
        ar: `المبيعات المتوقعة قريبة من أقصى طاقتك، فأي طلب إضافي لن تستطيع تلبيته، وسيظهر النمو أضعف مما هو فعليًا.`,
        en: `Expected sales are close to your maximum, so extra demand cannot be served and real growth will look weaker than it is.`,
      },
      evidence: {
        ar: `المتوقع ${n(inputs.units_per_month)} وحدة مقابل طاقة ${n(inputs.capacity)} وحدة.`,
        en: `Expected ${n(inputs.units_per_month)} units against a capacity of ${n(inputs.capacity)}.`,
      },
      recommendation: {
        ar: `احسب خطة توسعة الطاقة (أدوات، تعاونون، وقت إضافي) وكلفته، أو اجعل الأفق قصيرًا ومحدودًا.`,
        en: `Cost out a capacity expansion (tools, helpers, extra hours) or keep the horizon short and limited.`,
      },
    });
  }

  // 12. Very small scale.
  if (m.monthly_revenue < 500) {
    push({
      check_key: "scale.tiny",
      severity: "info",
      status: "note",
      title: { ar: "حجم صغير جدًا", en: "Very small scale" },
      description: {
        ar: `إيراد شهري بهذا الحجم يصعب معه تغطية أي تكاليف ثابتة أو وقت ملموس؛ الأرقام صحيحة لكن أثرها محدود.`,
        en: `Monthly revenue at this size can hardly cover fixed costs or meaningful time; the maths is right but the impact is tiny.`,
      },
      evidence: { ar: `الإيراد الشهري المتوقع ${f(m.monthly_revenue)}.`, en: `Expected monthly revenue is ${f(m.monthly_revenue)}.` },
      recommendation: {
        ar: `فكّر في رفع الحجم أو دمج الفكرة مع منتجات مكملة قبل اعتمادها كمصدر دخل.`,
        en: `Consider scaling up or pairing the idea with complementary products before relying on it as income.`,
      },
    });
  }

  // 13–15. What is already right.
  if (m.contribution_ratio >= 0.4 && m.monthly_profit > 0) {
    push({
      check_key: "margin.healthy",
      severity: "info",
      status: "good",
      title: { ar: "هامش مساهمة صحي", en: "Healthy contribution margin" },
      description: {
        ar: `نسبة جيدة من كل عملية بيع تظل معك لتغطية الثوابت وبناء الربح، وهذا يعطي مساحة للتحرك عند أي صدمة أسعار.`,
        en: `A good share of every sale stays with you to cover fixed costs and build profit, leaving room to absorb price shocks.`,
      },
      evidence: { ar: `هامش المساهمة ${pct(m.contribution_ratio)}.`, en: `Contribution margin is ${pct(m.contribution_ratio)}.` },
      recommendation: { ar: "حافظ على هذا الهامش وراقب تكاليف المواد دوريًا.", en: "Keep this margin and watch material costs regularly." },
    });
  }
  if (m.safety_margin !== null && m.safety_margin >= 0.35 && m.monthly_profit > 0) {
    push({
      check_key: "breakeven.comfortable",
      severity: "info",
      status: "good",
      title: { ar: "هامش أمان مريح", en: "Comfortable safety margin" },
      description: {
        ar: `المبيعات يمكن أن تنخفض كثيرًا قبل أن تدخل منطقة الخسارة، وهذه مرونة مهمة لمشروع صغير في سنته الأولى.`,
        en: `Sales can fall a long way before losses begin — important flexibility for a small project in its first year.`,
      },
      evidence: { ar: `هامش الأمان ${pct(m.safety_margin)}.`, en: `Safety margin is ${pct(m.safety_margin)}.` },
      recommendation: { ar: "راقب الطلب شهريًا وأعد التحليل عند أي تغيير كبير.", en: "Track demand monthly and re-run the analysis after any big change." },
    });
  }
  if (m.payback_months !== null && m.payback_months <= 12) {
    push({
      check_key: "payback.fast",
      severity: "info",
      status: "good",
      title: { ar: "استرداد سريع لرأس المال", en: "Fast payback" },
      description: {
        ar: `الأرباح المتراكمة تسترد الاستثمار الأولي خلال أقل من سنة، وهذا يقلل فترة التعرض للمخاطرة.`,
        en: `Cumulative profit recovers the initial investment in under a year, shortening your exposure to risk.`,
      },
      evidence: { ar: `الاسترداد خلال ${n(m.payback_months)} شهرًا.`, en: `Payback in ${n(m.payback_months)} months.` },
      recommendation: { ar: "لا تعِد بإنفاق الأرباح مبكرًا؛ ابنِ احتياطيًا نقديًا أولًا.", en: "Do not spend the profits early; build a cash buffer first." },
    });
  }

  return out;
}
