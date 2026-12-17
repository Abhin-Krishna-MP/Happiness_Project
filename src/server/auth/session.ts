import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { can, isStaff, type Permission } from "@/lib/permissions";
import { SESSION_HOURS, validateToken } from "./core";

export const COOKIE = "hp_admin";

export async function setSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: expiresAt, maxAge: SESSION_HOURS * 3600 });
}
export async function clearSessionCookie() { (await cookies()).set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 }); }

/** Resolved once per request. Always hits the DB — cookie presence alone is never trusted. */
export const currentUser = cache(async () => validateToken((await cookies()).get(COOKIE)?.value));

export async function requireUser() {
  const s = await currentUser();
  if (!s) redirect("/admin/login");
  return s.user;
}

/** Page guard: staff only, with permission. Drivers are sent to their own interface. */
export async function requirePermission(p: Permission) {
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/driver");
  if (!can(user.role, p)) redirect("/admin/forbidden");
  return user;
}

/** Server-action guard: throws (and audits) instead of redirecting, so a forged call can never proceed. */
export async function authorize(p: Permission) {
  const s = await currentUser();
  if (!s) throw new Error("Not signed in");
  if (!can(s.user.role, p)) {
    await db().auditLog.create({ data: { actorId: s.user.id, action: "auth.forbidden", entityType: "Permission", entityId: p } }).catch(() => {});
    throw new Error("You don't have permission to do that");
  }
  return s.user;
}

export async function requestMeta() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown", userAgent: h.get("user-agent") ?? undefined };
}
