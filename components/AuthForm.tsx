"use client";
/**
 * Login / registration form. Validation and authentication happen in the
 * signIn / signUp server actions; this component only renders fields and
 * shows the pending state and server messages.
 */
import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp } from "@/app/actions";
import { SubmitButton } from "./forms";

export default function AuthForm({
  mode,
  labels,
}: {
  mode: "login" | "register";
  labels: { email: string; password: string; title: string; submit: string; haveAccount: string; noAccount: string; checkEmail: string; register: string; login: string };
}) {
  const [state, formAction] = useActionState(mode === "login" ? signIn : signUp, {});
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="card">
        <h1 className="mb-6 text-xl font-bold text-deep">{labels.title}</h1>
        <form action={formAction} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">
              {labels.email}
            </label>
            <input id="email" name="email" type="email" autoComplete="email" required dir="ltr" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">
              {labels.password}
            </label>
            <input id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required dir="ltr" className="input" />
            <p className="hint" dir="ltr">
              8+ characters
            </p>
          </div>
          {state.error && (
            <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">
              {state.error}
            </p>
          )}
          {state.message === "check-email" && (
            <p role="status" className="rounded-lg border border-ok/40 bg-emerald-soft px-3 py-2 text-sm text-ok">
              {labels.checkEmail}
            </p>
          )}
          <SubmitButton className="btn w-full" pendingLabel="…">
            {labels.submit}
          </SubmitButton>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          {mode === "login" ? labels.noAccount : labels.haveAccount}{" "}
          <Link href={mode === "login" ? "/register" : "/login"} className="font-semibold text-emerald-strong hover:underline">
            {mode === "login" ? labels.register : labels.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
