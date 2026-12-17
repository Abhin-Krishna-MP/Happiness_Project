/** Client-safe Indian mobile number normaliser (mirrors server/validation.ts). */
export function normalisePhone(raw: string): string | null {
  const d = raw.replace(/[\s\-().]/g, "");
  const m = d.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return m ? `+91${m[1]}` : null;
}
