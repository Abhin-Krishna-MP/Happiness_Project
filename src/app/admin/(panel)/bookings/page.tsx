import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { BOOKING_STATUSES, STATUS_LABEL } from "@/lib/booking-machine";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Bookings", robots: { index: false } };

export default async function Bookings({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("bookings.read");
  const sp = await searchParams;
  const status = BOOKING_STATUSES.find((s) => s === sp.status);
  const rows = await db().booking.findMany({ where: status ? { status } : {}, orderBy: { createdAt: "desc" }, take: 100,
    include: { enquiry: { include: { customer: { select: { name: true } } } }, assignments: { where: nullOrMissing("releasedAt"), include: { vehicle: { select: { name: true } } } } } });
  return (
    <div>
      <h1 className="font-display text-4xl text-navy">Bookings</h1>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link href="/admin/bookings" className={`rounded-full px-3 py-1.5 font-semibold ${!status ? "bg-emerald text-white" : "bg-white text-navy"}`}>All</Link>
        {BOOKING_STATUSES.map((s) => <Link key={s} href={`?status=${s}`} className={`rounded-full px-3 py-1.5 font-semibold ${status === s ? "bg-emerald text-white" : "bg-white text-navy"}`}>{STATUS_LABEL[s]}</Link>)}
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-navy/10 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-ivory-100 text-xs uppercase tracking-wide text-navy/60"><tr><th className="p-3">Booking</th><th className="p-3">Customer</th><th className="p-3">Trip date</th><th className="p-3">Vehicle</th><th className="p-3">Status</th></tr></thead>
          <tbody className="divide-y divide-navy/10">{rows.map((b) => (<tr key={b.id} className="hover:bg-ivory/60">
            <td className="p-3 font-semibold"><Link className="text-emerald hover:underline" href={`/admin/bookings/${b.id}`}>{b.ref}</Link></td><td className="p-3">{b.enquiry.customer.name}</td>
            <td className="p-3">{fmtDate(b.enquiry.startDate, true)}</td><td className="p-3">{b.assignments[0]?.vehicle.name ?? <span className="text-navy/40">Not assigned</span>}</td>
            <td className="p-3"><span className="rounded-full bg-emerald/10 px-2.5 py-0.5 text-xs font-bold text-emerald">{STATUS_LABEL[b.status]}</span></td></tr>))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-navy/60">No bookings yet. Convert an enquiry to create one.</td></tr>}</tbody></table>
      </div>
    </div>
  );
}
