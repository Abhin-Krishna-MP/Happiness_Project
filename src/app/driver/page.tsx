import { redirect } from "next/navigation";
import { can } from "@/lib/permissions";
import { requireUser } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDate } from "@/lib/format";
import { OpForm } from "@/components/admin/op-form";
import { logoutAction } from "@/app/admin/actions";
import { tripAction } from "@/app/admin/(panel)/fin-actions";
import { changePasswordAction } from "@/app/admin/(panel)/account/actions";
import { fieldCls } from "@/components/admin/op-form";

export const dynamic = "force-dynamic";

export default async function DriverHome() {
  const user = await requireUser();
  if (!can(user.role, "driver.trips")) redirect("/admin"); // staff use the admin area
  const driver = await db().driver.findFirst({ where: { adminUserId: user.id, ...nullOrMissing("deletedAt") } });
  const trips = driver ? await db().vehicleAssignment.findMany({
    where: { driverId: driver.id, ...nullOrMissing("releasedAt"), endAt: { gt: new Date(Date.now() - 86_400_000) }, booking: { status: { in: ["ASSIGNED", "IN_PROGRESS"] } } },
    orderBy: { startAt: "asc" }, include: { vehicle: true, booking: { include: { enquiry: { include: { customer: { select: { name: true, phone: true } } } } } } } }) : [];
  return (
    <main className="mx-auto max-w-md p-4">
      <header className="flex items-center justify-between py-3"><div><p className="font-display text-2xl text-navy">My trips</p><p className="text-xs text-navy/60">{driver?.name ?? user.name}</p></div>
        <form action={logoutAction}><button className="text-sm font-semibold text-emerald">Sign out</button></form></header>
      {!driver && <p className="rounded-2xl bg-white p-5 text-sm">Your sign-in isn&rsquo;t linked to a driver profile yet. Please contact the office.</p>}
      {driver && trips.length === 0 && <p className="rounded-2xl bg-white p-5 text-sm text-navy/70">No trips assigned right now.</p>}
      <div className="space-y-4">{trips.map((t) => { const e = t.booking.enquiry; const started = t.booking.status === "IN_PROGRESS"; return (
        <article key={t.id} className="rounded-2xl border border-navy/10 bg-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald">{started ? "In progress" : "Assigned"} · {t.booking.ref}</p>
          <p className="mt-1 font-display text-2xl text-navy">{fmtDate(t.startAt)} → {fmtDate(new Date(t.endAt.getTime() - 1))}</p>
          <dl className="mt-2 space-y-1 text-sm"><div><dt className="inline text-navy/60">Vehicle: </dt><dd className="inline font-semibold">{t.vehicle.name}{t.vehicle.registration ? ` (${t.vehicle.registration})` : ""}</dd></div>
            {e.pickup && <div><dt className="inline text-navy/60">Pickup: </dt><dd className="inline font-semibold">{e.pickup}{e.pickupTime ? ` at ${e.pickupTime}` : ""}</dd></div>}
            {e.destination && <div><dt className="inline text-navy/60">Destination: </dt><dd className="inline font-semibold">{e.destination}</dd></div>}
            {e.passengers && <div><dt className="inline text-navy/60">Passengers: </dt><dd className="inline font-semibold">{e.passengers}</dd></div>}
            <div><dt className="inline text-navy/60">Passenger: </dt><dd className="inline font-semibold">{e.customer.name} · <a className="text-emerald underline" href={`tel:${e.customer.phone}`}>{e.customer.phone}</a></dd></div></dl>
          <OpForm action={tripAction} hidden={{ id: t.bookingId, to: started ? "COMPLETED" : "IN_PROGRESS" }} submit={started ? "Complete trip" : "Start trip"} className="mt-4 [&>button]:!h-12 [&>button]:w-full [&>button]:text-base" />
          <a href={`/admin/documents/duty-slip/${t.bookingId}`} className="mt-2 block text-center text-sm font-semibold text-emerald" target="_blank" rel="noopener">Open duty slip</a>
        </article>); })}</div>
      <details className="mt-6 rounded-2xl border border-navy/10 bg-white p-4"><summary className="cursor-pointer text-sm font-semibold text-emerald">Change my password</summary>
        <OpForm action={changePasswordAction} submit="Change password" className="mt-3 space-y-2"><input type="password" name="current" required autoComplete="current-password" placeholder="Current password" aria-label="Current password" className={fieldCls} /><input type="password" name="next" required minLength={12} autoComplete="new-password" placeholder="New password (12+ characters)" aria-label="New password" className={fieldCls} /><input type="password" name="again" required minLength={12} autoComplete="new-password" placeholder="Repeat new password" aria-label="Repeat new password" className={fieldCls} /></OpForm></details>
    </main>
  );
}
