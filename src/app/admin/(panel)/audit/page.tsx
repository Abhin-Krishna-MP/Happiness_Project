import { requirePermission } from "@/server/auth/session";
import { db } from "@/server/db";
import { fmtDateTime } from "@/lib/format";

export const metadata = { title: "Audit log", robots: { index: false } };

export default async function Audit({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("audit.read"); const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const rows = await db().auditLog.findMany({ where: q ? { OR: [{ action: { contains: q, mode: "insensitive" } }, { entityType: { contains: q, mode: "insensitive" } }, { entityId: q }] } : {}, orderBy: { createdAt: "desc" }, take: 200 });
  const names = new Map((await db().adminUser.findMany({ where: { id: { in: rows.map((r) => r.actorId).filter((x): x is string => !!x) } }, select: { id: true, name: true } })).map((u) => [u.id, u.name]));
  return (<div><h1 className="font-display text-4xl text-navy">Audit log</h1><p className="text-sm text-navy/60">Append-only record of sign-ins, changes and denied actions. Latest 200.</p>
    <form className="mt-4 flex gap-2" role="search"><input name="q" defaultValue={q} placeholder="Filter by action, entity type or id" aria-label="Filter audit log" className="h-10 min-w-0 flex-1 rounded-lg border border-navy/15 bg-white px-3 text-sm" /><button className="btn-primary !h-10 !px-4 text-sm">Filter</button></form>
    <div className="mt-4 overflow-x-auto rounded-2xl border border-navy/10 bg-white"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-ivory-100 text-xs uppercase tracking-wide text-navy/60"><tr><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">Action</th><th className="p-3">Entity</th></tr></thead>
      <tbody className="divide-y divide-navy/10">{rows.map((r) => <tr key={r.id}><td className="p-3 whitespace-nowrap">{fmtDateTime(r.createdAt)}</td><td className="p-3">{r.actorId ? names.get(r.actorId) ?? "staff" : "system / public"}</td><td className="p-3 font-semibold">{r.action}</td><td className="p-3 text-navy/70">{r.entityType} <span className="text-xs">{r.entityId.slice(0, 10)}</span></td></tr>)}</tbody></table></div></div>);
}
