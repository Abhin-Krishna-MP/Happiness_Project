"use client";

import { useEffect } from "react";
import { Heart, MessageCircle, Scale, Send } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import type { TourPackage } from "@/lib/content/types";
import { cn } from "@/lib/utils";

export function PackageActionsClient({ pkg }: { pkg: TourPackage }) {
  const { isWishlisted, toggleWishlist, compareSlugs, toggleCompare, trackView, openEnquiry, openWhatsappPreview } = useSiteState();

  const saved = isWishlisted("package", pkg.slug);
  const comparing = compareSlugs.includes(pkg.slug);

  useEffect(() => {
    trackView({
      kind: "package",
      slug: pkg.slug,
      title: pkg.title,
      subtitle: `${pkg.days}D/${pkg.nights}N · ${pkg.locationLabel}`,
      href: `/packages/${pkg.slug}`,
      imageSrc: pkg.image.src,
    });
  }, [pkg.slug, pkg.title, pkg.days, pkg.nights, pkg.locationLabel, pkg.image.src, trackView]);

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => openEnquiry({ kind: "TOUR", packageSlug: pkg.slug, destination: pkg.locationLabel })}
        className="btn-coral w-full"
      >
        <Send className="h-4 w-4" />
        Send an Enquiry
      </button>

      <button
        type="button"
        onClick={() =>
          openWhatsappPreview(
            `Hello Happiness Projects,\n\nI am interested in the following tour package.\nPackage: ${pkg.title} (${pkg.days}D/${pkg.nights}N)\nTravel date:\nTravellers:\n\nPlease share further details.`,
            pkg.title,
          )
        }
        className="btn-primary w-full"
      >
        <MessageCircle className="h-4 w-4" />
        WhatsApp Enquiry
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() =>
            toggleWishlist({
              kind: "package",
              slug: pkg.slug,
              title: pkg.title,
              subtitle: `${pkg.days}D/${pkg.nights}N · ${pkg.locationLabel}`,
              href: `/packages/${pkg.slug}`,
              imageSrc: pkg.image.src,
            })
          }
          className={cn(
            "btn min-h-[42px] border px-3 text-xs",
            saved ? "border-coral bg-coral-100 text-coral-600" : "border-navy/15 bg-white text-navy",
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", saved && "fill-coral")} />
          {saved ? "Saved" : "Save"}
        </button>

        <button
          type="button"
          onClick={() => toggleCompare(pkg.slug)}
          className={cn(
            "btn min-h-[42px] border px-3 text-xs",
            comparing ? "border-emerald bg-emerald text-ivory" : "border-navy/15 bg-white text-navy",
          )}
        >
          <Scale className="h-3.5 w-3.5" />
          {comparing ? "Comparing" : "Compare"}
        </button>
      </div>
    </div>
  );
}
