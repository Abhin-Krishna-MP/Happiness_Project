import { describe, it, expect, afterEach } from "vitest";
import { sealSecret, openSecret, isSealed } from "@/server/auth/secret-box";

const env = process.env as Record<string, string | undefined>;
afterEach(() => { delete env.MFA_ENCRYPTION_KEY; env.NODE_ENV = "test"; });
describe("2FA secret encryption", () => {
  it("round-trips, is randomised, and hides the plaintext", () => {
    env.MFA_ENCRYPTION_KEY = "a-long-random-test-key-1234";
    const a = sealSecret("JBSWY3DPEHPK3PXP"), b = sealSecret("JBSWY3DPEHPK3PXP");
    expect(isSealed(a)).toBe(true); expect(a).not.toContain("JBSWY3DP"); expect(a).not.toBe(b); expect(openSecret(a)).toBe("JBSWY3DPEHPK3PXP");
  });
  it("rejects tampering and the wrong key", () => {
    env.MFA_ENCRYPTION_KEY = "a-long-random-test-key-1234"; const s = sealSecret("SECRET12");
    const t = s.slice(0, -2) + (s.endsWith("AA") ? "BB" : "AA"); expect(() => openSecret(t)).toThrow();
    env.MFA_ENCRYPTION_KEY = "a-different-key-0987654321"; expect(() => openSecret(s)).toThrow();
  });
  it("still opens legacy plaintext; production refuses to store unencrypted", () => {
    expect(openSecret("PLAINTEXT")).toBe("PLAINTEXT"); expect(sealSecret("X")).toBe("X");
    env.NODE_ENV = "production"; expect(() => sealSecret("X")).toThrow(/MFA_ENCRYPTION_KEY/);
  });
});
