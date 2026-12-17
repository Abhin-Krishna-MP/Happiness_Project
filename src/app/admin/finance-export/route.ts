import { fromPaise } from "@/lib/money";
import { NextResponse } from "next/server";
import { can } from "@/lib/permissions";
import { currentUser } from "@/server/auth/session";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";
/** Spreadsheet apps run text starting with = + - @ as formulas; neutralise those. */
const cell = (v: unknown) => { let s = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export async function GET(req: Request) {
  const s = await currentUser();
  if (!s) return new NextResponse("Sign in required", { status: 401 });
  if (!can(s.user.role, "finance.read")) return new NextResponse("Forbidden", { status: 403 });
  const m = new URL(req.url).searchParams.get("m") ?? "";
  if (!/^\d{4}-\d{2}$/.test(m)) return new NextResponse("Bad month", { status: 400 });
  const from = new Date(`${m}-01T00:00:00Z`); const to = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
  const [pays, exps] = await Promise.all([
    db().payment.findMany({ where: { receivedOn: { gte: from, lt: to } }, orderBy: { receivedOn: "asc" }, include: { booking: { select: { ref: true } } } }),
    db().expense.findMany({ where: { spentOn: { gte: from, lt: to } }, orderBy: { spentOn: "asc" }, include: { booking: { select: { ref: true } } } }),
  ]);
  const rows = [["type", "date", "booking", "category_or_method", "amount_inr", "reference", "receipt_no", "status"],
    ...pays.map((p) => ["payment", p.receivedOn.toISOString().slice(0, 10), p.booking.ref, p.method, fromPaise(p.amountPaise).toString(), p.reference ?? "", p.receiptNo, p.voidedAt ? "void" : "ok"]),
    ...exps.map((x) => ["expense", x.spentOn.toISOString().slice(0, 10), x.booking?.ref ?? "", x.category, fromPaise(x.amountPaise).toString(), "", "", x.voidedAt ? "void" : "ok"])];
  await db().auditLog.create({ data: { actorId: s.user.id, action: "finance.export", entityType: "Finance", entityId: m } });
  return new NextResponse(rows.map((r) => r.map(cell).join(",")).join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="finance-${m}.csv"`, "Cache-Control": "no-store" } });
}
