import { redirect } from "next/navigation";
import { getDict } from "@/lib/i18n";
import { supabaseConfigured } from "@/lib/supabase/server";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "تسجيل الدخول" };

export default async function LoginPage() {
  const { t } = await getDict();
  // With no backend configured there is nothing to log in to; show the setup notice.
  if (!supabaseConfigured) redirect("/setup");
  return (
    <AuthForm
      mode="login"
      labels={{
        email: t.auth.email,
        password: t.auth.password,
        title: t.auth.loginTitle,
        submit: t.auth.submitLogin,
        haveAccount: t.auth.haveAccount,
        noAccount: t.auth.noAccount,
        checkEmail: t.auth.checkEmail,
        register: t.nav.register,
        login: t.nav.login,
      }}
    />
  );
}
