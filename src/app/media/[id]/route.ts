import { NextResponse } from "next/server";
import { can } from "@/lib/permissions";
import { currentUser } from "@/server/auth/session";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";
/** Website images (public=true) are world-readable and cacheable. Documents need a signed-in role with driver-document access. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const m = await db().mediaFile.findUnique({ where: { id } });
  if (!m) return new NextResponse("Not found", { status: 404 });
  if (!m.public) {
    const s = await currentUser(); if (!s) return new NextResponse("Sign in required", { status: 401 });
    if (!can(s.user.role, "drivers.documents")) return new NextResponse("Forbidden", { status: 403 });
  }
  return new NextResponse(new Uint8Array(m.data), { headers: {
    "Content-Type": m.mime, "Content-Length": String(m.sizeBytes), "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox",
    "Content-Disposition": `inline; filename="${m.filename.replace(/"/g, "")}"`, "Cache-Control": m.public ? "public, max-age=86400, immutable" : "private, no-store" } });
}
