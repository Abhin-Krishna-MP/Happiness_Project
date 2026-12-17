import { NextResponse } from "next/server";
import { can, type Permission } from "@/lib/permissions";
import { currentUser } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { OpsError } from "@/server/bookings";
import { dutySlipPdf, invoicePdf, quotationPdf, receiptPdf } from "@/server/pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const KINDS: Record<string, { perm: Permission; make: (id: string) => Promise<Uint8Array>; name: string }> = {
  quotation: { perm: "quotations.write", make: quotationPdf, name: "Quotation" },
  invoice: { perm: "finance.read", make: invoicePdf, name: "Invoice" },
  receipt: { perm: "finance.read", make: receiptPdf, name: "Receipt" },
  "duty-slip": { perm: "bookings.read", make: dutySlipPdf, name: "Duty slip" },
};

export async function GET(_: Request, ctx: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await ctx.params;
  const s = await currentUser();
  if (!s) return new NextResponse("Sign in required", { status: 401 });
  const k = KINDS[kind];
  if (!k || !/^[a-z0-9]{10,40}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  if (!can(s.user.role, k.perm)) {
    // A driver may open the duty slip of a trip assigned to them — and nothing else.
    const own = kind === "duty-slip" && can(s.user.role, "driver.trips") && (await db().vehicleAssignment.count({ where: { bookingId: id, ...nullOrMissing("releasedAt"), driver: { adminUserId: s.user.id } } })) > 0;
    if (!own) return new NextResponse("Forbidden", { status: 403 });
  }
  try {
    const bytes = await k.make(id);
    await db().auditLog.create({ data: { actorId: s.user.id, action: `document.${kind}`, entityType: "Document", entityId: id } });
    return new NextResponse(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${k.name.replace(/ /g, "-")}-${id.slice(0, 8)}.pdf"`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  } catch (e) {
    if (e instanceof OpsError) return new NextResponse(e.message, { status: e.code === "not_found" ? 404 : 422 });
    console.error("pdf failed", e); return new NextResponse("Could not generate the document", { status: 500 });
  }
}
