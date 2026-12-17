import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { TOTP, Secret } from "otpauth";

const URL_ = process.env.DATABASE_URL_TEST;
process.env.DATABASE_URL = URL_ ?? "";
const d = URL_ ? describe : describe.skip;
const PW = "Correct-Horse-9battery";

d("authentication (integration)", () => {
  let A: typeof import("../src/server/auth/core");
  let db: typeof import("../src/server/db").db;
  beforeEach(async () => {
    A = await import("../src/server/auth/core"); ({ db } = await import("../src/server/db"));
    await db().adminSession.deleteMany();
    await db().adminUser.deleteMany();
    await db().auditLog.deleteMany();
    await A.createAdminUser({ email: "Owner@Example.com", name: "Owner", password: PW, role: "OWNER" });
  });
  afterAll(async () => { if (URL_) await db().$disconnect(); });

  it("stores an argon2id hash, never the password", async () => {
    const u = await db().adminUser.findFirstOrThrow();
    expect(u.passwordHash).toMatch(/^\$argon2id\$/); expect(u.passwordHash).not.toContain(PW); expect(u.email).toBe("owner@example.com");
  });
  it("rejects weak passwords when creating users", async () => {
    await expect(A.createAdminUser({ email: "w@x.co", name: "W", password: "short", role: "DRIVER" })).rejects.toThrow(/12 characters/);
    await expect(A.createAdminUser({ email: "w@x.co", name: "W", password: "alllowercaseletters", role: "DRIVER" })).rejects.toThrow(/upper-case/);
  });
  it("logs in (case-insensitive email) and stores only a HASH of the session token", async () => {
    const r = await A.login({ email: " OWNER@example.com ", password: PW });
    expect(r.ok).toBe(true); if (!r.ok) return;
    const s = await db().adminSession.findFirstOrThrow();
    expect(s.tokenHash).toBe(A.sha256(r.token)); expect(s.tokenHash).not.toBe(r.token);
    expect((await A.validateToken(r.token))?.user.role).toBe("OWNER");
  });
  it("gives the same generic answer for wrong password and unknown user", async () => {
    expect(await A.login({ email: "owner@example.com", password: "wrong" })).toEqual({ ok: false, reason: "invalid" });
    expect(await A.login({ email: "nobody@example.com", password: PW })).toEqual({ ok: false, reason: "invalid" });
  });
  it("locks the account after 5 failures — even the correct password is then refused", async () => {
    for (let i = 0; i < 4; i++) expect((await A.login({ email: "owner@example.com", password: "bad" + i })).ok).toBe(false);
    expect(await A.login({ email: "owner@example.com", password: "bad5" })).toEqual({ ok: false, reason: "locked" });
    expect(await A.login({ email: "owner@example.com", password: PW })).toEqual({ ok: false, reason: "locked" });
    // after the lock window passes, the correct password works again
    const later = new Date(Date.now() + (A.LOCK_MINUTES + 1) * 60_000);
    expect((await A.login({ email: "owner@example.com", password: PW }, later)).ok).toBe(true);
  });
  it("a successful login resets the failure counter", async () => {
    await A.login({ email: "owner@example.com", password: "bad" }); await A.login({ email: "owner@example.com", password: "bad" });
    await A.login({ email: "owner@example.com", password: PW });
    expect((await db().adminUser.findFirstOrThrow()).failedLogins).toBe(0);
  });
  it("expires sessions and revokes them on logout", async () => {
    const r = await A.login({ email: "owner@example.com", password: PW }); if (!r.ok) throw new Error();
    expect(await A.validateToken(r.token, new Date(Date.now() + (A.SESSION_HOURS + 1) * 3_600_000))).toBeNull();
    expect(await A.validateToken(r.token)).not.toBeNull();
    await A.revokeToken(r.token); expect(await A.validateToken(r.token)).toBeNull();
  });
  it("rejects forged/garbage tokens", async () => { for (const t of [undefined, "", "abc", "x".repeat(43), "a".repeat(500)]) expect(await A.validateToken(t)).toBeNull(); });
  it("a disabled user's existing session stops working immediately", async () => {
    const r = await A.login({ email: "owner@example.com", password: PW }); if (!r.ok) throw new Error();
    await db().adminUser.updateMany({ data: { active: false } }); expect(await A.validateToken(r.token)).toBeNull();
    expect(await A.login({ email: "owner@example.com", password: PW })).toEqual({ ok: false, reason: "disabled" });
  });
  it("requires a valid TOTP code once MFA is enabled", async () => {
    const secret = A.newMfaSecret();
    await db().adminUser.updateMany({ data: { mfaSecret: secret, mfaEnabled: true } });
    expect(await A.login({ email: "owner@example.com", password: PW })).toEqual({ ok: false, reason: "mfa_required" });
    expect(await A.login({ email: "owner@example.com", password: PW, totp: "000000" })).toEqual({ ok: false, reason: "mfa_invalid" });
    const code = new TOTP({ algorithm: "SHA1", digits: 6, period: 30, secret: Secret.fromBase32(secret) }).generate();
    expect((await A.login({ email: "owner@example.com", password: PW, totp: code })).ok).toBe(true);
  });
  it("writes audit entries for failures and successes without recording passwords", async () => {
    await A.login({ email: "owner@example.com", password: "nope" }); await A.login({ email: "owner@example.com", password: PW });
    const logs = await db().auditLog.findMany(); expect(logs.map((l) => l.action).sort()).toEqual(["auth.login", "auth.login_failed"]);
    expect(JSON.stringify(logs)).not.toContain(PW); expect(JSON.stringify(logs)).not.toContain("nope");
  });
});
