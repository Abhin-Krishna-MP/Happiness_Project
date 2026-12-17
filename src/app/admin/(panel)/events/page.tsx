import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { categoryAction, tierAction } from "../content-actions";

export const metadata = { title: "Events", robots: { index: false } };

export default async function Events() {
  const user = await requirePermission("events.read"); const write = can(user.role, "events.write");
  const [cats, tiers] = await Promise.all([db().eventCategory.findMany({ where: nullOrMissing("deletedAt"), orderBy: { sort: "asc" } }), db().eventTier.findMany({ orderBy: { sort: "asc" } })]);
  const ta = (name: string, def: string, rows = 4) => <textarea name={name} rows={rows} defaultValue={def} disabled={!write} className={`${fieldCls} mt-1 h-auto py-2 font-normal`} />;
  return (<div className="max-w-4xl"><h1 className="font-display text-4xl text-navy">Events</h1><p className="text-sm text-navy/60">Changes go live on the website immediately. Prices are “starting from” guides, never quotes.</p>
    <h2 className="mt-6 font-display text-2xl">Packages / tiers</h2>
    <div className="mt-2 grid gap-4 md:grid-cols-2">{tiers.map((t) => <OpForm key={t.id} action={tierAction} hidden={{ id: t.id }} submit="Save tier" className="space-y-2 rounded-2xl border border-navy/10 bg-white p-4"><p className="font-display text-xl">{t.name}</p>
      <label className="block text-xs font-semibold">Summary{ta("summary", t.summary, 2)}</label><label className="block text-xs font-semibold">Inclusions (one per line){ta("inclusions", t.inclusions.join("\n"))}</label><label className="block text-xs font-semibold">Starting price ₹<input name="startingPrice" defaultValue={t.startingPrice ? Number(t.startingPrice) : ""} inputMode="numeric" disabled={!write} className={`${fieldCls} mt-1 font-normal`} /></label></OpForm>)}</div>
    <h2 className="mt-8 font-display text-2xl">Event categories</h2>
    <div className="mt-2 grid gap-4 md:grid-cols-2">{cats.map((c) => <OpForm key={c.id} action={categoryAction} hidden={{ id: c.id }} submit="Save category" className="space-y-2 rounded-2xl border border-navy/10 bg-white p-4"><p className="font-display text-xl">{c.name}</p>
      <label className="block text-xs font-semibold">Summary{ta("summary", c.summary, 2)}</label><label className="block text-xs font-semibold">Services (one per line){ta("services", c.services.join("\n"))}</label></OpForm>)}</div></div>);
}
