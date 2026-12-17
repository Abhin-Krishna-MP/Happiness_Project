import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDate, istDay } from "@/lib/format";
import { addDays, calendarRange, validDay, type CalView } from "@/lib/calendar";
import { can } from "@/lib/permissions";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { pricingRuleAction, vehicleAction } from "../content-actions";
import { imageAction } from "../media-actions";

export const metadata = { title: "Fleet & calendar", robots: { index: false } };
const STATUS_TONE = { ACTIVE: "bg-emerald/10 text-emerald", MAINTENANCE: "bg-gold/30 text-navy", ARCHIVED: "bg-navy/10 text-navy/60" } as const;

export default async function Fleet({ searchParams }: { searchParams: Promise<{ view?: string; d?: string; m?: string }> }) {
  const user = await requirePermission("fleet.read");
  const sp = await searchParams;
  const view: CalView = (["month", "week", "day", "agenda"] as const).find((v) => v === sp.view) ?? "month";
  const anchor = validDay(sp.d) ? sp.d! : /^\d{4}-\d{2}$/.test(sp.m ?? "") ? `${sp.m}-01` : istDay(new Date());
  const r = calendarRange(view, anchor);
  const from = new Date(`${r.start}T00:00:00+05:30`);
  const to = new Date(from.getTime() + r.days * 86_400_000);
  const vehicles = await db().vehicle.findMany({
    where: nullOrMissing("deletedAt"),
    orderBy: { sort: "asc" },
    include: {
      pricingRule: true,
      assignments: {
        where: { ...nullOrMissing("releasedAt"), startAt: { lt: to }, endAt: { gt: from } },
        orderBy: { startAt: "asc" },
        include: { booking: { select: { id: true, ref: true, status: true } }, driver: { select: { name: true } } },
      },
    },
  });

  const q = (o: Record<string, string>) => `?${new URLSearchParams({ view, ...o })}`;
  const dayList = Array.from({ length: view === "agenda" ? 0 : r.days }, (_, i) => addDays(r.start, i));
  const wide = view === "week" || view === "day";
  const agenda = vehicles.flatMap((v) => v.assignments.map((a) => ({ a, v }))).sort((x, y) => x.a.startAt.getTime() - y.a.startAt.getTime());

  return (
    <div>
      <h1 className="font-display text-4xl text-navy">Fleet &amp; calendar</h1>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold">
        <div className="flex overflow-hidden rounded-full border border-navy/15 bg-white">
          {(["month", "week", "day", "agenda"] as const).map((v) => (
            <Link key={v} href={`?${new URLSearchParams({ view: v, d: anchor })}`} className={`px-3.5 py-1.5 capitalize ${v === view ? "bg-emerald text-white" : "hover:bg-ivory"}`}>
              {v}
            </Link>
          ))}
        </div>
        <Link href={q({ d: r.prev })} className="btn-ghost !h-9 !px-3" aria-label="Previous">
          ←
        </Link>
        <span className="min-w-40 text-center text-base">{r.label}</span>
        <Link href={q({ d: r.next })} className="btn-ghost !h-9 !px-3" aria-label="Next">
          →
        </Link>
        <Link href={q({ d: istDay(new Date()) })} className="text-emerald hover:underline">
          Today
        </Link>
      </div>

      {view === "agenda" ? (
        <ul className="mt-4 divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-white text-sm">
          {agenda.map(({ a, v }) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <span>
                <b>{fmtDate(a.startAt)}</b> → {fmtDate(new Date(a.endAt.getTime() - 1))} · {v.name}
                {a.driver ? ` · ${a.driver.name}` : " · no driver"}
              </span>
              <Link className="font-semibold text-emerald" href={`/admin/bookings/${a.booking.id}`}>
                {a.booking.ref}
              </Link>
            </li>
          ))}
          {agenda.length === 0 && <li className="p-8 text-center text-navy/60">No assignments in this period.</li>}
        </ul>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-navy/10 bg-white">
          <table className="border-collapse text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 min-w-44 bg-white p-2 text-left">Vehicle</th>
                {dayList.map((d) => {
                  const dt = new Date(`${d}T00:00:00Z`);
                  return (
                    <th key={d} className={`p-1 text-center font-semibold text-navy/60 ${wide ? "min-w-24" : "w-7"}`}>
                      {wide ? dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : dt.getUTCDate()}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id} className="border-t border-navy/10">
                  <th className="sticky left-0 z-10 bg-white p-2 text-left font-semibold">
                    {v.name}
                    <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${STATUS_TONE[v.status]}`}>{v.status.toLowerCase()}</span>
                    <span className="block font-normal text-navy/50">
                      {v.seats} seats{v.registration ? ` · ${v.registration}` : ""}
                    </span>
                  </th>
                  {dayList.map((d, i) => {
                    const ds = new Date(`${d}T00:00:00+05:30`),
                      de = new Date(ds.getTime() + 86_400_000);
                    const a = v.assignments.find((x) => x.startAt < de && x.endAt > ds);
                    return (
                      <td key={d} className={`h-9 border-l border-navy/5 p-0 text-center ${a ? "bg-emerald/80" : v.status !== "ACTIVE" ? "bg-navy/5" : ""}`}>
                        {a && (
                          <Link
                            href={`/admin/bookings/${a.booking.id}`}
                            title={`${a.booking.ref} (${a.booking.status})${a.driver ? ` · ${a.driver.name}` : ""}`}
                            className="block h-9 px-1 leading-9 text-white"
                            aria-label={`${v.name} booked day ${i + 1}: ${a.booking.ref}`}
                          >
                            {wide ? a.booking.ref : "●"}
                          </Link>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-xs text-navy/60">
        Green = held for a booking. Grey = vehicle not active. The database refuses overlapping holds for the same vehicle, so a day can never be double-booked.
      </p>

      {can(user.role, "fleet.write") && (
        <section className="mt-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl">Vehicles &amp; specifications</h2>
            <p className="text-sm text-navy/60">Taking a vehicle out of service is refused while it has upcoming assignments.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {vehicles.map((v) => (
              <div key={v.id} className="space-y-4 rounded-2xl border border-navy/10 bg-white p-4">
                <OpForm action={vehicleAction} hidden={{ id: v.id }} submit="Save vehicle & specs" className="space-y-3">
                  <p className="font-semibold">
                    {v.name} <span className="font-normal text-navy/50">· {v.seats} seats</span>
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <label className="text-xs font-semibold">
                      Status
                      <select name="status" defaultValue={v.status} className={`${fieldCls} mt-1 font-normal`}>
                        <option value="ACTIVE">Active</option>
                        <option value="MAINTENANCE">Maintenance</option>
                        <option value="ARCHIVED">Archived</option>
                      </select>
                    </label>
                    <label className="text-xs font-semibold">
                      Registration
                      <input name="registration" defaultValue={v.registration ?? ""} maxLength={20} className={`${fieldCls} mt-1 font-normal`} />
                    </label>
                    <label className="text-xs font-semibold">
                      From ₹
                      <input name="startingPrice" defaultValue={v.startingPrice ? Number(v.startingPrice) : ""} inputMode="numeric" className={`${fieldCls} mt-1 font-normal`} />
                    </label>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="text-xs font-semibold">
                      Luggage capacity
                      <input name="luggage" defaultValue={v.luggage ?? ""} placeholder="e.g. 12 large suitcases" className={`${fieldCls} mt-1 font-normal`} />
                    </label>
                    <label className="text-xs font-semibold">
                      Air conditioning
                      <select name="airConditioned" defaultValue={v.airConditioned === true ? "yes" : v.airConditioned === false ? "no" : "unknown"} className={`${fieldCls} mt-1 font-normal`}>
                        <option value="unknown">Confirmed on enquiry</option>
                        <option value="yes">Yes (A/C)</option>
                        <option value="no">No (Non-A/C)</option>
                      </select>
                    </label>
                  </div>
                  <label className="block text-xs font-semibold">
                    Summary
                    <input name="summary" defaultValue={v.summary} maxLength={400} className={`${fieldCls} mt-1 font-normal`} />
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="text-xs font-semibold">
                      Amenities (one per line)
                      <textarea name="amenities" rows={3} defaultValue={v.amenities.join("\n")} className={`${fieldCls} mt-1 h-auto py-2 font-normal`} />
                    </label>
                    <label className="text-xs font-semibold">
                      Suitable for (one per line)
                      <textarea name="suitableFor" rows={3} defaultValue={v.suitableFor.join("\n")} className={`${fieldCls} mt-1 h-auto py-2 font-normal`} />
                    </label>
                  </div>
                </OpForm>

                <OpForm action={pricingRuleAction} hidden={{ vehicleId: v.id }} submit="Save estimator rates" className="border-t border-navy/10 pt-3">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-navy/60">Indicative Estimator Rates</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <label className="text-[11px] font-semibold">
                      ₹/km
                      <input name="ratePerKm" type="number" step="0.5" required defaultValue={v.pricingRule?.ratePerKm ?? 20} className={`${fieldCls} mt-1 font-normal`} />
                    </label>
                    <label className="text-[11px] font-semibold">
                      Min km/day
                      <input name="minKmPerDay" type="number" required defaultValue={v.pricingRule?.minKmPerDay ?? 250} className={`${fieldCls} mt-1 font-normal`} />
                    </label>
                    <label className="text-[11px] font-semibold">
                      Driver/day
                      <input name="driverAllowancePerDay" type="number" required defaultValue={v.pricingRule?.driverAllowancePerDay ?? 800} className={`${fieldCls} mt-1 font-normal`} />
                    </label>
                    <label className="text-[11px] font-semibold">
                      Night ₹
                      <input name="nightChargePerNight" type="number" required defaultValue={v.pricingRule?.nightChargePerNight ?? 300} className={`${fieldCls} mt-1 font-normal`} />
                    </label>
                  </div>
                  <label className="mt-2 flex items-center gap-2 text-xs">
                    <input type="checkbox" name="isDemo" defaultChecked={v.pricingRule?.isDemo ?? true} /> Mark rates as demo / indicative
                  </label>
                </OpForm>
              </div>
            ))}
          </div>

          <h3 className="mt-6 font-display text-xl">Vehicle photos</h3>
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            {vehicles.map((v) => (
              <OpForm key={v.id} action={imageAction} hidden={{ kind: "vehicle", id: v.id, alt: `${v.name} vehicle` }} submit="Upload photo" className="flex flex-wrap items-end gap-2 rounded-2xl border border-navy/10 bg-white p-4">
                <p className="w-full text-sm font-semibold">{v.name}</p>
                <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required aria-label={`Photo for ${v.name}`} className="text-xs" />
              </OpForm>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
