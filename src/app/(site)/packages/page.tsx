import type { Metadata } from "next";
import Link from "next/link";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { PackageCard } from "@/components/cards/package-card";
import { PageHero } from "@/components/ui/page-hero";
import type { PackageCategory } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const CATS: { key: PackageCategory | "all"; label: string }[] = [
  { key: "all", label: "All" }, { key: "kerala", label: "Kerala" }, { key: "india", label: "India" }, { key: "honeymoon", label: "Honeymoon" },
  { key: "family", label: "Family" }, { key: "group", label: "Group" }, { key: "weekend", label: "Weekend" },
];
const SORTS = { recommended: "Recommended", "price-asc": "Price: low to high", "price-desc": "Price: high to low", duration: "Duration" } as const;
type Sort = keyof typeof SORTS;
type SP = Promise<{ category?: string; destination?: string; sort?: string; days?: string }>;

export const metadata: Metadata = {
  title: "Tour Packages from Thrissur — Kerala & India Tours",
  description: "Munnar, Alleppey, Wayanad, Thekkady and Goa tour packages from Thrissur. Family, honeymoon, group and weekend trips, fully customisable.",
  alternates: { canonical: "/packages" },
};

export default async function PackagesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [all, dests] = await Promise.all([content.listPackages(), content.listDestinations()]);
  const category = CATS.some((c) => c.key === sp.category) ? (sp.category as PackageCategory) : "all";
  const sort: Sort = sp.sort && sp.sort in SORTS ? (sp.sort as Sort) : "recommended";
  const days = sp.days === "short" || sp.days === "long" ? sp.days : undefined;
  const dest = dests.find((d) => d.slug === sp.destination);

  let list = all.filter((p) => (category === "all" || p.categories.includes(category)) && (!dest || p.destinationSlugs.includes(dest.slug)));
  if (days) list = list.filter((p) => (days === "short" ? p.days <= 3 : p.days > 3));
  const price = (p: (typeof all)[number]) => p.startingPrice?.amount ?? Number.POSITIVE_INFINITY;
  if (sort === "price-asc") list = [...list].sort((a, b) => price(a) - price(b));
  if (sort === "price-desc") list = [...list].sort((a, b) => (b.startingPrice?.amount ?? -1) - (a.startingPrice?.amount ?? -1));
  if (sort === "duration") list = [...list].sort((a, b) => a.days - b.days);
  if (sort === "recommended") list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured));

  const href = (patch: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const merged = { category: category === "all" ? undefined : category, destination: dest?.slug, sort: sort === "recommended" ? undefined : sort, days, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && v !== "all" && q.set(k, v));
    const s = q.toString();
    return `/packages${s ? `?${s}` : ""}`;
  };
  const chip = (active: boolean) => cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors", active ? "bg-navy text-ivory" : "bg-white text-navy ring-1 ring-navy/10 hover:ring-navy/30");

  return (
    <>
      <PageHero eyebrow="Journeys" title={dest ? <>Journeys to <em>{dest.name}</em></> : <>Tour packages, <em>made to be tailored.</em></>} intro="Start with one of our journeys and we'll adjust dates, stops, stays and vehicle around you." image={dest?.image ?? media.backwaters2} crumbs={[{ label: "Packages", href: "/packages" }]} />
      <section className="container py-12 sm:py-16">
        <div className="space-y-4">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">{CATS.map((c) => <Link key={c.key} href={href({ category: c.key })} className={chip(category === c.key)}>{c.label}</Link>)}</div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-1 font-semibold text-navy/70">Duration</span>
            <Link href={href({ days: undefined })} className={chip(!days)}>Any</Link>
            <Link href={href({ days: "short" })} className={chip(days === "short")}>Up to 3 days</Link>
            <Link href={href({ days: "long" })} className={chip(days === "long")}>4+ days</Link>
            <span className="ml-auto flex flex-wrap items-center gap-2"><span className="font-semibold text-navy/70">Sort</span>
              {(Object.keys(SORTS) as Sort[]).map((k) => <Link key={k} href={href({ sort: k })} className={chip(sort === k)}>{SORTS[k]}</Link>)}
            </span>
          </div>
          {dest && <p className="text-sm text-navy-500">Showing journeys including <strong>{dest.name}</strong>. <Link href={href({ destination: undefined })} className="font-semibold text-forest underline">Clear</Link></p>}
        </div>
        {list.length ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <PackageCard key={p.slug} p={p} />)}</div>
        ) : (
          <div className="mt-10 rounded-xl2 bg-white p-10 text-center shadow-soft">
            <p className="font-display text-3xl text-navy">No ready-made journey matches yet.</p>
            <p className="mt-2 text-navy-500">We arrange custom trips anywhere in India — tell us where you&rsquo;d like to go.</p>
            <Link href="/#plan" className="btn-primary mt-6">Plan a custom trip</Link>
          </div>
        )}
        <p className="mt-8 text-xs text-navy-500">Sample prices are illustrative and are not quotations. Final prices are confirmed by our team.</p>
      </section>
    </>
  );
}
