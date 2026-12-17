"use client";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { loginAction, type LoginState } from "../actions";

const input = "mt-1.5 h-12 w-full rounded-xl border border-navy/15 bg-white px-3.5 text-navy outline-none focus:border-emerald focus:ring-2 focus:ring-emerald/20";
export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">Email<input name="email" type="email" required defaultValue={state.email} autoComplete="username" className={input} /></label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">Password<input name="password" type="password" required autoComplete="current-password" className={input} /></label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">Authenticator code <span className="normal-case tracking-normal text-navy/50">(if enabled)</span>
        <input name="totp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" autoFocus={state.needCode} className={input} /></label>
      {state.error && <p role="alert" className="rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-600">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full disabled:opacity-60">{pending && <Loader2 className="h-4 w-4 animate-spin" />}{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
