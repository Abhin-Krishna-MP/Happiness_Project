import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { categoryAction, cateringAction, decorationAction, tierAction } from "../content-actions";
import { imageAction } from "../media-actions";

export const metadata = { title: "Events", robots: { index: false } };

export default async function Events() {
  const user = await requirePermission("events.read");
  const write = can(user.role, "events.write");
  const [cats, tiers, decos, menus] = await Promise.all([
    db().eventCategory.findMany({ where: nullOrMissing("deletedAt"), orderBy: { sort: "asc" } }),
    db().eventTier.findMany({ orderBy: { sort: "asc" } }),
    db().decoration.findMany({ where: nullOrMissing("deletedAt"), orderBy: { sort: "asc" } }),
    db().cateringMenu.findMany({ where: nullOrMissing("deletedAt"), orderBy: { sort: "asc" } }),
  ]);

  const ta = (name: string, def: string, rows = 4) => (
    <textarea name={name} rows={rows} defaultValue={def} disabled={!write} className={`${fieldCls} mt-1 h-auto py-2 font-normal`} />
  );

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="font-display text-4xl text-navy">Events, Themes &amp; Catering</h1>
        <p className="text-sm text-navy/60">Changes go live on the website immediately. Prices are “starting from” guides, never quotes.</p>
      </div>

      <section>
        <h2 className="font-display text-2xl">Packages / tiers</h2>
        <div className="mt-2 grid gap-4 md:grid-cols-2">
          {tiers.map((t) => (
            <OpForm key={t.id} action={tierAction} hidden={{ id: t.id }} submit="Save tier" className="space-y-2 rounded-2xl border border-navy/10 bg-white p-4">
              <p className="font-display text-xl">{t.name}</p>
              <label className="block text-xs font-semibold">
                Summary
                {ta("summary", t.summary, 2)}
              </label>
              <label className="block text-xs font-semibold">
                Inclusions (one per line)
                {ta("inclusions", t.inclusions.join("\n"))}
              </label>
              <label className="block text-xs font-semibold">
                Starting price ₹
                <input name="startingPrice" defaultValue={t.startingPrice ? Number(t.startingPrice) : ""} inputMode="numeric" disabled={!write} className={`${fieldCls} mt-1 font-normal`} />
              </label>
            </OpForm>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl">Event categories</h2>
        <div className="mt-2 grid gap-4 md:grid-cols-2">
          {cats.map((c) => (
            <div key={c.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-4">
              <OpForm action={categoryAction} hidden={{ id: c.id }} submit="Save category" className="space-y-2">
                <p className="font-display text-xl">{c.name}</p>
                <label className="block text-xs font-semibold">
                  Summary
                  {ta("summary", c.summary, 2)}
                </label>
                <label className="block text-xs font-semibold">
                  Services (one per line)
                  {ta("services", c.services.join("\n"))}
                </label>
              </OpForm>
              {write && (
                <OpForm action={imageAction} hidden={{ kind: "eventCategory", id: c.id, alt: c.name }} submit="Upload photo" className="border-t border-navy/10 pt-2">
                  <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className="text-xs" />
                </OpForm>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl">Event Themes &amp; Decoration Lookbook</h2>
        <div className="mt-2 grid gap-4 md:grid-cols-2">
          {decos.map((d) => (
            <div key={d.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-4">
              <OpForm action={decorationAction} hidden={{ id: d.id }} submit="Save theme" className="space-y-2">
                <label className="block text-xs font-semibold">
                  Title
                  <input name="title" defaultValue={d.title} disabled={!write} className={`${fieldCls} mt-1 font-normal`} />
                </label>
                <label className="block text-xs font-semibold">
                  Category
                  <input name="category" defaultValue={d.category} disabled={!write} className={`${fieldCls} mt-1 font-normal`} />
                </label>
              </OpForm>
              {write && (
                <OpForm action={imageAction} hidden={{ kind: "decoration", id: d.id, alt: d.title }} submit="Upload photo" className="border-t border-navy/10 pt-2">
                  <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className="text-xs" />
                </OpForm>
              )}
            </div>
          ))}
          {write && (
            <OpForm action={decorationAction} hidden={{ id: "new" }} submit="+ Add theme item" className="space-y-2 rounded-2xl border border-dashed border-navy/25 bg-white p-4">
              <p className="font-display text-xl">Add lookbook item</p>
              <label className="block text-xs font-semibold">
                Title
                <input name="title" required className={`${fieldCls} mt-1 font-normal`} />
              </label>
              <label className="block text-xs font-semibold">
                Category
                <input name="category" required placeholder="Wedding stages" className={`${fieldCls} mt-1 font-normal`} />
              </label>
            </OpForm>
          )}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl">Catering menus</h2>
        <div className="mt-2 grid gap-4 md:grid-cols-2">
          {menus.map((m) => (
            <OpForm key={m.id} action={cateringAction} hidden={{ id: m.id }} submit="Save menu" className="space-y-2 rounded-2xl border border-navy/10 bg-white p-4">
              <p className="font-display text-xl">{m.name}</p>
              <label className="block text-xs font-semibold">
                Description
                {ta("description", m.description, 2)}
              </label>
              <label className="block text-xs font-semibold">
                Sample dishes (one per line)
                {ta("sampleDishes", m.sampleDishes.join("\n"), 4)}
              </label>
              <label className="block text-xs font-semibold">
                Price per person ₹ (optional)
                <input name="pricePerPerson" defaultValue={m.pricePerPerson ? Number(m.pricePerPerson) : ""} inputMode="numeric" disabled={!write} className={`${fieldCls} mt-1 font-normal`} />
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" name="isSample" defaultChecked={m.isSample} disabled={!write} /> Mark as sample menu
              </label>
            </OpForm>
          ))}
        </div>
      </section>
    </div>
  );
}
