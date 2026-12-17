import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function Dashboard() {
  const user = await requirePermission("dashboard.view");
  const d = db();
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const [newEnq, openEnq, todayEnq, vehicles, active, recent, overdue] = await Promise.all([
    d.enquiry.count({ where: { status: "NEW" } }),
    d.enquiry.count({ where: { status: { in: ["NEW", "CONTACTED", "INTERESTED"] } } }),
    d.enquiry.count({ where: { createdAt: { gte: startOfDay } } }),
    d.vehicle.count(),
    d.vehicleAssignment.count({ where: { ...nullOrMissing("releasedAt"), endAt: { gte: new Date() } } }),
    d.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { customer: { select: { name: true } } } }),
    can(user.role, "tasks.write") ? d.followUpTask.count({ where: { ...nullOrMissing("doneAt"), dueOn: { lte: new Date() } } }) : Promise.resolve(null),
  ]);
  const tiles = [
    { label: "New enquiries", value: newEnq }, { label: "Open enquiries", value: openEnq },
    { label: "Received today", value: todayEnq }, { label: "Vehicles in fleet", value: vehicles },
    { label: "Active / upcoming assignments", value: active },
    ...(overdue != null ? [{ label: "Follow-ups due or overdue", value: overdue }] : []),
  ];
  return (
    <div>
      <h1 className="font-display text-4xl text-navy">Welcome, {user.name.split(" ")[0]}</h1>
      <p className="mt-1 text-sm text-navy-500">Live counts from the database. An enquiry is not a confirmed booking.</p>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => (<div key={t.label} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-3xl font-bold text-emerald">{t.value}</p><p className="mt-1 text-xs font-semibold uppercase tracking-wide text-navy/60">{t.label}</p></div>))}
      </div>
      <section className="mt-8 rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="font-display text-2xl text-navy">Latest enquiries</h2>
        {recent.length === 0 ? <p className="mt-3 text-sm text-navy-500">No enquiries yet.</p> : (
          <ul className="mt-3 divide-y divide-navy/10">
            {recent.map((e) => (<li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><span><b>{e.ref}</b> · {e.customer.name} · {e.kind.toLowerCase()}</span><span className="rounded-full bg-emerald/10 px-2.5 py-0.5 text-xs font-bold text-emerald">{e.status}</span></li>))}
          </ul>)}
        <Link href="/admin/enquiries" className="mt-3 inline-block text-sm font-semibold text-emerald hover:underline">Open inbox →</Link>
      </section>
    </div>
  );
}
