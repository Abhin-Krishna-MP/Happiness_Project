/** Identify a file by its magic bytes — the browser-supplied type and extension are never trusted. SVG is deliberately unsupported (script risk). */
export type Sniffed = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
export const MAX_BYTES = 3 * 1024 * 1024;
export function sniff(b: Uint8Array): Sniffed | null {
  const at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && at(1, "PNG") && b[4] === 0x0d && b[5] === 0x0a) return "image/png";
  if (b.length > 12 && at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  if (b.length > 5 && at(0, "%PDF-")) return "application/pdf";
  return null;
}
