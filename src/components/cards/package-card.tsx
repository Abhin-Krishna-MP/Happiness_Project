"use client";

import Link from "next/link";
import { ArrowUpRight, Clock, Heart, Scale } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import type { TourPackage } from "@/lib/content/types";
import { useI18n } from "@/lib/i18n/context";
import { cn, inr } from "@/lib/utils";

export function PackageCard({ p, className, tall = false }: { p: TourPackage; className?: string; tall?: boolean }) {
  const { isWishlisted, toggleWishlist, compareSlugs, toggleCompare } = useSiteState();
  const { t } = useI18n();
  const saved = isWishlisted("package", p.slug);
  const comparing = compareSlugs.includes(p.slug);

  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-soft transition-shadow duration-500 hover:shadow-lift", className)}>
      <div className={cn("relative overflow-hidden", tall ? "aspect-[4/5]" : "aspect-[4/3]")}>
        <SmartImage
          image={p.image}
          sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
          className="absolute inset-0"
          imgClassName="group-hover:scale-[1.06]"
        />
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3.5">
          <span className="rounded-full bg-ivory/92 px-3 py-1 text-[11px] font-semibold text-navy backdrop-blur">
            {p.locationLabel}
          </span>
          <div className="flex items-center gap-1.5">
            {p.featured && (
              <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-navy">
                Featured
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                toggleWishlist({
                  kind: "package",
                  slug: p.slug,
                  title: p.title,
                  subtitle: `${p.days}D/${p.nights}N · ${p.locationLabel}`,
                  href: `/packages/${p.slug}`,
                  imageSrc: p.image.src,
                })
              }
              aria-label={`${saved ? "Remove from" : "Save to"} wishlist: ${p.title}`}
              aria-pressed={saved}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full backdrop-blur transition",
                saved ? "bg-coral text-white" : "bg-evergreen/60 text-white hover:bg-evergreen",
              )}
            >
              <Heart className={cn("h-4 w-4", saved && "fill-white")} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-teal">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {p.days} Days / {p.nights} Night{p.nights === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={() => toggleCompare(p.slug)}
            aria-pressed={comparing}
            className={cn(
              "relative z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
              comparing ? "bg-emerald text-ivory" : "bg-ivory text-navy/80 hover:bg-cream",
            )}
          >
            <Scale className="h-3 w-3" />
            {comparing ? t.compare.addedCompare : t.compare.addCompare}
          </button>
        </div>

        <h3 className="mt-2.5 font-display text-[1.65rem] font-semibold leading-tight text-navy">
          <Link href={`/packages/${p.slug}`} className="after:absolute after:inset-0">
            {p.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-navy-500">{p.highlights.join(" · ")}</p>

        <div className="mt-auto flex items-end justify-between pt-5">
          <div>
            {p.startingPrice ? (
              <>
                <p className="text-[11px] uppercase tracking-wider text-navy-500">Starting from</p>
                <p className="text-lg font-bold text-navy">
                  {inr(p.startingPrice.amount)}
                  <span className="text-xs font-medium text-navy-500"> /person</span>
                </p>
                {p.startingPrice.illustrative && (
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-coral-600">
                    {t.common.illustrativePrice}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm font-semibold text-navy">{t.common.requestQuote}</p>
            )}
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory text-navy transition-all duration-500 group-hover:bg-emerald group-hover:text-ivory">
            <ArrowUpRight className="h-5 w-5" />
          </span>
        </div>
      </div>
    </article>
  );
}
