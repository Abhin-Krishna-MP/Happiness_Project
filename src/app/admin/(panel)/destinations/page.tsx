import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { destinationAction } from "../content-actions";
import { imageAction } from "../media-actions";

export const metadata = { title: "Destinations", robots: { index: false } };

export default async function DestinationsAdminPage() {
  const user = await requirePermission("packages.read");
  const write = can(user.role, "packages.write");
  const rows = await db().destination.findMany({ where: nullOrMissing("deletedAt"), orderBy: { sort: "asc" } });

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="font-display text-4xl text-navy">Destinations</h1>
        <p className="text-sm text-navy/60">Manage Kerala and across-India destinations, coordinates for the 3D map, and approximate distance from Thrissur.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((d) => (
          <div key={d.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-4">
            <OpForm action={destinationAction} hidden={{ id: d.id }} submit="Save destination" className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold">
                  Name
                  <input name="name" defaultValue={d.name} disabled={!write} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
                <label className="text-xs font-semibold">
                  Slug
                  <input name="slug" defaultValue={d.slug} disabled={!write} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-xs font-semibold">
                  Scope
                  <select name="scope" defaultValue={d.scope} disabled={!write} className={`${fieldCls} mt-1 font-normal`}>
                    <option value="kerala">kerala</option>
                    <option value="india">india</option>
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  State
                  <input name="state" defaultValue={d.state} disabled={!write} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
                <label className="text-xs font-semibold">
                  Approx km
                  <input name="approxKm" type="number" defaultValue={d.approxKm} disabled={!write} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold">
                  Latitude
                  <input name="lat" type="number" step="0.0001" defaultValue={d.lat} disabled={!write} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
                <label className="text-xs font-semibold">
                  Longitude
                  <input name="lng" type="number" step="0.0001" defaultValue={d.lng} disabled={!write} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
              </div>
              <label className="block text-xs font-semibold">
                Summary
                <textarea name="summary" rows={2} defaultValue={d.summary} disabled={!write} required className={`${fieldCls} mt-1 h-auto py-2 font-normal`} />
              </label>
            </OpForm>

            {write && (
              <OpForm action={imageAction} hidden={{ kind: "destination", id: d.id, alt: d.name }} submit="Upload photo" className="border-t border-navy/10 pt-2">
                <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className="text-xs" />
              </OpForm>
            )}
          </div>
        ))}
      </div>

      {write && (
        <section className="rounded-2xl border border-dashed border-navy/25 bg-white p-5">
          <h2 className="font-display text-2xl">Add destination</h2>
          <OpForm action={destinationAction} hidden={{ id: "new" }} submit="+ Create destination" className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold">
              Name
              <input name="name" required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Slug
              <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Scope
              <select name="scope" defaultValue="kerala" className={`${fieldCls} mt-1 font-normal`}>
                <option value="kerala">kerala</option>
                <option value="india">india</option>
              </select>
            </label>
            <label className="text-xs font-semibold">
              State
              <input name="state" defaultValue="Kerala" required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Latitude
              <input name="lat" type="number" step="0.0001" defaultValue="10.0" required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Longitude
              <input name="lng" type="number" step="0.0001" defaultValue="76.5" required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Approx km from Thrissur
              <input name="approxKm" type="number" defaultValue="120" required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold sm:col-span-2">
              Summary
              <input name="summary" required className={`${fieldCls} mt-1 font-normal`} />
            </label>
          </OpForm>
        </section>
      )}
    </div>
  );
}
