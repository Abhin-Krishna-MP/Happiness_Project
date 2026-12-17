import { requirePermission } from "@/server/auth/session";
import { db } from "@/server/db";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { templateAction, templateDeleteAction } from "../template-actions";

export const metadata = { title: "Message templates", robots: { index: false } };

export default async function Templates() {
  await requirePermission("enquiries.write");
  const rows = await db().messageTemplate.findMany({ orderBy: { name: "asc" } });
  const form = (t?: (typeof rows)[number]) => (<OpForm key={t?.id ?? "new"} action={templateAction} hidden={{ id: t?.id ?? "" }} submit={t ? "Save" : "Add template"} className="space-y-2">
    <label className="block text-xs font-semibold">Name<input name="name" required defaultValue={t?.name} maxLength={60} className={`${fieldCls} mt-1 font-normal`} /></label>
    <label className="block text-xs font-semibold">Message<textarea name="body" required rows={3} maxLength={1500} defaultValue={t?.body} className={`${fieldCls} mt-1 h-auto py-2 font-normal`} /></label></OpForm>);
  return (<div className="max-w-3xl"><h1 className="font-display text-4xl text-navy">Message templates</h1>
    <p className="text-sm text-navy/60">Use <code>{"{name}"}</code> and <code>{"{ref}"}</code>. On an enquiry, each template becomes a ready-to-send WhatsApp link. Messages are sent by you, never automatically.</p>
    <div className="mt-4 space-y-3">{rows.map((t) => <div key={t.id} className="rounded-2xl border border-navy/10 bg-white p-4">{form(t)}<OpForm action={templateDeleteAction} hidden={{ id: t.id }} submit="Delete" tone="ghost" className="mt-2" /></div>)}</div>
    <section className="mt-5 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">New template</h2><div className="mt-3">{form()}</div></section></div>);
}
