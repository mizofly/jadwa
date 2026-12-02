"use server";
/**
 * Server Actions: every form in JADWA posts to one of these functions.
 * They run only on the server. Each one validates input with Zod and uses the
 * user's own Supabase session, so Row Level Security enforces data ownership
 * in the database as a second line of defence.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { analysisSchema, credentialsSchema, profileSchema, projectSchema, uuidSchema } from "@/lib/validation";
import { computeMetrics } from "@/lib/engine";
import { buildFindings } from "@/lib/findings";
import { feasibilityScore } from "@/lib/scoring";

export interface FormState {
  error?: string;
  message?: string;
}

// ---------- Authentication ----------

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = credentialsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  let result: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>;
  try {
    result = await supabase.auth.signInWithPassword(parsed.data);
  } catch {
    return { error: "خطأ في الاتصال بالخادم. حاول مرة أخرى." };
  }
  // Same message for unknown email and wrong password (no account enumeration).
  if (result.error) return { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" };
  redirect("/dashboard");
}

export async function signUp(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = credentialsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const admin = createAdminClient();

  // With the secret key, create the account already confirmed so no email is ever needed.
  if (admin) {
    try {
      const created = await admin.auth.admin.createUser({ ...parsed.data, email_confirm: true });
      if (created.error) return { error: created.error.message };
      const signedIn = await supabase.auth.signInWithPassword(parsed.data);
      if (signedIn.error) return { error: signedIn.error.message };
    } catch {
      return { error: "خطأ في الاتصال بالخادم. حاول مرة أخرى." };
    }
    redirect("/dashboard");
  }

  let result: Awaited<ReturnType<typeof supabase.auth.signUp>>;
  try {
    result = await supabase.auth.signUp(parsed.data);
  } catch {
    return { error: "خطأ في الاتصال بالخادم. حاول مرة أخرى." };
  }
  if (result.error) return { error: result.error.message };
  if (result.data.session) redirect("/dashboard"); // email confirmation disabled
  return { message: "check-email" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// ---------- Settings ----------

export async function setLanguage(form: FormData) {
  const lang = form.get("lang") === "en" ? "en" : "ar";
  (await cookies()).set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function updateProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) return { error: "تعذر حفظ الإعدادات" };
  (await cookies()).set("lang", parsed.data.preferred_language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
  return { message: "saved" };
}

// ---------- Projects ----------

export async function createProject(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = projectSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await supabase
    .from("projects")
    .insert({ user_id: user.id, name: parsed.data.name, category: parsed.data.category, currency: parsed.data.currency });
  if (error) return { error: error.code === "23505" ? "لديك مشروع بهذا الاسم بالفعل" : "تعذر حفظ المشروع" };
  revalidatePath("/projects");
  return { message: "saved" };
}

export async function deleteProject(form: FormData) {
  const { supabase, user } = await requireUser();
  const id = uuidSchema.safeParse(form.get("id"));
  // The user_id filter means another user's project id simply matches nothing.
  if (id.success) await supabase.from("projects").delete().eq("id", id.data).eq("user_id", user.id);
  revalidatePath("/projects");
  redirect("/projects");
}

// ---------- Analyses ----------

export async function runAnalysis(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const projectId = uuidSchema.safeParse(form.get("project_id"));
  if (!projectId.success) return { error: "مشروع غير صالح" };
  const parsed = analysisSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // Never trust the project id from the browser: load it with an ownership filter.
  const { data: project } = await supabase
    .from("projects")
    .select("id, currency")
    .eq("id", projectId.data)
    .eq("user_id", user.id)
    .single();
  if (!project) return { error: "المشروع غير موجود" };

  // Compute everything on the server; the browser only receives the result.
  const inputs = {
    price: parsed.data.price,
    variable_cost: parsed.data.variable_cost,
    fixed_costs: parsed.data.fixed_costs,
    initial_investment: parsed.data.initial_investment,
    units_per_month: parsed.data.units_per_month,
    growth_pct: parsed.data.growth_pct,
    months: parsed.data.months,
    fees_pct: parsed.data.fees_pct,
    capacity: parsed.data.capacity,
  };
  const metrics = computeMetrics(inputs);
  const findings = buildFindings(inputs, metrics, project.currency);
  const { score, grade } = feasibilityScore(findings);
  const issues = findings.filter((f) => f.status === "alert" || f.status === "watch").length;

  const { data: analysis, error } = await supabase
    .from("analyses")
    .insert({
      user_id: user.id,
      project_id: project.id,
      label: parsed.data.label?.trim() || null,
      inputs,
      metrics,
      findings,
      score,
      grade,
      issues,
    })
    .select("id")
    .single();
  if (error || !analysis) return { error: "تعذر حفظ التحليل" };

  revalidatePath(`/projects/${project.id}`);
  revalidatePath("/dashboard");
  redirect(`/analyses/${analysis.id}`);
}

export async function deleteAnalysis(form: FormData) {
  const { supabase, user } = await requireUser();
  const id = uuidSchema.safeParse(form.get("id"));
  const project = uuidSchema.safeParse(form.get("project_id"));
  if (id.success && project.success) {
    await supabase.from("analyses").delete().eq("id", id.data).eq("user_id", user.id);
  }
  revalidatePath(`/projects/${project.success ? project.data : ""}`);
  revalidatePath("/dashboard");
  redirect(project.success ? `/projects/${project.data}` : "/projects");
}
