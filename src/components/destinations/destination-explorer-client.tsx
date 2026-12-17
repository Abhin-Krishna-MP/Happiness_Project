"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Compass, Heart, MapPin, Search, Sparkles } from "lucide-react";
import { RouteOrb } from "@/components/home/route-orb";
import type { MapSlug } from "@/components/home/kerala-map-data";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import { DESTINATION_EDITORIAL } from "@/lib/content/editorial";
import type { Destination, TourPackage } from "@/lib/content/types";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Hills", "Backwaters", "Coast", "Waterfalls & Wildlife", "Heritage", "Across India"] as const;

export function DestinationExplorerClient({
  destinations,
  packages,
}: {
  destinations: Destination[];
  packages: TourPackage[];
}) {
  const { isWishlisted, toggleWishlist, openEnquiry } = useSiteState();
  const { destinationName, destinationSummary } = useI18n();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [selectedSlug, setSelectedSlug] = useState<string>("munnar");

  const keralaDests = useMemo(() => destinations.filter((d) => d.scope === "kerala"), [destinations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter((d) => {
      const ed = DESTINATION_EDITORIAL[d.slug];
      if (category !== "All" && ed?.category !== category) return false;
      if (!q) return true;
      return `${d.name} ${d.state} ${d.summary} ${ed?.experiences.join(" ") ?? ""}`.toLowerCase().includes(q);
    });
  }, [destinations, query, category]);

  const activeDest = destinations.find((d) => d.slug === selectedSlug) ?? keralaDests[0] ?? destinations[0];
  const activeEd = activeDest ? DESTINATION_EDITORIAL[activeDest.slug] : undefined;

  return (
    <div className="container space-y-16 py-12 sm:py-16">
      {/* Interactive 3D Map + Live Inspector */}
      <section className="overflow-hidden rounded-xl3 bg-emerald p-6 text-ivory shadow-lift sm:p-10 grain">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <p className="eyebrow text-gold-300">Interactive Kerala Explorer</p>
            <h2 className="mt-3 font-display text-4xl font-medium text-white sm:text-5xl">
              Explore Kerala by <em className="italic text-gold-300">landscape &amp; mood.</em>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ivory/80">
              Drag the 3D Kerala map to orbit, hover over districts, or tap any destination marker to inspect seasons, experiences, and matching packages.
            </p>

            {activeDest && (
              <div className="mt-6 rounded-2xl border border-white/15 bg-evergreen/60 p-5 backdrop-blur-md">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gold-300">
                      {activeEd?.category ?? activeDest.state} · {activeEd?.recommendedDuration ?? "2–3 Days"}
                    </p>
                    <h3 className="mt-1 font-display text-3xl text-white">
                      {destinationName(activeDest.slug, activeDest.name)}
                    </h3>
                  </div>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-ivory/90">
                    ~{activeDest.approxKmFromThrissur} km from Thrissur
                  </span>
                </div>
                <p className="mt-2 text-sm text-ivory/80">
                  {destinationSummary(activeDest.slug, activeDest.summary)}
                </p>
                {activeEd && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeEd.experiences.map((exp) => (
                      <span key={exp} className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-ivory">
                        {exp}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Link href={`/destinations/${activeDest.slug}`} className="btn-coral min-h-[42px] px-5 text-xs">
                    View Destination Guide <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEnquiry({ kind: "TOUR", destination: activeDest.name })}
                    className="btn-ghost-light min-h-[42px] px-4 text-xs"
                  >
                    Enquire for {activeDest.name}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="mx-auto w-full max-w-[440px]">
            <RouteOrb
              destinations={keralaDests}
              reduce={false}
              activeSlug={keralaDests.some((d) => d.slug === selectedSlug) ? selectedSlug : "munnar"}
              onSelect={(slug: MapSlug) => setSelectedSlug(slug)}
              allowPreviewCard={false}
            />
          </div>
        </div>
      </section>

      {/* Search & Category Filter Bar */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <label className="relative block w-full md:max-w-md">
            <span className="sr-only">Search destinations</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-teal" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Munnar, waterfalls, beaches, heritage…"
              className="h-12 w-full rounded-full border border-navy/15 bg-white pl-11 pr-5 text-sm text-navy shadow-soft outline-none focus:border-teal"
            />
          </label>

          <div role="tablist" aria-label="Filter destinations by category" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                role="tab"
                aria-selected={category === cat}
                onClick={() => setCategory(cat)}
                className={cn(
                  "min-h-[40px] shrink-0 rounded-full px-4 text-xs font-semibold transition",
                  category === cat
                    ? "bg-emerald text-ivory shadow-soft"
                    : "bg-white text-navy ring-1 ring-navy/10 hover:ring-teal/50",
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Photography Destination Cards */}
        {filtered.length === 0 ? (
          <div className="rounded-xl2 bg-white p-10 text-center shadow-soft">
            <p className="font-display text-3xl text-navy">No destinations matched &ldquo;{query}&rdquo;.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
              className="btn-primary mt-4"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((dest) => {
              const ed = DESTINATION_EDITORIAL[dest.slug];
              const saved = isWishlisted("destination", dest.slug);
              const pkgCount = packages.filter((p) => p.destinationSlugs.includes(dest.slug)).length;

              return (
                <article
                  key={dest.slug}
                  className="group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-soft transition-shadow duration-500 hover:shadow-lift"
                >
                  <div className="relative aspect-[16/11] overflow-hidden">
                    <SmartImage
                      image={dest.image}
                      sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                      className="absolute inset-0"
                      imgClassName="group-hover:scale-[1.06]"
                    />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-evergreen/80 via-transparent to-transparent" />
                    <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
                      <span className="rounded-full bg-ivory/92 px-3 py-1 text-[11px] font-bold text-navy backdrop-blur">
                        {ed?.category ?? dest.state}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          toggleWishlist({
                            kind: "destination",
                            slug: dest.slug,
                            title: dest.name,
                            subtitle: dest.summary,
                            href: `/destinations/${dest.slug}`,
                            imageSrc: dest.image.src,
                          })
                        }
                        aria-label={`${saved ? "Remove from" : "Save to"} wishlist: ${dest.name}`}
                        aria-pressed={saved}
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-full backdrop-blur transition",
                          saved ? "bg-coral text-white" : "bg-evergreen/60 text-white hover:bg-evergreen",
                        )}
                      >
                        <Heart className={cn("h-4 w-4", saved && "fill-white")} />
                      </button>
                    </div>

                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gold-300">
                        <MapPin className="h-3 w-3" /> {dest.state} · {ed?.recommendedDuration ?? "2–3 Days"}
                      </p>
                      <h3 className="mt-1 font-display text-3xl font-medium">
                        <Link href={`/destinations/${dest.slug}`} className="after:absolute after:inset-0">
                          {destinationName(dest.slug, dest.name)}
                        </Link>
                      </h3>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-sm leading-relaxed text-navy-500">
                      {destinationSummary(dest.slug, dest.summary)}
                    </p>
                    {ed && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {ed.experiences.slice(0, 3).map((exp) => (
                          <span key={exp} className="inline-flex items-center gap-1 rounded-full bg-ivory px-2.5 py-1 text-[11px] font-semibold text-emerald">
                            <Sparkles className="h-3 w-3 text-teal" />
                            {exp}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto flex items-center justify-between border-t border-navy/5 pt-4 text-xs font-semibold text-navy">
                      <span className="flex items-center gap-1.5 text-teal">
                        <Compass className="h-3.5 w-3.5" />
                        {pkgCount > 0 ? `${pkgCount} curated package${pkgCount > 1 ? "s" : ""}` : "Custom journeys available"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-coral-600">
                        Explore <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
