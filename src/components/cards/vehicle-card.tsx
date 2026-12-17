"use client";

import Link from "next/link";
import { ArrowUpRight, Heart, Users } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import type { Vehicle } from "@/lib/content/types";
import { useI18n } from "@/lib/i18n/context";
import { cn, inr } from "@/lib/utils";

export function VehicleCard({ v, className }: { v: Vehicle; className?: string }) {
  const { isWishlisted, toggleWishlist } = useSiteState();
  const { t } = useI18n();
  const saved = isWishlisted("vehicle", v.slug);

  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-soft transition-shadow duration-500 hover:shadow-lift", className)}>
      <div className="relative aspect-[16/10] overflow-hidden">
        <SmartImage
          image={v.image}
          sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
          className="absolute inset-0"
          imgClassName="group-hover:scale-105"
        />
        {v.image.representative && (
          <span className="absolute bottom-3 left-3 rounded-full bg-evergreen/75 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur">
            Representative photo
          </span>
        )}
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
          {v.status === "maintenance" && (
            <span className="rounded-full bg-coral px-2.5 py-1 text-[10px] font-bold text-white">
              Under maintenance
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              toggleWishlist({
                kind: "vehicle",
                slug: v.slug,
                title: v.name,
                subtitle: `Up to ${v.seats} passengers`,
                href: `/fleet/${v.slug}`,
                imageSrc: v.image.src,
              })
            }
            aria-label={`${saved ? "Remove from" : "Save to"} wishlist: ${v.name}`}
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

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy">
            <Link href={`/fleet/${v.slug}`} className="after:absolute after:inset-0">
              {v.name}
            </Link>
          </h3>
          <ArrowUpRight className="h-5 w-5 text-navy/40 transition-colors group-hover:text-coral" />
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-teal">
          <Users className="h-4 w-4" />
          Up to {v.seats} passengers
        </p>
        <p className="mt-2 text-sm text-navy-500">{v.summary}</p>
        <div className="mt-auto flex items-center justify-between pt-4 text-xs">
          <span className="font-semibold text-navy">
            {v.startingPrice ? `From ${inr(v.startingPrice.amount)}` : "Quoted per trip"}
          </span>
          <span className="text-navy/60">{t.common.confirmedOnEnquiry}</span>
        </div>
      </div>
    </article>
  );
}
