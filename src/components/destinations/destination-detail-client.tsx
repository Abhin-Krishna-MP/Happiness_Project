"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, Calendar, Car, Check, Clock, Heart, MapPin, MessageCircle, Send, Sun } from "lucide-react";
import { PackageCard } from "@/components/cards/package-card";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import type { DestinationEditorial } from "@/lib/content/editorial";
import type { Destination, TourPackage, Vehicle } from "@/lib/content/types";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

export function DestinationDetailClient({
  dest,
  editorial,
  matchingPackages,
  nearbyDestinations,
  vehicles,
}: {
  dest: Destination;
  editorial?: DestinationEditorial;
  matchingPackages: TourPackage[];
  nearbyDestinations: Destination[];
  vehicles: Vehicle[];
}) {
  const { isWishlisted, toggleWishlist, trackView, openEnquiry, openWhatsappPreview } = useSiteState();
  const { destinationName, destinationSummary } = useI18n();
  const saved = isWishlisted("destination", dest.slug);

  useEffect(() => {
    trackView({
      kind: "destination",
      slug: dest.slug,
      title: dest.name,
      subtitle: `${dest.state} · ~${dest.approxKmFromThrissur} km from Thrissur`,
      href: `/destinations/${dest.slug}`,
      imageSrc: dest.image.src,
    });
  }, [dest.slug, dest.name, dest.state, dest.approxKmFromThrissur, dest.image.src, trackView]);

  const gallery = editorial?.gallery?.length ? editorial.gallery : [dest.image];

  return (
    <div className="container space-y-16 py-12 sm:py-16">
      {/* Quick Metadata & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="flex items-center gap-2 font-semibold text-navy">
            <MapPin className="h-4 w-4 text-teal" /> {dest.state} (~{dest.approxKmFromThrissur} km from Thrissur)
          </span>
          {editorial && (
            <span className="flex items-center gap-2 font-semibold text-navy">
              <Clock className="h-4 w-4 text-teal" /> Recommended: {editorial.recommendedDuration}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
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
            className={cn(
              "btn min-h-[42px] border px-4 text-xs",
              saved ? "border-coral bg-coral-100 text-coral-600" : "border-navy/15 bg-ivory text-navy",
            )}
          >
            <Heart className={cn("h-4 w-4", saved && "fill-coral")} />
            {saved ? "Saved" : "Save Destination"}
          </button>
          <button
            type="button"
            onClick={() => openEnquiry({ kind: "TOUR", destination: dest.name })}
            className="btn-coral min-h-[42px] px-5 text-xs"
          >
            <Send className="h-3.5 w-3.5" />
            Plan Trip to {dest.name}
          </button>
          <button
            type="button"
            onClick={() =>
              openWhatsappPreview(
                `Hello Happiness Projects,\n\nI would like to plan a visit to ${dest.name}.\nPreferred dates:\nTravellers:\n\nPlease suggest itineraries and transport options.`,
                dest.name,
              )
            }
            className="btn-ghost min-h-[42px] px-4 text-xs"
          >
            <MessageCircle className="h-4 w-4 text-[#1f9d55]" />
            WhatsApp
          </button>
        </div>
      </div>

      {/* Overview, Best Season & Things To Do */}
      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-8">
          <div>
            <p className="eyebrow text-teal">Overview</p>
            <h2 className="mt-2 font-display text-4xl text-navy">
              Experiencing {destinationName(dest.slug, dest.name)}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-navy-500">
              {destinationSummary(dest.slug, dest.summary)}
            </p>
          </div>

          {editorial && (
            <div>
              <h3 className="font-display text-3xl text-navy">Things to do &amp; highlights</h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {editorial.thingsToDo.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 rounded-2xl bg-white p-4 text-sm text-navy shadow-soft">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="space-y-5">
          {editorial && (
            <div className="rounded-2xl bg-emerald p-6 text-ivory shadow-lift">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-300">
                <Sun className="h-4 w-4" /> Best Time to Visit
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ivory/90">{editorial.bestSeason}</p>
              <div className="mt-5 border-t border-white/15 pt-4">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-300">
                  <Calendar className="h-4 w-4" /> Recommended Stay
                </p>
                <p className="mt-1 font-display text-2xl text-white">{editorial.recommendedDuration}</p>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-white p-6 shadow-soft">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal">
              <Car className="h-4 w-4" /> Transport Options
            </p>
            <p className="mt-2 text-sm text-navy-500">
              Private transfers from Thrissur, Kochi Airport, or any Kerala city with experienced local drivers:
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {vehicles.slice(0, 4).map((v) => (
                <li key={v.slug} className="flex items-center justify-between border-b border-navy/5 pb-2">
                  <Link href={`/fleet/${v.slug}`} className="font-semibold text-navy hover:text-teal">
                    {v.name}
                  </Link>
                  <span className="text-xs text-navy-500">Up to {v.seats} seats</span>
                </li>
              ))}
            </ul>
            <Link href="/fleet" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-coral-600 hover:underline">
              Explore full fleet <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>

      {/* Photo Gallery */}
      <section>
        <h2 className="font-display text-3xl text-navy">Gallery</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((img, i) => (
            <div key={i} className="overflow-hidden rounded-2xl shadow-soft">
              <SmartImage image={img} sizes="(min-width:1024px) 33vw, 100vw" className="aspect-[16/10]" />
            </div>
          ))}
        </div>
      </section>

      {/* Matching Packages */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-teal">Curated Routes</p>
            <h2 className="mt-1 font-display text-4xl text-navy">Tour packages featuring {dest.name}</h2>
          </div>
          <Link href={`/plan?stops=${encodeURIComponent(dest.name)}`} className="btn-primary text-xs">
            Build Custom Route with {dest.name}
          </Link>
        </div>
        {matchingPackages.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {matchingPackages.map((p) => (
              <PackageCard key={p.slug} p={p} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl bg-white p-8 shadow-soft">
            <p className="text-navy-500">
              We craft custom itineraries to {dest.name} tailored to your dates, pickup city, and group size.
            </p>
            <button
              type="button"
              onClick={() => openEnquiry({ kind: "TOUR", destination: dest.name })}
              className="btn-coral mt-4"
            >
              Request Custom {dest.name} Plan
            </button>
          </div>
        )}
      </section>

      {/* Nearby Destinations */}
      {nearbyDestinations.length > 0 && (
        <section>
          <h2 className="font-display text-3xl text-navy">Often combined with</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {nearbyDestinations.map((n) => (
              <Link
                key={n.slug}
                href={`/destinations/${n.slug}`}
                className="group relative block aspect-[16/10] overflow-hidden rounded-2xl text-white shadow-soft"
              >
                <SmartImage image={n.image} sizes="360px" className="absolute inset-0" imgClassName="group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-evergreen/85 to-transparent" />
                <span className="absolute bottom-4 left-4 right-4">
                  <span className="block font-display text-2xl">{n.name}</span>
                  <span className="line-clamp-1 text-xs text-ivory/80">{n.summary}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
