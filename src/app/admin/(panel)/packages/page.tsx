import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";

export const metadata = { title: "Packages", robots: { index: false } };
const TONE = { PUBLISHED: "bg-emerald/10 text-emerald", DRAFT: "bg-gold/30 text-navy", ARCHIVED: "bg-navy/10 text-navy/60" } as const;

export default async function Packages() {
  const user = await requirePermission("packages.read");
  const rows = await db().tourPackage.findMany({ where: nullOrMissing("deletedAt"), orderBy: [{ sort: "asc" }, { title: "asc" }] });
  return (<div><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-4xl text-navy">Packages</h1>{can(user.role, "packages.write") && <Link href="/admin/packages/new" className="btn-primary !h-10 !px-4 text-sm">+ New package</Link>}</div>
    <p className="mt-1 text-sm text-navy/60">Only “Published” packages appear on the website. Prices marked illustrative are shown as such to visitors.</p>
    <div className="mt-4 overflow-x-auto rounded-2xl border border-navy/10 bg-white"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-ivory-100 text-xs uppercase tracking-wide text-navy/60"><tr><th className="p-3">Package</th><th className="p-3">Length</th><th className="p-3">From (₹)</th><th className="p-3">Status</th></tr></thead>
      <tbody className="divide-y divide-navy/10">{rows.map((p) => <tr key={p.id} className="hover:bg-ivory/60"><td className="p-3 font-semibold"><Link className="text-emerald hover:underline" href={`/admin/packages/${p.id}`}>{p.title}</Link>{p.featured && <span className="ml-2 text-xs text-gold">★ featured</span>}</td><td className="p-3">{p.days}D / {p.nights}N</td><td className="p-3">{p.startingPrice ? Number(p.startingPrice).toLocaleString("en-IN") : "—"}{p.priceIsIllustrative && p.startingPrice ? " (illustrative)" : ""}</td><td className="p-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[p.status]}`}>{p.status.toLowerCase()}</span></td></tr>)}</tbody></table></div></div>);
}
