import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDate } from "@/lib/format";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { taskAction, taskDoneAction } from "../crm-actions";

export const metadata = { title: "Follow-ups", robots: { index: false } };

export default async function Tasks({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requirePermission("tasks.write"); const all = (await searchParams).show === "done";
  const tasks = await db().followUpTask.findMany({ where: all ? { doneAt: { isSet: true, not: null } } : nullOrMissing("doneAt"), orderBy: all ? { doneAt: "desc" } : { dueOn: "asc" }, take: 200, include: { enquiry: { select: { id: true, ref: true } }, booking: { select: { id: true, ref: true } } } });
  const today = new Date(); today.setUTCHours(0, 0, 0, 0); const todayStr = new Date().toISOString().slice(0, 10);
  return (<div className="max-w-3xl"><h1 className="font-display text-4xl text-navy">Follow-ups</h1>
    <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Add a follow-up</h2>
      <OpForm action={taskAction} submit="Add task" className="mt-3 grid gap-2 sm:grid-cols-4"><label className="text-xs sm:col-span-2">What to do<input name="title" required minLength={2} maxLength={200} placeholder="Call back about Munnar dates" className={fieldCls} /></label><label className="text-xs">Due<input type="date" name="dueOn" required defaultValue={todayStr} className={fieldCls} /></label><label className="text-xs">Enquiry / booking ref (optional)<input name="ref" maxLength={30} placeholder="HP-2026-000012" className={fieldCls} /></label></OpForm></section>
    <div className="mt-4 flex gap-2 text-sm"><Link href="/admin/tasks" className={`rounded-full px-3 py-1.5 font-semibold ${!all ? "bg-emerald text-white" : "bg-white"}`}>Open</Link><Link href="?show=done" className={`rounded-full px-3 py-1.5 font-semibold ${all ? "bg-emerald text-white" : "bg-white"}`}>Done</Link></div>
    <ul className="mt-3 divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-white">{tasks.map((t) => { const late = !t.doneAt && t.dueOn < today; return (
      <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span><b className={t.doneAt ? "line-through text-navy/50" : ""}>{t.title}</b><span className={`ml-2 text-xs ${late ? "font-bold text-coral-600" : "text-navy/60"}`}>{late ? "Overdue · " : ""}due {fmtDate(t.dueOn, true)}</span>{t.enquiry && <> · <Link className="text-xs font-semibold text-emerald" href={`/admin/enquiries/${t.enquiry.id}`}>{t.enquiry.ref}</Link></>}{t.booking && <> · <Link className="text-xs font-semibold text-emerald" href={`/admin/bookings/${t.booking.id}`}>{t.booking.ref}</Link></>}</span>
        <OpForm action={taskDoneAction} hidden={{ id: t.id, ...(t.doneAt ? { undo: "1" } : {}) }} submit={t.doneAt ? "Reopen" : "Mark done"} tone="ghost" /></li>); })}
      {tasks.length === 0 && <li className="p-8 text-center text-sm text-navy/60">{all ? "Nothing completed yet." : "All caught up."}</li>}</ul></div>);
}
