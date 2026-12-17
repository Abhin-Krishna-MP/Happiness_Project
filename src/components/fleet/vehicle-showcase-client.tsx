"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Armchair, ArrowRight, Check, ChevronRight, Expand, Heart, Luggage, MessageCircle, Phone, Send, ShieldCheck, Snowflake, Users, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import { media } from "@/lib/content/media";
import type { MediaAsset, Vehicle } from "@/lib/content/types";
import { cn, inr } from "@/lib/utils";

export function VehicleShowcaseClient({
  vehicle,
  allVehicles,
  phoneDisplay,
  phoneE164,
}: {
  vehicle: Vehicle;
  allVehicles: Vehicle[];
  phoneDisplay: string;
  phoneE164: string;
}) {
  const { isWishlisted, toggleWishlist, trackView, openEnquiry, openWhatsappPreview } = useSiteState();
  const [viewMode, setViewMode] = useState<"exterior" | "interior" | "scenic">("exterior");
  const [lightbox, setLightbox] = useState(false);

  const saved = isWishlisted("vehicle", vehicle.slug);

  useEffect(() => {
    trackView({
      kind: "vehicle",
      slug: vehicle.slug,
      title: vehicle.name,
      subtitle: `Up to ${vehicle.seats} seats`,
      href: `/fleet/${vehicle.slug}`,
      imageSrc: vehicle.image.src,
    });
  }, [vehicle.slug, vehicle.name, vehicle.seats, vehicle.image.src, trackView]);

  const gallery: { key: "exterior" | "interior" | "scenic"; label: string; asset: MediaAsset; note: string }[] = [
    {
      key: "exterior",
      label: "Exterior",
      asset: vehicle.image,
      note: vehicle.image.representative ? "Representative exterior photo — exact vehicle photos are confirmed on enquiry." : "Vehicle exterior view.",
    },
    {
      key: "interior",
      label: "Interior",
      asset: media.vanInterior,
      note: "Representative cabin preview — exact seating layout and trim are confirmed for your assigned vehicle.",
    },
    {
      key: "scenic",
      label: "On Kerala Roads",
      asset: media.heroTransfers,
      note: "Representative highway view across Kerala hill and backwater routes.",
    },
  ];

  const activeFrame = gallery.find((g) => g.key === viewMode) ?? gallery[0];
  const tbc = "Confirmed on enquiry";

  return (
    <section className="relative overflow-hidden bg-evergreen pb-16 pt-28 text-ivory sm:pt-32">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-16 h-96 w-96 rounded-full bg-teal/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 bottom-24 h-80 w-80 rounded-full bg-gold/10 blur-3xl"
      />

      <div className="container relative space-y-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ivory/65">
          <Link href="/" className="hover:text-white">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/fleet" className="hover:text-white">Vehicles</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-gold-300">{vehicle.name}</span>
        </nav>

        {/* Main 2-column Luxury Vehicle Showcase (matching 06-vehicle-booking.png) */}
        <div className="grid items-start gap-8 lg:grid-cols-[1.35fr_0.95fr]">
          {/* Left Stage: Exterior/Interior Toggle + Preview + Thumbnails */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-gold-300">Our Fleet · Chauffeur Driven</p>
                <h1 className="mt-2 font-display text-display-md font-medium text-white">{vehicle.name}</h1>
                <p className="mt-1 text-sm text-ivory/80">{vehicle.summary}</p>
              </div>

              <div role="tablist" aria-label="Vehicle gallery views" className="inline-flex rounded-full border border-white/20 bg-emerald-950/80 p-1 backdrop-blur-md">
                {gallery.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={viewMode === tab.key}
                    onClick={() => setViewMode(tab.key)}
                    className={cn(
                      "min-h-[36px] rounded-full px-4 text-xs font-semibold transition",
                      viewMode === tab.key ? "bg-ivory text-navy" : "text-ivory/80 hover:text-white",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-xl3 border border-white/15 bg-emerald/60 shadow-lift">
              <SmartImage
                image={activeFrame.asset}
                priority
                sizes="(min-width:1024px) 58vw, 100vw"
                className="aspect-[16/10]"
              />
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-evergreen/75 via-transparent to-transparent" />

              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-evergreen/80 px-3 py-1 text-[11px] font-medium text-ivory/90 backdrop-blur-md">
                  {activeFrame.note}
                </span>
                <button
                  type="button"
                  onClick={() => setLightbox(true)}
                  aria-label="Open fullscreen gallery"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-evergreen/75 text-white backdrop-blur-md hover:border-gold"
                >
                  <Expand className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Thumbnail Strip */}
            <div className="grid grid-cols-3 gap-3">
              {gallery.map((thumb) => {
                const active = thumb.key === viewMode;
                return (
                  <button
                    key={thumb.key}
                    type="button"
                    onClick={() => setViewMode(thumb.key)}
                    className={cn(
                      "group relative overflow-hidden rounded-xl border-2 text-left transition",
                      active ? "border-coral shadow-soft" : "border-white/15 opacity-75 hover:opacity-100",
                    )}
                  >
                    <SmartImage image={thumb.asset} sizes="200px" className="aspect-[16/9]" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-evergreen/90 to-transparent px-2.5 py-1.5 text-[11px] font-semibold text-white">
                      {thumb.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Glassmorphic Spec & Quotation Card */}
          <aside className="rounded-xl3 border border-white/15 bg-emerald/65 p-6 text-ivory shadow-lift backdrop-blur-xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold-300">
                  {vehicle.category} class
                </span>
                <h2 className="mt-2 font-display text-3xl font-medium text-white">{vehicle.name}</h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  toggleWishlist({
                    kind: "vehicle",
                    slug: vehicle.slug,
                    title: vehicle.name,
                    subtitle: `Up to ${vehicle.seats} passengers`,
                    href: `/fleet/${vehicle.slug}`,
                    imageSrc: vehicle.image.src,
                  })
                }
                aria-label={saved ? "Saved to wishlist" : "Save vehicle"}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full border transition",
                  saved ? "border-coral bg-coral text-white" : "border-white/25 bg-white/10 text-white hover:bg-white/20",
                )}
              >
                <Heart className={cn("h-4 w-4", saved && "fill-white")} />
              </button>
            </div>

            {/* Honest availability notice */}
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-teal/40 bg-teal/15 px-3.5 py-2.5 text-xs text-ivory/90">
              <ShieldCheck className="h-4 w-4 shrink-0 text-gold-300" />
              <span>
                {vehicle.status === "maintenance"
                  ? "Currently undergoing scheduled maintenance — ask our team for alternative vehicles."
                  : "Live fleet availability & driver assignment confirmed after enquiry."}
              </span>
            </div>

            {/* Key Specs Row */}
            <dl className="mt-5 grid grid-cols-3 gap-2.5 border-y border-white/15 py-4 text-center">
              <div className="rounded-xl bg-white/5 p-2.5">
                <Users className="mx-auto h-4 w-4 text-gold-300" />
                <dt className="mt-1 text-[10px] uppercase tracking-wider text-ivory/65">Passengers</dt>
                <dd className="mt-0.5 text-sm font-bold text-white">Up to {vehicle.seats}</dd>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5">
                <Luggage className="mx-auto h-4 w-4 text-gold-300" />
                <dt className="mt-1 text-[10px] uppercase tracking-wider text-ivory/65">Luggage</dt>
                <dd className="mt-0.5 text-xs font-semibold text-ivory">{vehicle.luggage ?? tbc}</dd>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5">
                <Snowflake className="mx-auto h-4 w-4 text-gold-300" />
                <dt className="mt-1 text-[10px] uppercase tracking-wider text-ivory/65">Air Cond.</dt>
                <dd className="mt-0.5 text-xs font-semibold text-ivory">
                  {vehicle.airConditioned === null ? tbc : vehicle.airConditioned ? "Yes (A/C)" : "Non-A/C"}
                </dd>
              </div>
            </dl>

            {/* Amenities & Suitability */}
            <div className="mt-5 space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gold-300">Seating &amp; Amenities</p>
                {vehicle.amenities.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {vehicle.amenities.map((a) => (
                      <span key={a} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-ivory">
                        <Armchair className="h-3 w-3 text-gold-300" />
                        {a}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-ivory/75">Exact cabin features confirmed for your trip dates.</p>
                )}
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gold-300">Ideal For</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {vehicle.suitableFor.map((tag) => (
                    <li key={tag} className="inline-flex items-center gap-1 rounded-full bg-teal/25 px-3 py-1 text-xs font-medium text-ivory">
                      <Check className="h-3 w-3 text-gold-300" /> {tag}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Pricing / Quotation */}
            <div className="mt-6 rounded-2xl border border-white/15 bg-evergreen/75 p-4">
              <p className="text-[11px] uppercase tracking-wider text-ivory/65">Quotation &amp; Tariff</p>
              <p className="mt-1 font-display text-3xl font-medium text-white">
                {vehicle.startingPrice
                  ? `From ${inr(vehicle.startingPrice.amount)}`
                  : "Quoted per itinerary"}
              </p>
              <p className="mt-1 text-xs text-ivory/70">
                Includes experienced driver. Final tariff reflects route km, days, tolls &amp; permits.
              </p>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => openEnquiry({ kind: "VEHICLE", vehicleSlug: vehicle.slug, passengers: vehicle.seats })}
                className="btn-coral w-full"
              >
                <Send className="h-4 w-4" />
                Enquire for {vehicle.name}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openWhatsappPreview(
                      `Hello Happiness Projects,\n\nI would like to enquire about booking the ${vehicle.name} (up to ${vehicle.seats} seats).\nPickup location:\nDestination:\nTravel dates:\nPassenger count:\n\nPlease confirm availability and share a quotation.`,
                      vehicle.name,
                    )
                  }
                  className="btn-ghost-light min-h-[42px] px-3 text-xs"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#3dd67d]" />
                  WhatsApp
                </button>
                <a href={`tel:${phoneE164}`} className="btn-ghost-light min-h-[42px] px-3 text-xs">
                  <Phone className="h-3.5 w-3.5" />
                  {phoneDisplay}
                </a>
              </div>
              <Link href="/#estimator" className="block pt-1 text-center text-xs font-semibold text-gold-300 hover:underline">
                Try the indicative trip cost estimator →
              </Link>
            </div>
          </aside>
        </div>

        {/* Bottom Explore Our Fleet Selector Strip (matching 06-vehicle-booking.png) */}
        <div className="rounded-2xl border border-white/15 bg-emerald/65 p-4 backdrop-blur-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="shrink-0 lg:w-52">
              <p className="font-display text-2xl text-white">Explore Our Fleet</p>
              <p className="text-xs text-ivory/70">Compare vehicles for your group</p>
            </div>
            <div className="no-scrollbar flex flex-1 gap-2.5 overflow-x-auto pb-1">
              {allVehicles.map((item) => {
                const current = item.slug === vehicle.slug;
                return (
                  <Link
                    key={item.slug}
                    href={`/fleet/${item.slug}`}
                    className={cn(
                      "flex min-w-[200px] shrink-0 items-center gap-3 rounded-xl border p-2.5 transition",
                      current
                        ? "border-coral bg-coral/15 text-white"
                        : "border-white/15 bg-evergreen/55 text-ivory/85 hover:border-gold/60",
                    )}
                  >
                    <SmartImage image={item.image} sizes="96px" className="h-12 w-16 shrink-0 rounded-lg" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{item.name}</p>
                      <p className="text-[11px] text-gold-300">{item.seats} Seats</p>
                    </div>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 shrink-0 opacity-65" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <div className="fixed inset-0 z-[95] flex flex-col bg-evergreen/95 p-4 backdrop-blur-xl sm:p-8" role="dialog" aria-modal="true" aria-label={`${vehicle.name} gallery`}>
            <div className="flex items-center justify-between text-white">
              <div>
                <p className="eyebrow text-gold-300">{activeFrame.label}</p>
                <p className="font-display text-2xl">{vehicle.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(false)}
                aria-label="Close gallery"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="relative my-4 flex-1 overflow-hidden rounded-2xl">
              <SmartImage image={activeFrame.asset} sizes="100vw" className="h-full w-full" imgClassName="!object-contain" />
            </motion.div>
            <p className="text-center text-xs text-ivory/75">{activeFrame.note}</p>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
