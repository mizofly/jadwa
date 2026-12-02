import { redirect } from "next/navigation";
import { getDict } from "@/lib/i18n";
import { getOptionalUser, supabaseConfigured } from "@/lib/supabase/server";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "إنشاء حساب" };

export default async function RegisterPage() {
  const { t } = await getDict();
  if (!supabaseConfigured) redirect("/setup");
  // Already signed in: never show the register form again, go straight to the app.
  if (await getOptionalUser()) redirect("/dashboard");
  return (
    <AuthForm
      mode="register"
      labels={{
        email: t.auth.email,
        password: t.auth.password,
        title: t.auth.registerTitle,
        submit: t.auth.submitRegister,
        haveAccount: t.auth.haveAccount,
        noAccount: t.auth.noAccount,
        checkEmail: t.auth.checkEmail,
        register: t.nav.register,
        login: t.nav.login,
      }}
    />
  );
}
