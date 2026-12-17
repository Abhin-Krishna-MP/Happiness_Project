import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { fmtDateTime, maskPhone } from "@/lib/format";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { customerAction } from "../../content-actions";

export const metadata = { title: "Customer", robots: { index: false } };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("customers.read"); const { id } = await params;
  const c = await db().customer.findFirst({ where: { id, ...nullOrMissing("deletedAt") }, include: { enquiries: { orderBy: { createdAt: "desc" }, include: { booking: { select: { id: true, ref: true } } } } } });
  if (!c) notFound(); const contact = can(user.role, "customers.contact");
  return (<div className="max-w-3xl"><Link href="/admin/customers" className="text-sm font-semibold text-emerald">← Customers</Link>
    <h1 className="mt-2 font-display text-4xl text-navy">{c.name}</h1><p className="text-sm text-navy/60">{contact ? c.phone : maskPhone(c.phone)}{contact && c.email ? ` · ${c.email}` : ""}</p>
    {can(user.role, "customers.write") && contact && <section className="mt-5 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Edit details</h2>
      <OpForm action={customerAction} hidden={{ id: c.id }} submit="Save" className="mt-3 space-y-2"><label className="block text-xs">Name<input name="name" required defaultValue={c.name} className={fieldCls} /></label><label className="block text-xs">Email<input name="email" type="email" defaultValue={c.email ?? ""} className={fieldCls} /></label></OpForm></section>}
    <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">History</h2>
      <ul className="mt-2 divide-y divide-navy/10 text-sm">{c.enquiries.map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-2 py-2"><span><Link className="font-semibold text-emerald" href={`/admin/enquiries/${e.id}`}>{e.ref}</Link> · {e.kind.toLowerCase()} · {fmtDateTime(e.createdAt)}</span><span>{e.status}{e.booking && <> · <Link className="font-semibold text-emerald" href={`/admin/bookings/${e.booking.id}`}>{e.booking.ref}</Link></>}</span></li>)}</ul></section></div>);
}
