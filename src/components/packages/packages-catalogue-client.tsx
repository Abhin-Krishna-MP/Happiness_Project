"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { PackageCard } from "@/components/cards/package-card";
import type { Destination, PackageCategory, TourPackage } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const CATEGORIES: { key: PackageCategory | "all"; label: string }[] = [
  { key: "all", label: "All Journeys" },
  { key: "kerala", label: "Kerala" },
  { key: "india", label: "India" },
  { key: "honeymoon", label: "Honeymoon" },
  { key: "family", label: "Family" },
  { key: "group", label: "Group" },
  { key: "weekend", label: "Weekend" },
];

const BUDGETS = [
  { key: "all", label: "Any Budget" },
  { key: "under-10k", label: "Under ₹10,000" },
  { key: "10k-20k", label: "₹10,000 – ₹20,000" },
  { key: "20k-plus", label: "₹20,000+" },
] as const;

const DURATIONS = [
  { key: "all", label: "Any Duration" },
  { key: "short", label: "1–3 Days" },
  { key: "mid", label: "4–6 Days" },
  { key: "long", label: "7+ Days" },
] as const;

const STYLES = ["All Styles", "Comfort", "Premium", "Luxury"] as const;

const SORTS = {
  recommended: "Recommended",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  duration: "Duration: short to long",
} as const;
type SortKey = keyof typeof SORTS;

export function PackagesCatalogueClient({
  packages,
  destinations,
  initialCategory = "all",
  initialDestination = "all",
  initialDays = "all",
  initialSort = "recommended",
}: {
  packages: TourPackage[];
  destinations: Destination[];
  initialCategory?: string;
  initialDestination?: string;
  initialDays?: string;
  initialSort?: string;
}) {
  const [category, setCategory] = useState<PackageCategory | "all">(
    CATEGORIES.some((c) => c.key === initialCategory) ? (initialCategory as PackageCategory) : "all",
  );
  const [destination, setDestination] = useState<string>(initialDestination || "all");
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]["key"]>(
    initialDays === "short" ? "short" : initialDays === "long" ? "mid" : "all",
  );
  const [budget, setBudget] = useState<(typeof BUDGETS)[number]["key"]>("all");
  const [stylePref, setStylePref] = useState<(typeof STYLES)[number]>("All Styles");
  const [sort, setSort] = useState<SortKey>(initialSort in SORTS ? (initialSort as SortKey) : "recommended");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    const list = packages.filter((p) => {
      if (category !== "all" && !p.categories.includes(category)) return false;
      if (destination !== "all" && !p.destinationSlugs.includes(destination)) return false;
      if (duration === "short" && p.days > 3) return false;
      if (duration === "mid" && (p.days < 4 || p.days > 6)) return false;
      if (duration === "long" && p.days < 7) return false;
      if (budget !== "all") {
        const amt = p.startingPrice?.amount;
        if (amt == null) return false;
        if (budget === "under-10k" && amt >= 10000) return false;
        if (budget === "10k-20k" && (amt < 10000 || amt > 20000)) return false;
        if (budget === "20k-plus" && amt < 20000) return false;
      }
      return true;
    });

    const price = (p: TourPackage) => p.startingPrice?.amount ?? Number.POSITIVE_INFINITY;
    return [...list].sort((a, b) => {
      if (sort === "price-asc") return price(a) - price(b);
      if (sort === "price-desc") return (b.startingPrice?.amount ?? -1) - (a.startingPrice?.amount ?? -1);
      if (sort === "duration") return a.days - b.days;
      return Number(b.featured) - Number(a.featured);
    });
  }, [packages, category, destination, duration, budget, sort]);

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    (destination !== "all" ? 1 : 0) +
    (duration !== "all" ? 1 : 0) +
    (budget !== "all" ? 1 : 0) +
    (stylePref !== "All Styles" ? 1 : 0);

  const resetAll = () => {
    setCategory("all");
    setDestination("all");
    setDuration("all");
    setBudget("all");
    setStylePref("All Styles");
    setSort("recommended");
  };

  const chipCls = (active: boolean) =>
    cn(
      "min-h-[40px] shrink-0 rounded-full px-4 text-xs font-semibold transition",
      active ? "bg-emerald text-ivory shadow-soft" : "bg-white text-navy ring-1 ring-navy/10 hover:ring-teal/50",
    );

  const selectCls =
    "h-11 rounded-full border border-navy/15 bg-white px-4 text-xs font-semibold text-navy outline-none focus:border-teal";

  return (
    <section className="container py-10 sm:py-16">
      {/* Category pill rail + Mobile Filters trigger */}
      <div className="flex items-center justify-between gap-3">
        <div className="no-scrollbar -mx-4 flex flex-1 gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {CATEGORIES.map((c) => (
            <button key={c.key} type="button" onClick={() => setCategory(c.key)} className={chipCls(category === c.key)}>
              {c.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full bg-white px-4 text-xs font-bold text-navy shadow-soft ring-1 ring-navy/10 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4 text-teal" />
          Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
        </button>
      </div>

      {/* Desktop multi-filter bar */}
      <div className="mt-5 hidden flex-wrap items-center gap-3 rounded-2xl border border-navy/10 bg-white/75 p-4 shadow-soft lg:flex">
        <label className="flex items-center gap-2 text-xs font-semibold text-navy/70">
          <span>Destination</span>
          <select value={destination} onChange={(e) => setDestination(e.target.value)} className={selectCls}>
            <option value="all">All Destinations</option>
            {destinations.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs font-semibold text-navy/70">
          <span>Duration</span>
          <select value={duration} onChange={(e) => setDuration(e.target.value as typeof duration)} className={selectCls}>
            {DURATIONS.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs font-semibold text-navy/70">
          <span>Budget</span>
          <select value={budget} onChange={(e) => setBudget(e.target.value as typeof budget)} className={selectCls}>
            {BUDGETS.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs font-semibold text-navy/70">
          <span>Stay Style</span>
          <select value={stylePref} onChange={(e) => setStylePref(e.target.value as typeof stylePref)} className={selectCls}>
            {STYLES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <div className="ml-auto flex items-center gap-3">
          {activeFilterCount > 0 && (
            <button type="button" onClick={resetAll} className="text-xs font-bold text-coral-600 hover:underline">
              Reset ({activeFilterCount})
            </button>
          )}
          <label className="flex items-center gap-2 text-xs font-semibold text-navy/70">
            <span>Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectCls}>
              {(Object.keys(SORTS) as SortKey[]).map((k) => (
                <option key={k} value={k}>
                  {SORTS[k]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {stylePref !== "All Styles" && (
        <p className="mt-3 text-xs font-medium text-teal">
          Showing journeys adaptable to <strong>{stylePref}</strong> accommodation preferences — exact properties are confirmed in your quotation.
        </p>
      )}

      {/* Results grid */}
      {filtered.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <PackageCard key={p.slug} p={p} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-xl2 bg-white p-10 text-center shadow-soft">
          <p className="font-display text-3xl text-navy">No ready-made package matches those exact filters.</p>
          <p className="mt-2 text-sm text-navy-500">
            Every itinerary can be tailored — try clearing a filter or build a custom route from scratch.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={resetAll} className="btn-ghost">
              Reset Filters
            </button>
            <Link href="/plan" className="btn-coral">
              Build a Custom Route
            </Link>
          </div>
        </div>
      )}

      <p className="mt-8 text-xs text-navy-500">
        Sample prices shown are illustrative for presentation and are not official quotations. Final pricing is confirmed by our team after reviewing your dates and preferences.
      </p>

      {/* Mobile Filter Bottom Sheet */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-[80] flex items-end lg:hidden" role="dialog" aria-modal="true" aria-label="Filter tour packages">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFiltersOpen(false)}
              className="fixed inset-0 bg-emerald-950/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
              className="relative z-10 w-full rounded-t-3xl bg-ivory-50 p-5 text-navy shadow-lift pb-safe"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold">Filter &amp; Sort Packages</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-navy/15 bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                  Destination
                  <select value={destination} onChange={(e) => setDestination(e.target.value)} className={`${selectCls} mt-1.5 w-full`}>
                    <option value="all">All Destinations</option>
                    {destinations.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Duration
                    <select value={duration} onChange={(e) => setDuration(e.target.value as typeof duration)} className={`${selectCls} mt-1.5 w-full`}>
                      {DURATIONS.map((d) => (
                        <option key={d.key} value={d.key}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Budget
                    <select value={budget} onChange={(e) => setBudget(e.target.value as typeof budget)} className={`${selectCls} mt-1.5 w-full`}>
                      {BUDGETS.map((b) => (
                        <option key={b.key} value={b.key}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                  Sort by
                  <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={`${selectCls} mt-1.5 w-full`}>
                    {(Object.keys(SORTS) as SortKey[]).map((k) => (
                      <option key={k} value={k}>
                        {SORTS[k]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-6 flex gap-2 pb-3">
                <button type="button" onClick={resetAll} className="btn-ghost px-5 text-xs">
                  Reset
                </button>
                <button type="button" onClick={() => setMobileFiltersOpen(false)} className="btn-coral flex-1 text-xs">
                  Show {filtered.length} Package{filtered.length === 1 ? "" : "s"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
