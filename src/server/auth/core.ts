import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { TOTP, Secret } from "otpauth";
import { db, nullOrMissing } from "@/server/db";

export const SESSION_HOURS = 12;
export const MAX_FAILED = 5;
export const LOCK_MINUTES = 15;
const ARGON = { algorithm: 2 as const, memoryCost: 19456, timeCost: 2, parallelism: 1 }; // argon2id, OWASP minimum

export const hashPassword = (pw: string) => hash(pw, ARGON);
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

/** Valid hash used to burn equal time when the email does not exist (no user-enumeration timing leak). */
let dummy: Promise<string> | undefined;
const dummyHash = () => (dummy ??= hashPassword("not-a-real-password"));

export function passwordProblem(pw: string): string | null {
  if (pw.length < 12) return "Use at least 12 characters.";
  if (pw.length > 200) return "Password is too long.";
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) return "Include upper-case, lower-case and a number.";
  return null;
}

const totp = (secret: string, label: string) => new TOTP({ issuer: "Happiness Projects", label, algorithm: "SHA1", digits: 6, period: 30, secret: Secret.fromBase32(secret) });
import { openSecret } from "./secret-box";
export const newMfaSecret = () => new Secret({ size: 20 }).base32;
export const mfaUri = (secret: string, email: string) => totp(secret, email).toString();
export const verifyTotp = (secret: string, code: string, email = "user") => /^\d{6}$/.test(code) && totp(secret, email).validate({ token: code, window: 1 }) !== null;

export type LoginResult =
  | { ok: true; token: string; expiresAt: Date; userId: string }
  | { ok: false; reason: "invalid" | "locked" | "mfa_required" | "mfa_invalid" | "disabled" };

/**
 * Verifies credentials. Generic "invalid" for unknown user / wrong password so the response never reveals which.
 * 5 failed attempts lock the account for 15 minutes (persisted in the DB, so it holds across server instances).
 */
export async function login(input: { email: string; password: string; totp?: string; ip?: string; userAgent?: string }, now = new Date()): Promise<LoginResult> {
  const prisma = db();
  const email = input.email.trim().toLowerCase();
  const user = await prisma.adminUser.findFirst({ where: { email, ...nullOrMissing("deletedAt") } });
  const audit = (action: string, id: string, meta?: object) => prisma.auditLog.create({ data: { actorId: user?.id ?? null, action, entityType: "AdminUser", entityId: id, meta: { ip: input.ip, ...meta } } }).catch(() => {});

  if (!user) { await verify(await dummyHash(), input.password).catch(() => false); return { ok: false, reason: "invalid" }; }
  if (user.lockedUntil && user.lockedUntil > now) { await audit("auth.login_blocked_locked", user.id); return { ok: false, reason: "locked" }; }

  const passwordOk = await verify(user.passwordHash, input.password).catch(() => false);
  if (!passwordOk) {
    const failed = user.failedLogins + 1;
    const lock = failed >= MAX_FAILED;
    await prisma.adminUser.update({ where: { id: user.id }, data: { failedLogins: lock ? 0 : failed, lockedUntil: lock ? new Date(now.getTime() + LOCK_MINUTES * 60_000) : null } });
    await audit(lock ? "auth.locked" : "auth.login_failed", user.id, { failed });
    return { ok: false, reason: lock ? "locked" : "invalid" };
  }
  if (!user.active) { await audit("auth.login_disabled", user.id); return { ok: false, reason: "disabled" }; }

  if (user.mfaEnabled && user.mfaSecret) {
    if (!input.totp) return { ok: false, reason: "mfa_required" };
    if (!verifyTotp(openSecret(user.mfaSecret), input.totp.trim(), user.email)) { await audit("auth.mfa_failed", user.id); return { ok: false, reason: "mfa_invalid" }; }
  }

  const token = newToken();
  const expiresAt = new Date(now.getTime() + SESSION_HOURS * 3_600_000);
  await prisma.$transaction([
    prisma.adminUser.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: now } }),
    prisma.adminSession.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt, ip: input.ip, userAgent: input.userAgent?.slice(0, 200) } }),
    prisma.auditLog.create({ data: { actorId: user.id, action: "auth.login", entityType: "AdminUser", entityId: user.id, meta: { ip: input.ip } } }),
  ]);
  return { ok: true, token, expiresAt, userId: user.id };
}

/** Resolve a cookie token to a live session + active user, or null. Expired/revoked/disabled all return null. */
export async function validateToken(token: string | undefined, now = new Date()) {
  if (!token || token.length < 20 || token.length > 200) return null;
  const s = await db().adminSession.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!s || s.expiresAt <= now || !s.user.active || s.user.deletedAt) return null;
  return { sessionId: s.id, user: { id: s.user.id, email: s.user.email, name: s.user.name, role: s.user.role, mfaEnabled: s.user.mfaEnabled } };
}

export const revokeToken = (token: string) => db().adminSession.deleteMany({ where: { tokenHash: sha256(token) } });
export const revokeAllSessions = (userId: string) => db().adminSession.deleteMany({ where: { userId } });
export const purgeExpiredSessions = () => db().adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });

export async function createAdminUser(i: { email: string; name: string; password: string; role: "OWNER" | "MANAGER" | "BOOKING_STAFF" | "FLEET_MANAGER" | "EVENT_MANAGER" | "DRIVER" }) {
  const problem = passwordProblem(i.password);
  if (problem) throw new Error(problem);
  return db().adminUser.create({ data: { email: i.email.trim().toLowerCase(), name: i.name, role: i.role, passwordHash: await hashPassword(i.password) } });
}
