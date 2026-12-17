import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { fmtDate } from "@/lib/format";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { driverAction, driverLoginAction } from "../fin-actions";
import { driverDocAction } from "../media-actions";

export const metadata = { title: "Drivers", robots: { index: false } };

export default async function Drivers() {
  const user = await requirePermission("drivers.read"); const write = can(user.role, "drivers.write"); const owner = can(user.role, "users.manage");
  const rows = await db().driver.findMany({ where: nullOrMissing("deletedAt"), orderBy: { name: "asc" }, include: { documents: { orderBy: { createdAt: "desc" } } } });
  const docs = can(user.role, "drivers.documents");
  const soon = Date.now() + 30 * 86_400_000;
  const edit = (d?: (typeof rows)[number]) => (<OpForm key={d?.id ?? "new"} action={driverAction} hidden={{ id: d?.id ?? "" }} submit={d ? "Save" : "Add driver"} className="grid gap-2 sm:grid-cols-5">
    <label className="text-xs">Name<input name="name" required defaultValue={d?.name} className={fieldCls} /></label><label className="text-xs">Phone<input name="phone" required defaultValue={d?.phone} inputMode="tel" className={fieldCls} /></label>
    <label className="text-xs">Licence no.<input name="licenceNo" defaultValue={d?.licenceNo ?? ""} className={fieldCls} /></label><label className="text-xs">Licence expiry<input type="date" name="licenceExpiry" defaultValue={d?.licenceExpiry?.toISOString().slice(0, 10) ?? ""} className={fieldCls} /></label>
    {d && <label className="flex items-center gap-2 pt-5 text-xs"><input type="checkbox" name="active" defaultChecked={d.active} />Active</label>}</OpForm>);
  return (<div className="max-w-5xl"><h1 className="font-display text-4xl text-navy">Drivers</h1><p className="text-sm text-navy/60">A driver can&rsquo;t be put on two overlapping trips, and licences that expire before a trip ends are refused.</p>
    <div className="mt-4 space-y-3">{rows.map((d) => <div key={d.id} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="mb-2 text-sm font-semibold">{d.name}{!d.active && <span className="ml-2 text-xs text-navy/50">inactive</span>}{d.licenceExpiry && d.licenceExpiry.getTime() < soon && <span className="ml-2 rounded-full bg-coral-100 px-2 py-0.5 text-xs font-bold text-coral-600">licence {d.licenceExpiry.getTime() < Date.now() ? "expired" : "expires"} {fmtDate(d.licenceExpiry, true)}</span>}{d.adminUserId && <span className="ml-2 text-xs text-emerald">can sign in</span>}</p>{write ? edit(d) : <p className="text-sm">{d.phone}</p>}{docs && <div className="mt-3 border-t border-navy/10 pt-3"><p className="text-xs font-semibold text-navy/70">Documents</p><ul className="mt-1 text-sm">{d.documents.map((x) => <li key={x.id}><a className="font-semibold text-emerald hover:underline" href={`/media/${x.mediaId}`} target="_blank" rel="noopener">{x.kind}</a>{x.expiresOn && <span className={`ml-2 text-xs ${x.expiresOn.getTime() < soon ? "font-bold text-coral-600" : "text-navy/60"}`}>{x.expiresOn.getTime() < Date.now() ? "expired" : "expires"} {fmtDate(x.expiresOn, true)}</span>}</li>)}{d.documents.length === 0 && <li className="text-navy/50">None uploaded.</li>}</ul>
          <OpForm action={driverDocAction} hidden={{ driverId: d.id }} submit="Upload" tone="ghost" className="mt-2 flex flex-wrap items-end gap-2"><input name="kind" required placeholder="Licence / ID / Badge" aria-label="Document type" className={`${fieldCls} !w-40`} /><input type="date" name="expiresOn" aria-label="Expiry date" className={`${fieldCls} !w-40`} /><input type="file" name="file" required accept="image/jpeg,image/png,image/webp,application/pdf" aria-label="Document file" className="text-xs" /></OpForm></div>}</div>)}{rows.length === 0 && <p className="rounded-2xl border border-navy/10 bg-white p-8 text-center text-sm text-navy/60">No drivers yet.</p>}</div>
    {write && <section className="mt-6 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Add driver</h2><div className="mt-3">{edit()}</div></section>}
    {owner && <section className="mt-6 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Give a driver a sign-in</h2><p className="text-xs text-navy/60">Drivers see only their own assigned trips at <code>/driver</code>. Set a password (12+ characters) and share it in person.</p>
      <OpForm action={driverLoginAction} submit="Create login" className="mt-3 grid gap-2 sm:grid-cols-4"><label className="text-xs">Driver<select name="id" required className={fieldCls}>{rows.filter((d) => !d.adminUserId).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className="text-xs">Login email<input name="email" type="email" required className={fieldCls} /></label><label className="text-xs">Password<input name="password" type="password" required minLength={12} autoComplete="new-password" className={fieldCls} /></label></OpForm></section>}
  </div>);
}
