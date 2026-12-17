import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { isStaff } from "@/lib/permissions";

export const metadata = { title: "Search", robots: { index: false } };
const ci = { mode: "insensitive" as const };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser(); if (!isStaff(user.role)) redirect("/driver");
  const q = ((await searchParams).q ?? "").trim().slice(0, 60); const r = user.role; const d = db();
  // Each section is gated by the same permission as its own page — search can never reveal more than browsing would.
  const [enq, bk, cust, pk, veh] = q.length < 2 ? [[], [], [], [], []] as const : await Promise.all([
    can(r, "enquiries.read") ? d.enquiry.findMany({ where: { AND: [nullOrMissing("deletedAt")], OR: [{ ref: { contains: q, ...ci } }, { customer: { name: { contains: q, ...ci } } }, ...(can(r, "customers.contact") ? [{ customer: { phone: { contains: q.replace(/\s/g, "") } } }] : [])] }, take: 8, orderBy: { createdAt: "desc" }, include: { customer: { select: { name: true } } } }) : [],
    can(r, "bookings.read") ? d.booking.findMany({ where: { OR: [{ ref: { contains: q, ...ci } }, ...(can(r, "customers.read") ? [{ enquiry: { customer: { name: { contains: q, ...ci } } } }] : [])] }, take: 8, orderBy: { createdAt: "desc" }, include: { enquiry: { select: { customer: { select: { name: true } } } } } }) : [],
    can(r, "customers.read") ? d.customer.findMany({ where: { ...nullOrMissing("deletedAt"), name: { contains: q, ...ci } }, take: 8 }) : [],
    can(r, "packages.read") ? d.tourPackage.findMany({ where: { ...nullOrMissing("deletedAt"), title: { contains: q, ...ci } }, take: 8 }) : [],
    can(r, "fleet.read") ? d.vehicle.findMany({ where: { AND: [nullOrMissing("deletedAt")], OR: [{ name: { contains: q, ...ci } }, { registration: { contains: q, ...ci } }] }, take: 8 }) : []]);
  const total = enq.length + bk.length + cust.length + pk.length + veh.length;
  const Sec = ({ title, items }: { title: string; items: { href: string; label: string }[] }) => items.length ? <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">{title}</h2><ul className="mt-1 divide-y divide-navy/10 text-sm">{items.map((i) => <li key={i.href} className="py-2"><Link className="font-semibold text-emerald hover:underline" href={i.href}>{i.label}</Link></li>)}</ul></section> : null;
  return (<div className="max-w-3xl"><h1 className="font-display text-4xl text-navy">Search</h1>
    <form className="mt-4 flex gap-2" role="search"><input name="q" defaultValue={q} autoFocus placeholder="Reference, customer, vehicle, package…" aria-label="Search everything" className="h-10 min-w-0 flex-1 rounded-lg border border-navy/15 bg-white px-3 text-sm" /><button className="btn-primary !h-10 !px-4 text-sm">Search</button></form>
    {q && q.length < 2 && <p className="mt-4 text-sm text-navy/60">Type at least 2 characters.</p>}{q.length >= 2 && total === 0 && <p className="mt-4 text-sm text-navy/60">No results for “{q}”.</p>}
    <Sec title="Enquiries" items={enq.map((e) => ({ href: `/admin/enquiries/${e.id}`, label: `${e.ref} · ${e.customer.name}` }))} /><Sec title="Bookings" items={bk.map((b) => ({ href: `/admin/bookings/${b.id}`, label: can(r, "customers.read") ? `${b.ref} · ${b.enquiry.customer.name}` : b.ref }))} />
    <Sec title="Customers" items={cust.map((c) => ({ href: `/admin/customers/${c.id}`, label: c.name }))} /><Sec title="Packages" items={pk.map((p) => ({ href: `/admin/packages/${p.id}`, label: p.title }))} /><Sec title="Vehicles" items={veh.map((v) => ({ href: "/admin/fleet", label: `${v.name}${v.registration ? ` · ${v.registration}` : ""}` }))} /></div>);
}
