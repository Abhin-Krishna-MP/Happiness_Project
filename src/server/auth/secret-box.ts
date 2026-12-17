import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Encrypts small secrets (2FA seeds) at rest with AES-256-GCM. Key: MFA_ENCRYPTION_KEY (any long random string).
 * Stored form: "enc:v1:<iv>.<tag>.<ciphertext>" (base64url). Values without the prefix are legacy plaintext and still open.
 * Without a key: dev/test store plaintext; production REFUSES to store a new secret rather than store it unprotected.
 */
const PREFIX = "enc:v1:";
const key = () => { const k = process.env.MFA_ENCRYPTION_KEY; return k && k.length >= 16 ? createHash("sha256").update(k).digest() : null; };

export function sealSecret(plain: string): string {
  const k = key();
  if (!k) { if (process.env.NODE_ENV === "production") throw new Error("MFA_ENCRYPTION_KEY is not set (min 16 chars); refusing to store a 2FA secret unencrypted."); return plain; }
  const iv = randomBytes(12); const c = createCipheriv("aes-256-gcm", k, iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return `${PREFIX}${iv.toString("base64url")}.${c.getAuthTag().toString("base64url")}.${ct.toString("base64url")}`;
}

export function openSecret(stored: string): string {
  if (!stored.startsWith(PREFIX)) return stored;
  const k = key(); if (!k) throw new Error("MFA_ENCRYPTION_KEY is required to read encrypted 2FA secrets.");
  const [iv, tag, ct] = stored.slice(PREFIX.length).split(".");
  const d = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64url")); d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64url")), d.final()]).toString("utf8");
}
export const isSealed = (s: string) => s.startsWith(PREFIX);
