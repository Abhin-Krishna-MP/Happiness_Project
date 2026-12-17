import { fromPaise } from "@/lib/money";
import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { summary } from "@/server/finance";
import { can } from "@/lib/permissions";
import { fmtDate } from "@/lib/format";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { expenseAction } from "../fin-actions";

export const metadata = { title: "Finance", robots: { index: false } };
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default async function Finance({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requirePermission("finance.read"); const sp = await searchParams;
  const m = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : new Date().toISOString().slice(0, 7);
  const from = new Date(`${m}-01T00:00:00Z`); const to = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
  const shift = (n: number) => { const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + n, 1)); return d.toISOString().slice(0, 7); };
  const [s, pays, exps, vehicles] = await Promise.all([summary(from, to),
    db().payment.findMany({ where: { ...nullOrMissing("voidedAt"), receivedOn: { gte: from, lt: to } }, orderBy: { receivedOn: "desc" }, include: { booking: { select: { id: true, ref: true } } } }),
    db().expense.findMany({ where: { ...nullOrMissing("voidedAt"), spentOn: { gte: from, lt: to } }, orderBy: { spentOn: "desc" }, include: { booking: { select: { id: true, ref: true } } } }),
    db().vehicle.findMany({ where: nullOrMissing("deletedAt"), orderBy: { name: "asc" }, select: { id: true, name: true } })]);
  const today = new Date().toISOString().slice(0, 10);
  return (<div className="max-w-5xl"><h1 className="font-display text-4xl text-navy">Finance</h1>
    <p className="text-sm text-navy/60">Recorded payments and expenses only — cash-basis figures from what staff have entered. Not an accounting or tax statement.</p>
    <div className="mt-4 flex items-center gap-3 text-sm font-semibold"><Link href={`?m=${shift(-1)}`} className="btn-ghost !h-9 !px-3" aria-label="Previous month">←</Link><span className="min-w-28 text-center text-base">{from.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</span><Link href={`?m=${shift(1)}`} className="btn-ghost !h-9 !px-3" aria-label="Next month">→</Link>
      <a href={`/admin/finance-export?m=${m}`} className="ml-auto text-emerald hover:underline">Download CSV</a></div>
    <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Received", inr(s.received)], ["Expenses", inr(s.spent)], ["Net (received − expenses)", inr(s.net)], ["Outstanding on open quotes (all time)", inr(s.outstanding)]].map(([k, v]) => <div key={k} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-2xl font-bold text-emerald">{v}</p><p className="mt-1 text-xs font-semibold uppercase tracking-wide text-navy/60">{k}</p></div>)}</div>
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <section className="rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Payments ({pays.length})</h2><ul className="mt-2 divide-y divide-navy/10 text-sm">{pays.map((p) => <li key={p.id} className="flex justify-between gap-2 py-2"><span>{fmtDate(p.receivedOn, true)} · <Link className="font-semibold text-emerald" href={`/admin/bookings/${p.booking.id}`}>{p.booking.ref}</Link> · {p.method.replace("_", " ").toLowerCase()}</span><b>{inr(fromPaise(p.amountPaise))}</b></li>)}{pays.length === 0 && <li className="py-2 text-navy/50">None this month.</li>}</ul></section>
      <section className="rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Expenses ({exps.length})</h2><ul className="mt-2 divide-y divide-navy/10 text-sm">{exps.map((x) => <li key={x.id} className="flex justify-between gap-2 py-2"><span>{fmtDate(x.spentOn, true)} · {x.category}{x.booking && <> · <Link className="font-semibold text-emerald" href={`/admin/bookings/${x.booking.id}`}>{x.booking.ref}</Link></>}</span><b>{inr(fromPaise(x.amountPaise))}</b></li>)}{exps.length === 0 && <li className="py-2 text-navy/50">None this month.</li>}</ul>
        {s.byCategory.length > 0 && <p className="mt-3 text-xs text-navy/60">By category: {s.byCategory.map((c) => `${c.category} ${inr(c.amount)}`).join(" · ")}</p>}</section></div>
    {can(user.role, "finance.write") && <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Add general expense</h2><p className="text-xs text-navy/60">For costs not tied to one booking (workshop, insurance, vehicle upkeep). Trip costs are best added on the booking.</p>
      <OpForm action={expenseAction} hidden={{ bookingId: "", note: "" }} submit="Add expense" className="mt-3 grid gap-2 sm:grid-cols-5"><label className="text-xs">Category<select name="category" className={fieldCls}>{["Maintenance", "Insurance", "Fuel", "Salary", "Office", "Other"].map((c) => <option key={c}>{c}</option>)}</select></label><label className="text-xs">Vehicle (optional)<select name="vehicleId" className={fieldCls}><option value="">—</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label><label className="text-xs">Amount ₹<input name="amount" required inputMode="decimal" className={fieldCls} /></label><label className="text-xs">Date<input type="date" name="spentOn" required max={today} defaultValue={today} className={fieldCls} /></label></OpForm></section>}
  </div>);
}
