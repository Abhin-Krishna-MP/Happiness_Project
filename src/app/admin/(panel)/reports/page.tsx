import { fromPaise } from "@/lib/money";
import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { calendarRange, overlapDays, validDay } from "@/lib/calendar";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Reports", robots: { index: false } };
const inr = (n: bigint) => `₹${Math.round(fromPaise(n)).toLocaleString("en-IN")}`;

export default async function Reports({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requirePermission("reports.read"); const sp = await searchParams;
  const m = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : new Date().toISOString().slice(0, 7);
  const r = calendarRange("month", validDay(`${m}-01`) ? `${m}-01` : new Date().toISOString().slice(0, 10));
  const from = new Date(`${r.start}T00:00:00+05:30`), to = new Date(from.getTime() + r.days * 86_400_000);
  const money = can(user.role, "finance.read");
  const [vehicles, bookings] = await Promise.all([
    db().vehicle.findMany({ where: { ...nullOrMissing("deletedAt"), status: { not: "ARCHIVED" } }, orderBy: { sort: "asc" }, include: { assignments: { where: { ...nullOrMissing("releasedAt"), startAt: { lt: to }, endAt: { gt: from } } } } }),
    money ? db().booking.findMany({ where: { status: { not: "CANCELLED" }, quotedPaise: { isSet: true, not: null }, assignments: { some: { ...nullOrMissing("releasedAt"), startAt: { lt: to }, endAt: { gt: from } } } }, include: { enquiry: { include: { customer: { select: { name: true } } } }, payments: { where: nullOrMissing("voidedAt"), select: { amountPaise: true } }, expenses: { where: nullOrMissing("voidedAt"), select: { amountPaise: true } }, assignments: { where: nullOrMissing("releasedAt"), orderBy: { startAt: "asc" }, take: 1 } } }) : Promise.resolve([]),
  ]);
  const util = vehicles.map((v) => { const used = v.assignments.reduce((a, x) => a + overlapDays(x.startAt, x.endAt, r.start, r.days), 0); return { v, used: Math.min(used, r.days), pct: Math.round((Math.min(used, r.days) / r.days) * 100) }; });
  const rows = bookings.map((b) => { const quoted = b.quotedPaise ?? 0n, received = b.payments.reduce((a, p) => a + p.amountPaise, 0n), costs = b.expenses.reduce((a, x) => a + x.amountPaise, 0n); return { b, quoted, received, costs, margin: quoted - costs }; });
  const tot = rows.reduce((a, x) => ({ quoted: a.quoted + x.quoted, received: a.received + x.received, costs: a.costs + x.costs }), { quoted: 0n, received: 0n, costs: 0n });
  const shift = (n: number) => new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + n, 1)).toISOString().slice(0, 7);
  return (<div className="max-w-5xl"><h1 className="font-display text-4xl text-navy">Reports</h1>
    <p className="text-sm text-navy/60">Based on what staff have recorded. Bookings are counted in the month their vehicle is on the road. Not an accounting statement.</p>
    <div className="mt-4 flex items-center gap-3 text-sm font-semibold"><Link href={`?m=${shift(-1)}`} className="btn-ghost !h-9 !px-3" aria-label="Previous month">←</Link><span className="min-w-36 text-center text-base">{r.label}</span><Link href={`?m=${shift(1)}`} className="btn-ghost !h-9 !px-3" aria-label="Next month">→</Link></div>
    <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Vehicle utilisation</h2>
      <ul className="mt-3 space-y-2">{util.map(({ v, used, pct }) => <li key={v.id} className="text-sm"><div className="flex justify-between"><span className="font-semibold">{v.name}</span><span className="text-navy/60">{used} of {r.days} days · {pct}%</span></div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ivory" role="img" aria-label={`${v.name} ${pct}% utilised`}><div className="h-full rounded-full bg-emerald" style={{ width: `${pct}%` }} /></div></li>)}</ul></section>
    {money && <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Booking profitability</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Quoted", tot.quoted], ["Received", tot.received], ["Trip costs", tot.costs], ["Margin (quoted − costs)", tot.quoted - tot.costs]].map(([k, v]) => <div key={String(k)} className="rounded-xl bg-ivory p-3"><p className="text-lg font-bold text-emerald">{inr(v as bigint)}</p><p className="text-xs text-navy/60">{k}</p></div>)}</div>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="text-xs uppercase text-navy/60"><tr><th className="p-2">Booking</th><th className="p-2">Trip</th><th className="p-2 text-right">Quoted</th><th className="p-2 text-right">Received</th><th className="p-2 text-right">Costs</th><th className="p-2 text-right">Margin</th></tr></thead>
        <tbody className="divide-y divide-navy/10">{rows.map(({ b, quoted, received, costs, margin }) => <tr key={b.id}><td className="p-2 font-semibold"><Link className="text-emerald hover:underline" href={`/admin/bookings/${b.id}`}>{b.ref}</Link></td><td className="p-2">{fmtDate(b.assignments[0]?.startAt)}</td><td className="p-2 text-right">{inr(quoted)}</td><td className="p-2 text-right">{inr(received)}</td><td className="p-2 text-right">{inr(costs)}</td><td className={`p-2 text-right font-semibold ${margin < 0n ? "text-coral-600" : ""}`}>{inr(margin)}</td></tr>)}
          {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-navy/60">No quoted bookings with a vehicle on the road this month.</td></tr>}</tbody></table></div></section>}
  </div>);
}
