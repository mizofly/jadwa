/**
 * Simple English/Arabic translations. The chosen language is stored in a "lang"
 * cookie (Arabic by default); Arabic switches the page to right-to-left (dir="rtl").
 * Finding texts are generated bilingual by lib/findings.ts; the PDF report
 * prints the English side (pdf-lib standard fonts are Latin-only — see
 * docs/decisions.md).
 */
import { cookies } from "next/headers";

const en = {
  appName: "JADWA",
  tagline: "Feasibility analysis for small businesses, in numbers",
  nav: { home: "Home", features: "Features", how: "How it works", about: "About", start: "Start now", dashboard: "Dashboard", projects: "Projects", settings: "Settings", help: "Help", login: "Log in", register: "Register", logout: "Log out", menu: "Menu", themeToggle: "Toggle dark mode" },
  home: {
    eyebrow: "Decisions backed by numbers",
    title1: "Know your numbers",
    title2: "before you spend a single riyal",
    intro: "JADWA turns your business assumptions into clear numbers: breakeven point, payback period, profit horizon, and a prioritized list of risks with evidence and recommendations.",
    ctaPrimary: "Analyze your idea",
    ctaSecondary: "See how JADWA works",
    heroImageAlt: "Emerald night gradient with a rising gold-touched chart line",
    capabilities: [
      ["Real feasibility engine", "Breakeven, contribution margin, payback and 24-month projections computed from your own assumptions."],
      ["Findings with evidence", "Every alert shows the exact numbers that triggered it, plus a practical recommendation."],
      ["Sensitivity testing", "See whether the plan survives when price or demand moves ±10% or ±20%."],
      ["Reports and comparison", "Download a PDF report and compare analyses of the same idea over time."],
    ],
    previewEyebrow: "Product preview",
    previewTitle: "Your decision, organized and clear",
    previewText: "The results page starts with a feasibility score, then the KPIs, then every finding ordered by severity.",
    sampleBadge: "Demonstration data — not a saved analysis",
    previewKpis: [["Breakeven", "500 units/month"], ["Monthly profit", "SAR 1,740"], ["Payback", "5 months"], ["Contribution", "SAR 5.80 / unit"]],
    previewFindings: "Key metrics",
    chartTitle: "Revenue vs costs — 24 months",
    chartRevenue: "Cumulative revenue",
    chartCosts: "Cumulative costs (incl. investment)",
    chartBreakeven: "Break-even",
    tryTemplate: "Try this template",
    templatesEyebrow: "Start faster",
    templatesTitle: "Six ready templates",
    templatesText: "Pick a template, adjust the numbers to your case, and run the analysis. Every value stays editable.",
    howEyebrow: "From idea to decision",
    howTitle: "How does JADWA work?",
    steps: [
      ["Create your project", "Save your business idea with its category and currency."],
      ["Enter your assumptions", "Price, variable cost, fixed costs, investment, expected volume and growth."],
      ["Read the findings", "A 0–100 feasibility score, KPIs, a projection chart and alerts with evidence."],
      ["Act and compare", "Fix the biggest alert, re-run the analysis and compare both runs side by side."],
    ],
    aboutTitle: "About JADWA",
    aboutText: "JADWA is a Computer-Program Diploma graduation project. It supports small and home businesses with simple, explainable financial analysis; it is not accounting software, and a high score does not guarantee success.",
    finalTitle: "Test your idea before you pay for it",
    finalText: "Create an account, save your project, and get your first evidence-based feasibility report.",
  },
  auth: { email: "Email", password: "Password", loginTitle: "Log in to JADWA", registerTitle: "Create your account", submitLogin: "Log in", submitRegister: "Create account", haveAccount: "Already have an account?", noAccount: "No account yet?", checkEmail: "Account created. Check your email to confirm it, then log in." },
  dashboard: { title: "Dashboard", projects: "Projects", analyses: "Analyses", avgScore: "Average score (latest per project)", openAlerts: "Open alerts", trend: "Score of recent analyses", recent: "Recent analyses", none: "No analyses yet. Save a project and run your first analysis.", bestTitle: "Best idea by score", noScore: "—" },
  projects: { title: "Projects", add: "New project", name: "Project name", category: "Category", currency: "Currency", save: "Save", create: "Create project", none: "No projects yet.", analyses: "analyses", lastScore: "Latest score", open: "Open", delete: "Delete", deleteNote: "Deleting a project also deletes its analyses.", created: "Created" },
  project: { newAnalysis: "New analysis", history: "Analysis history", compare: "Compare runs", compareEmpty: "Run at least one analysis to see its results here.", metricsTitle: "Key metrics by run", chartTitle: "Cumulative profit projection", sensitivityTitle: "Sensitivity: monthly profit if price or demand shifts", sensitivityHint: "Rows: price change · Columns: demand change", templatePick: "Start from a template", templateNone: "No template (enter values myself)", run: "Run analysis", runHint: "The engine computes every number from these assumptions; nothing is sent anywhere else.", perUnit: "/ unit", perMonth: "/ month", months: "months", label: "Run label (optional)", labelHint: "e.g. Conservative plan", assumptions: "Assumptions" },
  analysis: { title: "Analysis results", score: "Feasibility score", scoreCaption: "Reflects only the checks JADWA runs on your numbers. A high score does not guarantee success.", kpis: "Key metrics", breakeven: "Breakeven point", breakevenHint: "units / month to cover fixed costs", monthlyProfit: "First-month profit", payback: "Payback period", paybackHint: "months to recover the investment", contribution: "Unit contribution", contributionHint: "left from every sale after costs and fees", roi: "Horizon ROI", roiHint: "cumulative profit ÷ investment", safety: "Safety margin", safetyHint: "how far demand can fall before losses", findings: "Findings", findingsSummary: "{alerts} alert(s), {watches} to watch and {goods} healthy checks.", good: "Healthy", alert: "Alert", watch: "Watch", note: "Note", report: "Download PDF report", back: "Back to project", inputsTitle: "Assumptions used", evidence: "Evidence", recommendation: "Recommendation", month: "Month", units: "Units", revenue: "Revenue", costs: "Costs", profit: "Profit", cumulative: "Cumulative", series: "Monthly projection", noBreakeven: "Not reachable with these numbers" },
  settings: { title: "Account settings", subtitle: "Your display name and interface language.", displayName: "Display name", language: "Preferred language", save: "Save settings" },
  help: { title: "How JADWA scores your plan", intro: "The engine is deliberately small and explainable: five formulas, fifteen rules, one score. This page shows exactly what happens to your numbers.", formulasTitle: "The five formulas", formulas: [["Unit contribution", "price − variable cost − price × fees %"], ["Monthly profit", "units × unit contribution − fixed costs"], ["Breakeven units", "fixed costs ÷ unit contribution"], ["Payback month", "first month whose cumulative profit covers the investment"], ["Feasibility score", "100 − penalties for each warning finding by severity"]], rulesTitle: "The scoring rules", rulesText: "The score starts at 100 and subtracts 35 for a critical finding, 20 for high, 10 for medium and 4 for low. Healthy checks subtract nothing. Grades: A 90+, B 80+, C 65+, D 50+, F below 50.", limitsTitle: "What JADWA does not do", limits: ["It does not model taxes, payroll nuance, inventory timing or seasonality curves.", "It does not predict demand: your volume assumption is yours, the engine only shows its consequences.", "Results are snapshots: re-run the analysis whenever a number changes.", "A high score means the entered plan is coherent — not that the market will buy it."], faqTitle: "Frequently asked questions", faq: [["Is my data private?", "Every row in the database is protected by Row Level Security: you can only read and write your own projects and analyses."], ["Which currency can I use?", "Each project picks its currency at creation: SAR, USD or EGP; every page and report formats numbers with it."], ["Can I trust a grade A?", "It means the entered numbers are internally healthy. Re-run the plan with conservative demand before committing money."]] },
  fields: { price: "Selling price", variable_cost: "Variable cost per unit", fixed_costs: "Fixed costs per month", initial_investment: "Initial investment", units_per_month: "Expected monthly sales (units)", growth_pct: "Monthly demand change %", months: "Horizon (months)", fees_pct: "Selling fees % of price", capacity: "Monthly capacity (optional)" },
  ui: { saving: "Saving…", running: "Analyzing…", signingIn: "Signing in…", saved: "Saved.", loading: "Loading…", backToProjects: "Back to projects", emptyProjectsTitle: "No projects yet", emptyProjectsText: "Create your first business idea to start analyzing it.", emptyDashTitle: "Your dashboard is empty", emptyDashText: "Save a project and run an analysis to see statistics and scores here.", setupTitle: "Setup required", setupText: "This deployment has no Supabase project connected yet, so accounts cannot be used. See README.md for the three environment variables.", better: "better", worse: "worse" },
  severity: { critical: "Critical", high: "High", medium: "Medium", low: "Low", info: "Informational" },
  status: { alert: "Alert", watch: "Watch", good: "Healthy", note: "Note" },
  gradeLabels: { A: "Excellent", B: "Good", C: "Fair", D: "Weak", F: "Not viable" },
  footer: "JADWA — Computer-Program Diploma graduation project. Decision support for small businesses; not financial advice.",
};

type Dict = typeof en;

const ar: Dict = {
  appName: "جَدوى",
  tagline: "تحليل جدوى المشاريع الصغيرة بالأرقام",
  nav: { home: "الرئيسية", features: "المميزات", how: "كيف يعمل", about: "من نحن", start: "ابدأ الآن", dashboard: "لوحة التحكم", projects: "المشاريع", settings: "الإعدادات", help: "المساعدة", login: "تسجيل الدخول", register: "إنشاء حساب", logout: "تسجيل الخروج", menu: "القائمة", themeToggle: "تبديل الوضع الليلي" },
  home: {
    eyebrow: "قرارات مدعومة بالأرقام",
    title1: "اعرف أرقامك",
    title2: "قبل أن تدفع ريالًا واحدًا",
    intro: "تحوّل جَدوى افتراضات مشروعك إلى أرقام واضحة: نقطة التعادل، فترة استرداد رأس المال، أفق الأرباح، وقائمة مخاطر مرتبة بالأولوية مع الدليل والتوصية.",
    ctaPrimary: "حلّل فكرتك",
    ctaSecondary: "اكتشف كيف تعمل جَدوى",
    heroImageAlt: "تدرّج ليلي زمرديّ يتخلله خط بياني صاعد بلمسات ذهبية",
    capabilities: [
      ["محرك جدوى حقيقي", "نقطة التعادل وهامش المساهمة والاسترداد وإسقاط 24 شهرًا محسوبة من افتراضاتك أنت."],
      ["نتائج بأدلة رقمية", "كل تنبيه يعرض الأرقام التي أطلقته بالضبط مع توصية عملية قابلة للتنفيذ."],
      ["اختبار الحساسية", "اعرف هل تصمد الخطة إذا تحرك السعر أو الطلب بنسبة ±10% أو ±20%."],
      ["تقارير ومقارنة", "نزّل تقرير PDF وقارن تحليلات الفكرة نفسها عبر الزمن."],
    ],
    previewEyebrow: "معاينة المنصة",
    previewTitle: "قرارك منظّم وواضح",
    previewText: "تبدأ صفحة النتائج بدرجة الجدوى، ثم المؤشرات، ثم كل نتيجة مرتبة حسب الخطورة.",
    sampleBadge: "بيانات توضيحية — ليست تحليلًا محفوظًا",
    previewKpis: [["نقطة التعادل", "500 وحدة/شهر"], ["ربح شهري", "1,740 ر.س"], ["استرداد رأس المال", "5 أشهر"], ["هامش المساهمة", "5.80 ر.س / وحدة"]],
    previewFindings: "المؤشرات الرئيسية",
    chartTitle: "الإيرادات مقابل التكاليف — 24 شهرًا",
    chartRevenue: "الإيرادات المتراكمة",
    chartCosts: "التكاليف المتراكمة (مع الاستثمار)",
    chartBreakeven: "نقطة التعادل",
    tryTemplate: "جرّب هذا القالب",
    templatesEyebrow: "بداية أسرع",
    templatesTitle: "ستة قوالب جاهزة",
    templatesText: "اختر قالبًا وعدّل الأرقام على حالتك ثم شغّل التحليل. كل قيمة قابلة للتعديل.",
    howEyebrow: "من الفكرة إلى القرار",
    howTitle: "كيف تعمل جَدوى؟",
    steps: [
      ["أنشئ مشروعك", "احفظ فكرة مشروعك مع تصنيفه وعملته."],
      ["أدخل افتراضاتك", "السعر والتكلفة المتغيرة والثابتة والاستثمار والمبيعات المتوقعة والنمو."],
      ["اقرأ النتائج", "درجة جدوى من 100 ومؤشرات وإسقاط شهري وتنبيهات بأدلتها."],
      ["تعامل وقارن", "عالج أهم تنبيه وأعد التحليل وقارن النسختين جنبًا إلى جنب."],
    ],
    aboutTitle: "من نحن",
    aboutText: "جَدوى مشروع تخرج لدبلوم برنامج الحاسب يدعم أصحاب المشاريع الصغيرة والمنزلية بتحليل مالي بسيط وقابل للشرح؛ وليست برنامج محاسبة، والدرجة العالية لا تضمن النجاح.",
    finalTitle: "اختبر فكرتك قبل أن تدفع ثمنها",
    finalText: "أنشئ حسابًا واحفظ مشروعك واحصل على أول تقرير جدوى مبني على أرقامك.",
  },
  auth: { email: "البريد الإلكتروني", password: "كلمة المرور", loginTitle: "تسجيل الدخول إلى جَدوى", registerTitle: "إنشاء حساب", submitLogin: "دخول", submitRegister: "إنشاء الحساب", haveAccount: "لديك حساب؟", noAccount: "ليس لديك حساب؟", checkEmail: "تم إنشاء الحساب. أكّد بريدك الإلكتروني ثم سجّل الدخول." },
  dashboard: { title: "لوحة التحكم", projects: "المشاريع", analyses: "التحليلات", avgScore: "متوسط الدرجة (الأحدث لكل مشروع)", openAlerts: "تنبيهات مفتوحة", trend: "درجة التحليلات الأخيرة", recent: "أحدث التحليلات", none: "لا توجد تحليلات بعد. أنشئ مشروعًا وشغّل أول تحليل.", bestTitle: "أفضل فكرة بالدرجة", noScore: "—" },
  projects: { title: "المشاريع", add: "مشروع جديد", name: "اسم المشروع", category: "التصنيف", currency: "العملة", save: "حفظ", create: "إنشاء المشروع", none: "لا توجد مشاريع بعد.", analyses: "تحليل", lastScore: "آخر درجة", open: "فتح", delete: "حذف", deleteNote: "حذف المشروع يحذف تحليلاته أيضًا.", created: "تاريخ الإنشاء" },
  project: { newAnalysis: "تحليل جديد", history: "سجل التحليلات", compare: "قارن النسخ", compareEmpty: "شغّل تحليلًا واحدًا على الأقل لتظهر نتائجه هنا.", metricsTitle: "المؤشرات الرئيسية حسب النسخة", chartTitle: "إسقاط الأرباح المتراكمة", sensitivityTitle: "الحساسية: ربح الشهر الأول عند تحرك السعر أو الطلب", sensitivityHint: "الصفوف: تغير السعر · الأعمدة: تغير الطلب", templatePick: "ابدأ من قالب", templateNone: "بدون قالب (أدخل القيم بنفسي)", run: "تشغيل التحليل", runHint: "المحرك يحسب كل رقم من هذه الافتراضات؛ لا شيء يُرسل خارج المنصة.", perUnit: "/ وحدة", perMonth: "/ شهر", months: "شهر", label: "تسمية النسخة (اختياري)", labelHint: "مثال: خطة متحفظة", assumptions: "الافتراضات" },
  analysis: { title: "نتائج التحليل", score: "درجة الجدوى", scoreCaption: "محسوبة من فحوصات جَدوى على أرقامك فقط. الدرجة العالية لا تضمن النجاح.", kpis: "المؤشرات الرئيسية", breakeven: "نقطة التعادل", breakevenHint: "وحدة شهريًا لتغطية الثوابت", monthlyProfit: "ربح الشهر الأول", payback: "فترة الاسترداد", paybackHint: "شهرًا لاسترداد الاستثمار", contribution: "هامش المساهمة", contributionHint: "المتبقي من كل عملية بيع بعد الكلفة والرسوم", roi: "العائد على الأفق", roiHint: "الأرباح المتراكمة ÷ الاستثمار", safety: "هامش الأمان", safetyHint: "كم يمكن أن ينخفض الطلب قبل الخسارة", findings: "النتائج", findingsSummary: "{alerts} تنبيه و{watches} نقطة انتباه و{goods} فحص سليم.", good: "سليم", alert: "تنبيه", watch: "انتباه", note: "معلومة", report: "تنزيل تقرير PDF", back: "العودة إلى المشروع", inputsTitle: "الافتراضات المستخدمة", evidence: "الدليل", recommendation: "التوصية", month: "الشهر", units: "الوحدات", revenue: "الإيراد", costs: "التكاليف", profit: "الربح", cumulative: "التراكمي", series: "الإسقاط الشهري", noBreakeven: "غير قابلة للوصول بهذه الأرقام" },
  settings: { title: "إعدادات الحساب", subtitle: "اسمك الظاهر ولغة الواجهة.", displayName: "الاسم الظاهر", language: "اللغة المفضلة", save: "حفظ الإعدادات" },
  help: { title: "كيف تحسب جَدوى خطتك", intro: "المحرك صغير ومفهوم بالتصميم: خمس معادلات وخمس عشرة قاعدة ودرجة واحدة. هذه الصفحة تعرض بالضبط ما يحدث لأرقامك.", formulasTitle: "المعادلات الخمس", formulas: [["هامش المساهمة", "السعر − التكلفة المتغيرة − السعر × نسبة الرسوم"], ["الربح الشهري", "الوحدات × هامش المساهمة − التكاليف الثابتة"], ["وحدات التعادل", "التكاليف الثابتة ÷ هامش المساهمة"], ["شهر الاسترداد", "أول شهر تغطي فيه الأرباح المتراكمة الاستثمار الأولي"], ["درجة الجدوى", "100 − خصومات النتائج التحذيرية حسب الخطورة"]], rulesTitle: "قواعد الدرجة", rulesText: "تبدأ الدرجة من 100 ويُخصم 35 لكل نتيجة حرجة، و20 للعالية، و10 للمتوسطة، و4 للمنخفضة. الفحوص السليمة لا تخصم شيئًا. التقديرات: A من 90، B من 80، C من 65، D من 50، F أقل من 50.", limitsTitle: "ما لا تفعله جَدوى", limits: ["لا تحسب الضرائب ولا تعقيدات الرواتب ولا توقيت المخزون ولا مواسم الطلب.", "لا تتنبأ بالطلب: افتراض المبيعات افتراضك أنت، والمحرك يُظهر نتائجه فقط.", "النتائج لقطة زمنية: أعد التحليل عند تغيّر أي رقم.", "الدرجة العالية تعني اتساق الأرقام المدخلة — لا تعني أن السوق سيشتري."], faqTitle: "أسئلة شائعة", faq: [["هل بياناتي خاصة؟", "كل صف في قاعدة البيانات محمي بسياسة Row Level Security: لا تقرأ ولا تكتب إلا مشاريعك وتحليلاتك أنت."], ["أي عملة يمكنني استخدامها؟", "يختار كل مشروع عملته عند الإنشاء: ريال سعودي أو دولار أو جنيه مصري، وتُنسق كل صفحة وتقرير الأرقام بها."], ["هل أثق بتقدير A؟", "يعني أن الأرقام المدخلة سليمة داخليًا. أعد التحليل بطلب متحفظ قبل الالتزام بمال حقيقي."]] },
  fields: { price: "سعر البيع", variable_cost: "التكلفة المتغيرة للوحدة", fixed_costs: "التكاليف الثابتة شهريًا", initial_investment: "الاستثمار الأولي", units_per_month: "المبيعات الشهرية المتوقعة (وحدة)", growth_pct: "تغير الطلب الشهري %", months: "الأفق الزمني (شهر)", fees_pct: "رسوم البيع % من السعر", capacity: "الطاقة الشهرية القصوى (اختياري)" },
  ui: { saving: "جارٍ الحفظ…", running: "جارٍ التحليل…", signingIn: "جارٍ الدخول…", saved: "تم الحفظ.", loading: "جارٍ التحميل…", backToProjects: "العودة إلى المشاريع", emptyProjectsTitle: "لا توجد مشاريع بعد", emptyProjectsText: "أنشئ أول فكرة مشروع لتبدأ تحليلها.", emptyDashTitle: "لوحة التحكم فارغة", emptyDashText: "أنشئ مشروعًا وشغّل تحليلًا لتظهر هنا الإحصائيات والدرجات.", setupTitle: "الإعداد غير مكتمل", setupText: "لا يوجد مشروع Supabase مرتبط بهذا النشر بعد، فلا يمكن استخدام الحسابات. راجع README.md لمتغيرات البيئة الثلاثة.", better: "أفضل", worse: "أسوأ" },
  severity: { critical: "حرجة", high: "عالية", medium: "متوسطة", low: "منخفضة", info: "معلوماتية" },
  status: { alert: "تنبيه", watch: "انتباه", good: "سليم", note: "معلومة" },
  gradeLabels: { A: "ممتاز", B: "جيد", C: "مقبول", D: "ضعيف", F: "غير مجدٍ" },
  footer: "جَدوى — مشروع تخرج دبلوم برنامج الحاسب. أداة دعم قرار للمشاريع الصغيرة وليست مشورة مالية.",
};

export type Lang = "en" | "ar";

/**
 * Formats a database timestamp for display. Pages render on the server, whose
 * clock is UTC, so the time zone is set explicitly to Saudi Arabia (Asia/Riyadh)
 * and Gregorian dates with Latin digits are used in both languages.
 */
export function formatDateTime(iso: string, lang: Lang): string {
  const locale = lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

/** Date only (for tables and run labels). */
export function formatDate(iso: string, lang: Lang): string {
  const locale = lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Riyadh", dateStyle: "medium" }).format(new Date(iso));
}

export async function getDict(): Promise<{ lang: Lang; t: Dict }> {
  // Arabic is the default; English only when the visitor chose it.
  const lang = (await cookies()).get("lang")?.value === "en" ? "en" : "ar";
  return { lang, t: lang === "ar" ? ar : en };
}
