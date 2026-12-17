"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { login, revokeToken } from "@/server/auth/core";
import { clearSessionCookie, COOKIE, requestMeta, setSessionCookie } from "@/server/auth/session";
import { rateLimit } from "@/server/rate-limit";
import { cookies } from "next/headers";
import { can, isStaff } from "@/lib/permissions";
import { db } from "@/server/db";

export interface LoginState { error?: string; needCode?: boolean; email?: string }
const Form = z.object({ email: z.string().email().max(160), password: z.string().min(1).max(200), totp: z.string().max(10).optional() });

export async function loginAction(_: LoginState, fd: FormData): Promise<LoginState> {
  const parsed = Form.safeParse({ email: fd.get("email"), password: fd.get("password"), totp: fd.get("totp") || undefined });
  if (!parsed.success) return { error: "Enter your email and password.", email: String(fd.get("email") ?? "") };
  const meta = await requestMeta();
  const email = parsed.data.email;
  const fail = (s: LoginState): LoginState => ({ ...s, email });
  // Per-IP and per-account throttles on top of the DB lockout.
  if (!rateLimit(`login-ip:${meta.ip}`, 20, 10 * 60_000).ok || !rateLimit(`login-acct:${parsed.data.email.toLowerCase()}`, 10, 10 * 60_000).ok) return fail({ error: "Too many attempts. Please wait a few minutes." });

  const r = await login({ ...parsed.data, ...meta });
  if (!r.ok) {
    if (r.reason === "locked") return fail({ error: "This account is temporarily locked. Try again in 15 minutes." });
    if (r.reason === "mfa_required") return fail({ error: "Enter the 6-digit code from your authenticator app.", needCode: true });
    if (r.reason === "mfa_invalid") return fail({ error: "That code didn't work. Please try again.", needCode: true });
    if (r.reason === "disabled") return fail({ error: "This account is disabled. Contact the owner." });
    return fail({ error: "Incorrect email or password." });
  }
  await setSessionCookie(r.token, r.expiresAt);
  const user = await db().adminUser.findUniqueOrThrow({ where: { id: r.userId } });
  redirect(isStaff(user.role) && can(user.role, "dashboard.view") ? "/admin" : "/driver");
}

export async function logoutAction() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) await revokeToken(token);
  await clearSessionCookie();
  redirect("/admin/login");
}
