"use client";

import Link from "next/link";
import { ArrowRight, Car, Compass, Heart, Mountain, Palmtree, PartyPopper, ShieldCheck, Sparkles, Umbrella, Waves } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { Reveal } from "@/components/ui/reveal";
import { SmartImage } from "@/components/ui/smart-image";
import { media } from "@/lib/content/media";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

const BENTO_EXPERIENCES = [
  {
    id: "backwater-voyages",
    title: "Backwater Voyages",
    description: "Drift through Kerala's timeless canals and palm-lined lagoons aboard a traditional houseboat.",
    href: "/packages/kerala-backwater-retreat-3-days",
    destSlug: "alleppey",
    image: media.alleppey,
    icon: Waves,
    badge: "Signature Experience",
    span: "md:col-span-6 md:row-span-2 min-h-[340px] md:min-h-[460px]",
    featured: true,
  },
  {
    id: "hill-retreats",
    title: "Hill Retreats",
    description: "Misty tea estates, cool mountain viewpoints and unhurried stays across Munnar & Wayanad.",
    href: "/packages?destination=munnar",
    destSlug: "munnar",
    image: media.heroMunnar,
    icon: Mountain,
    span: "md:col-span-3 min-h-[220px]",
    featured: false,
  },
  {
    id: "destination-celebrations",
    title: "Destination Celebrations",
    description: "Weddings, mandapams, Kerala Sadya catering & coordinated guest hospitality.",
    href: "/events",
    destSlug: "kumarakom",
    image: media.eventBackwater,
    icon: PartyPopper,
    span: "md:col-span-3 min-h-[220px]",
    featured: false,
  },
  {
    id: "private-transfers",
    title: "Private Transfers",
    description: "12–26 seater Travellers, Force Urbania, Innova & 49-seater coaches with experienced drivers.",
    href: "/fleet",
    destSlug: "athirappilly",
    image: media.heroTransfers,
    icon: Car,
    span: "md:col-span-2 min-h-[220px]",
    featured: false,
  },
  {
    id: "coastal-escapes",
    title: "Coastal Escapes",
    description: "Red laterite cliffs, Arabian Sea sunsets and relaxed coastal trails in Varkala & Goa.",
    href: "/destinations/varkala",
    destSlug: "varkala",
    image: media.heroCoast,
    icon: Umbrella,
    span: "md:col-span-2 min-h-[220px]",
    featured: false,
  },
  {
    id: "cultural-experiences",
    title: "Cultural Experiences",
    description: "Fort Kochi heritage lanes, traditional Kathakali evenings and Thrissur's living traditions.",
    href: "/destinations/kochi",
    destSlug: "kochi",
    image: media.heroCultural,
    icon: Sparkles,
    span: "md:col-span-2 min-h-[220px]",
    featured: false,
  },
] as const;

export function ExperiencesBento() {
  const { isWishlisted, toggleWishlist, openEnquiry } = useSiteState();
  const { t } = useI18n();

  return (
    <section id="experiences-bento" className="scroll-mt-20 bg-ivory py-20 sm:py-28">
      <div className="container">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="hairline" />
              <p className="eyebrow text-teal">{t.bento.eyebrow}</p>
            </div>
            <h2 className="mt-4 font-display text-display-md font-medium text-navy">
              {t.bento.titleStart} <em className="text-teal">{t.bento.titleAccent}</em>
            </h2>
          </div>
          <div className="flex flex-col items-start gap-4 lg:max-w-md lg:items-end lg:text-right">
            <p className="text-sm leading-relaxed text-navy-500 sm:text-base">{t.bento.subtitle}</p>
            <Link href="/packages" className="btn-ghost shrink-0">
              {t.bento.viewAll} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-12">
          {BENTO_EXPERIENCES.map((item, idx) => {
            const saved = isWishlisted("destination", item.destSlug);
            const Icon = item.icon;
            return (
              <Reveal key={item.id} delay={idx * 0.05} className={item.span}>
                <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-xl2 bg-emerald-950 text-white shadow-soft transition-shadow duration-500 hover:shadow-lift">
                  <SmartImage
                    image={item.image}
                    sizes={item.featured ? "(min-width:768px) 50vw, 100vw" : "(min-width:768px) 25vw, 100vw"}
                    className="absolute inset-0"
                    imgClassName="transition-transform duration-700 ease-lux group-hover:scale-[1.06]"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-evergreen/95 via-evergreen/40 to-evergreen/15 transition-opacity duration-500 group-hover:via-evergreen/50"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2 p-4 sm:p-5">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-evergreen/55 text-gold backdrop-blur-md">
                      <Icon className="h-4 w-4" />
                    </span>

                    <div className="flex items-center gap-2">
                      {"badge" in item && item.badge && (
                        <span className="rounded-full bg-ivory/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy backdrop-blur-md">
                          {t.bento.signature}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          toggleWishlist({
                            kind: "destination",
                            slug: item.destSlug,
                            title: item.title,
                            subtitle: item.description,
                            href: item.href,
                            imageSrc: item.image.src,
                          })
                        }
                        aria-label={`${saved ? t.bento.saved : t.bento.saveToWishlist}: ${item.title}`}
                        aria-pressed={saved}
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition",
                          saved
                            ? "border-coral bg-coral text-white"
                            : "border-white/30 bg-evergreen/50 text-white hover:border-white hover:bg-evergreen/80",
                        )}
                      >
                        <Heart className={cn("h-4 w-4", saved && "fill-white")} />
                      </button>
                    </div>
                  </div>

                  <div className="relative z-10 mt-auto p-5 sm:p-6">
                    <h3
                      className={cn(
                        "font-display font-medium leading-tight text-white",
                        item.featured ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl",
                      )}
                    >
                      {item.title}
                    </h3>
                    <p className={cn("mt-2 text-sm leading-relaxed text-ivory/85", item.featured ? "max-w-md" : "line-clamp-2")}>
                      {item.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <Link
                        href={item.href}
                        className={cn(
                          "inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 text-xs font-bold transition",
                          item.featured
                            ? "bg-coral text-white hover:bg-coral-600"
                            : "border border-white/30 bg-white/10 text-white backdrop-blur-md hover:bg-white hover:text-navy",
                        )}
                      >
                        <span>{item.featured ? t.bento.explorePackages : t.common.learnMore}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </Link>

                      {item.featured && (
                        <button
                          type="button"
                          onClick={() => openEnquiry({ kind: "TOUR", destination: "Alleppey Backwaters" })}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/30 bg-evergreen/50 px-5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/15"
                        >
                          {t.common.enquireNow}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        {/* Minimal trust commitment line (truthful, non-fabricated) */}
        <div className="mt-10 grid grid-cols-2 gap-3 rounded-2xl border border-navy/10 bg-cream/65 p-4 text-xs font-semibold text-navy sm:grid-cols-4 sm:gap-6 sm:px-8 sm:py-5">
          <div className="flex items-center gap-2.5">
            <Compass className="h-4 w-4 shrink-0 text-teal" />
            <span>Curated Kerala &amp; India Routes</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Car className="h-4 w-4 shrink-0 text-teal" />
            <span>Dedicated Chauffeur Fleet</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Palmtree className="h-4 w-4 shrink-0 text-teal" />
            <span>End-to-End Event Planning</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-teal" />
            <span>Transparent Written Quotations</span>
          </div>
        </div>
      </div>
    </section>
  );
}
