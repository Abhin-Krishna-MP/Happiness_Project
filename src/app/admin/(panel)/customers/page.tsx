import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { fmtDate, maskPhone } from "@/lib/format";

export const metadata = { title: "Customers", robots: { index: false } };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requirePermission("customers.read");
  const q = ((await searchParams).q ?? "").trim().slice(0, 80); const contact = can(user.role, "customers.contact");
  const rows = await db().customer.findMany({ where: { AND: [nullOrMissing("deletedAt")], ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/\s/g, "") } }, ...(contact ? [{ email: { contains: q, mode: "insensitive" as const } }] : [])] } : {}) }, orderBy: { createdAt: "desc" }, take: 100, include: { _count: { select: { enquiries: true } } } });
  return (<div><h1 className="font-display text-4xl text-navy">Customers</h1>
    <form className="mt-4 flex gap-2" role="search"><input name="q" defaultValue={q} placeholder="Search name, phone or email" aria-label="Search customers" className="h-10 min-w-0 flex-1 rounded-lg border border-navy/15 bg-white px-3 text-sm" /><button className="btn-primary !h-10 !px-4 text-sm">Search</button></form>
    <div className="mt-4 overflow-x-auto rounded-2xl border border-navy/10 bg-white"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-ivory-100 text-xs uppercase tracking-wide text-navy/60"><tr><th className="p-3">Name</th><th className="p-3">Phone</th><th className="p-3">Enquiries</th><th className="p-3">Since</th></tr></thead>
      <tbody className="divide-y divide-navy/10">{rows.map((c) => <tr key={c.id} className="hover:bg-ivory/60"><td className="p-3 font-semibold"><Link className="text-emerald hover:underline" href={`/admin/customers/${c.id}`}>{c.name}</Link></td><td className="p-3">{contact ? c.phone : maskPhone(c.phone)}</td><td className="p-3">{c._count.enquiries}</td><td className="p-3">{fmtDate(c.createdAt)}</td></tr>)}
        {rows.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-navy/60">No customers found.</td></tr>}</tbody></table></div></div>);
}
