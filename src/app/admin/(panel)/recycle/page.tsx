import { requirePermission } from "@/server/auth/session";
import { db } from "@/server/db";
import { fmtDateTime } from "@/lib/format";
import { OpForm } from "@/components/admin/op-form";
import { restoreAction } from "../crm-actions";

export const metadata = { title: "Recycle bin", robots: { index: false } };

export default async function Recycle() {
  await requirePermission("recycle.manage");
  const [pk, en, cu] = await Promise.all([
    db().tourPackage.findMany({ where: { deletedAt: { isSet: true, not: null } }, orderBy: { deletedAt: "desc" }, take: 100 }),
    db().enquiry.findMany({ where: { deletedAt: { isSet: true, not: null } }, orderBy: { deletedAt: "desc" }, take: 100, include: { customer: { select: { name: true } } } }),
    db().customer.findMany({ where: { deletedAt: { isSet: true, not: null } }, orderBy: { deletedAt: "desc" }, take: 100 })]);
  const row = (kind: string, id: string, label: string, at: Date | null) => (<li key={id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span>{label}<span className="ml-2 text-xs text-navy/50">removed {fmtDateTime(at)}</span></span><OpForm action={restoreAction} hidden={{ kind, id }} submit="Restore" tone="ghost" /></li>);
  const empty = pk.length + en.length + cu.length === 0;
  return (<div className="max-w-3xl"><h1 className="font-display text-4xl text-navy">Recycle bin</h1><p className="text-sm text-navy/60">Removed items are kept and can be restored. Restored packages come back as drafts.</p>
    {empty && <p className="mt-6 rounded-2xl border border-navy/10 bg-white p-8 text-center text-sm text-navy/60">Nothing here.</p>}
    {pk.length > 0 && <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Packages</h2><ul className="divide-y divide-navy/10">{pk.map((p) => row("package", p.id, p.title, p.deletedAt))}</ul></section>}
    {en.length > 0 && <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Enquiries</h2><ul className="divide-y divide-navy/10">{en.map((e) => row("enquiry", e.id, `${e.ref} · ${e.customer.name}`, e.deletedAt))}</ul></section>}
    {cu.length > 0 && <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Customers</h2><ul className="divide-y divide-navy/10">{cu.map((c) => row("customer", c.id, c.name, c.deletedAt))}</ul></section>}</div>);
}
