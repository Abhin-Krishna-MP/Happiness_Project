import { describe, it, expect } from "vitest";
import { sniff, MAX_BYTES } from "@/lib/file-sniff";

const b = (...x: number[]) => new Uint8Array([...x, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
describe("file sniffing", () => {
  it("recognises real formats by their bytes", () => {
    expect(sniff(b(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg"); expect(sniff(b(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniff(new Uint8Array([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBPVP8 ")]))).toBe("image/webp"); expect(sniff(new Uint8Array(Buffer.from("%PDF-1.7\n....")))).toBe("application/pdf");
  });
  it("rejects SVG, HTML, scripts, executables, empty and disguised files", () => {
    for (const s of ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "<html><script>alert(1)</script>", "#!/bin/sh\nrm -rf /", "MZ\u0090\u0000\u0003"]) expect(sniff(new Uint8Array(Buffer.from(s)))).toBeNull();
    expect(sniff(new Uint8Array())).toBeNull(); expect(sniff(new Uint8Array([0xff, 0xd8]))).toBeNull(); // too short to be a real image
  });
  it("max size is 3 MB", () => { expect(MAX_BYTES).toBe(3145728); });
});
