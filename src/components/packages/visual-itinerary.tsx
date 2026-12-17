"use client";

import Link from "next/link";
import { useState } from "react";
import { Car, ChevronDown, Download, Heart, Home, Loader2, MapPin, MessageCircle, Route, Send, Share2 } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import type { Destination, TourPackage } from "@/lib/content/types";
import { cn } from "@/lib/utils";

export function VisualItinerary({
  pkg,
  destinations,
}: {
  pkg: TourPackage;
  destinations: Destination[];
}) {
  const { isWishlisted, toggleWishlist, openEnquiry, openWhatsappPreview } = useSiteState();
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ 1: true });
  const [downloading, setDownloading] = useState(false);
  const [shareLabel, setShareLabel] = useState("Share");

  const saved = isWishlisted("itinerary", `pkg-${pkg.slug}`);
  const pkgDests = pkg.destinationSlugs
    .map((slug) => destinations.find((d) => d.slug === slug))
    .filter((d): d is Destination => Boolean(d));

  const toggleDay = (day: number) => setExpanded((prev) => ({ ...prev, [day]: !prev[day] }));

  function resolveDayImage(dayTitle: string, dayDesc: string) {
    const hay = `${dayTitle} ${dayDesc}`.toLowerCase();
    const matched = pkgDests.find((d) => hay.includes(d.name.toLowerCase()) || hay.includes(d.slug));
    return matched?.image ?? pkgDests[0]?.image ?? pkg.image;
  }

  async function downloadPdf() {
    setDownloading(true);
    try {
      const res = await fetch("/api/itinerary-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pkg.title,
          subtitle: `${pkg.days} Days / ${pkg.nights} Nights · ${pkg.locationLabel}`,
          days: pkg.itinerary,
          inclusions: pkg.inclusions,
          exclusions: pkg.exclusions,
        }),
      });
      if (!res.ok) throw new Error("PDF generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${pkg.slug}-itinerary.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Fall back silently or show enquiry
    } finally {
      setDownloading(false);
    }
  }

  async function shareItinerary() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: pkg.title, text: pkg.overview, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareLabel("Copied link");
        setTimeout(() => setShareLabel("Share"), 2000);
      }
    } catch {
      // User dismissed share
    }
  }

  const customizeHref = `/plan?stops=${encodeURIComponent(pkgDests.map((d) => d.name).join(","))}`;

  return (
    <section aria-label="Visual Itinerary" className="space-y-6">
      {/* Connected Route Visualization */}
      {pkgDests.length > 0 && (
        <div className="rounded-2xl border border-navy/10 bg-cream/60 p-4 sm:p-5">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-teal">
            <Route className="h-3.5 w-3.5" /> Connected Route Overview
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-navy">
            <span className="rounded-full bg-white px-3 py-1.5 shadow-soft">Thrissur</span>
            {pkgDests.map((d) => (
              <span key={d.slug} className="inline-flex items-center gap-2">
                <span className="text-gold-700">→</span>
                <Link href={`/destinations/${d.slug}`} className="rounded-full bg-emerald px-3 py-1.5 text-ivory hover:bg-teal">
                  {d.name}
                </Link>
              </span>
            ))}
            <span className="text-gold-700">→</span>
            <span className="rounded-full bg-white px-3 py-1.5 shadow-soft">Return</span>
          </div>
          <p className="mt-2.5 text-[11px] text-navy-500">
            Exact drive times, stop sequence, and sightseeing pacing are tailored to your pickup point and confirmed in your itinerary.
          </p>
        </div>
      )}

      {/* Visual Day-by-Day Cards */}
      <ol className="relative space-y-4">
        {pkg.itinerary.map((d, n) => {
          const isOpen = expanded[d.day] ?? n === 0;
          const img = resolveDayImage(d.title, d.description);
          return (
            <li key={d.day} className="relative pl-12 sm:pl-14">
              {n < pkg.itinerary.length - 1 && (
                <span aria-hidden className="absolute left-[18px] top-10 h-[calc(100%-0.5rem)] w-px border-l-2 border-dashed border-gold/60 sm:left-[22px]" />
              )}
              <span className="absolute left-0 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-emerald text-xs font-bold text-ivory shadow-soft sm:h-11 sm:w-11">
                D{String(d.day).padStart(2, "0")}
              </span>

              <div className="overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-navy/5 transition hover:shadow-lift">
                <button
                  type="button"
                  onClick={() => toggleDay(d.day)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center gap-4 p-4 text-left"
                >
                  <SmartImage image={img} sizes="112px" className="h-16 w-20 shrink-0 rounded-xl sm:h-20 sm:w-28" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-coral-600">
                      Day {String(d.day).padStart(2, "0")}
                    </p>
                    <h3 className="mt-0.5 font-display text-2xl font-semibold text-navy">{d.title}</h3>
                    {!isOpen && <p className="mt-0.5 line-clamp-1 text-xs text-navy-500">{d.description}</p>}
                  </div>
                  <ChevronDown className={cn("h-5 w-5 shrink-0 text-navy/45 transition-transform", isOpen && "rotate-180")} />
                </button>

                {isOpen && (
                  <div className="border-t border-navy/5 bg-ivory-50/70 px-4 pb-4 pt-3 text-sm">
                    <p className="leading-relaxed text-navy-500">{d.description}</p>
                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-navy/75">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 ring-1 ring-navy/10">
                        <Car className="h-3.5 w-3.5 text-teal" /> Private vehicle with driver
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 ring-1 ring-navy/10">
                        <Home className="h-3.5 w-3.5 text-teal" /> Stay preference tailored on quote
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 ring-1 ring-navy/10">
                        <MapPin className="h-3.5 w-3.5 text-teal" /> Sightseeing flexible to pace
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Itinerary Action Bar */}
      <div className="flex flex-wrap gap-2.5 rounded-2xl border border-navy/10 bg-white p-4 shadow-soft">
        <Link href={customizeHref} className="btn-primary min-h-[42px] px-4 text-xs">
          Customize Itinerary
        </Link>
        <button
          type="button"
          onClick={() =>
            toggleWishlist({
              kind: "itinerary",
              slug: `pkg-${pkg.slug}`,
              title: `${pkg.title} Itinerary`,
              subtitle: `${pkg.days}D/${pkg.nights}N · ${pkg.locationLabel}`,
              href: `/packages/${pkg.slug}`,
              imageSrc: pkg.image.src,
            })
          }
          className={cn(
            "btn min-h-[42px] border px-4 text-xs",
            saved ? "border-coral bg-coral-100 text-coral-600" : "border-navy/15 bg-ivory text-navy",
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", saved && "fill-coral")} />
          {saved ? "Saved Itinerary" : "Save Itinerary"}
        </button>
        <button
          type="button"
          onClick={downloadPdf}
          disabled={downloading}
          className="btn-ghost min-h-[42px] px-4 text-xs disabled:opacity-60"
        >
          {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          {downloading ? "Preparing PDF…" : "Download PDF"}
        </button>
        <button type="button" onClick={shareItinerary} className="btn-ghost min-h-[42px] px-4 text-xs">
          <Share2 className="h-3.5 w-3.5" />
          {shareLabel}
        </button>
        <button
          type="button"
          onClick={() => openEnquiry({ kind: "TOUR", packageSlug: pkg.slug, destination: pkg.locationLabel })}
          className="btn-coral min-h-[42px] px-4 text-xs"
        >
          <Send className="h-3.5 w-3.5" />
          Enquire This Plan
        </button>
        <button
          type="button"
          onClick={() =>
            openWhatsappPreview(
              `Hello Happiness Projects,\n\nI would like details for the "${pkg.title}" (${pkg.days}D/${pkg.nights}N) itinerary.\nPreferred date:\nTravellers:\n\nPlease share options and an official quotation.`,
              pkg.title,
            )
          }
          className="btn-ghost min-h-[42px] px-4 text-xs"
        >
          <MessageCircle className="h-3.5 w-3.5 text-[#1f9d55]" />
          WhatsApp
        </button>
      </div>
    </section>
  );
}
