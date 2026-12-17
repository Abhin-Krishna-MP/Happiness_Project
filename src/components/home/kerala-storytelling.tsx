"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Compass, MapPin } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import { media } from "@/lib/content/media";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

const CHAPTERS = [
  {
    id: "munnar",
    index: "01",
    eyebrow: "The Hill Retreat",
    title: "Munnar",
    description:
      "Rolling emerald tea gardens, cool mountain air, and misty viewpoints above the clouds — Munnar sets an unhurried rhythm from the very first climb.",
    cta: "Explore Munnar",
    href: "/destinations/munnar",
    image: media.heroMunnar,
  },
  {
    id: "waterfalls",
    index: "02",
    eyebrow: "Nature's Cascade",
    title: "Waterfalls",
    description:
      "Hidden along the Chalakudy rainforest corridor and Wayanad valleys, Athirappilly and its sister cascades bring pure monsoon energy and forest calm.",
    cta: "Discover Waterfalls",
    href: "/destinations/athirappilly",
    image: media.athirappilly,
  },
  {
    id: "alleppey",
    index: "03",
    eyebrow: "The Backwaters",
    title: "Alleppey & Houseboats",
    description:
      "Drift along palm-fringed canals aboard a private traditional kettuvallam, watching village life and golden sunsets mirror across Vembanad.",
    cta: "View Houseboat Tours",
    href: "/destinations/alleppey",
    image: media.alleppey,
    floatingNote: {
      eyebrow: "The Floating Stay",
      title: "Houseboats",
      body: "Private day cruises or overnight voyages with Kerala dining freshly prepared onboard.",
    },
  },
  {
    id: "varkala",
    index: "04",
    eyebrow: "The Coastal Escape",
    title: "Varkala",
    description:
      "Dramatic red laterite cliffs meeting endless Arabian Sea horizons — where unhurried afternoons flow into cliff-top golden hour.",
    cta: "Explore Varkala",
    href: "/destinations/varkala",
    image: media.heroCoast,
  },
  {
    id: "heritage",
    index: "05",
    eyebrow: "Living Heritage",
    title: "Kochi & Thrissur",
    description:
      "Ancient fishing nets along Fort Kochi harbour, spice-scented lanes, temple festivals and warm brass lamps lighting evening hospitality.",
    cta: "Discover Heritage",
    href: "/destinations/kochi",
    image: media.heroCultural,
  },
] as const;

export function KeralaStorytelling() {
  const { openEnquiry } = useSiteState();
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const heroParallax = useTransform(scrollYProgress, [0, 0.25], [0, reduce ? 0 : 48]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const idx = Math.min(CHAPTERS.length - 1, Math.max(0, Math.floor(latest * CHAPTERS.length)));
    setActiveIndex(idx);
  });

  return (
    <section
      id="story"
      ref={containerRef}
      aria-label={t.story.title}
      className="relative overflow-clip bg-ivory text-navy"
    >
      {/* Opening Cinematic Mountain Canopy Banner */}
      <div className="relative isolate flex min-h-[58svh] items-center overflow-hidden bg-emerald py-24 text-white sm:min-h-[66svh]">
        <motion.div style={{ y: heroParallax }} className="pointer-events-none absolute -inset-12 -z-20">
          <SmartImage image={media.munnar} sizes="100vw" className="h-full w-full" />
        </motion.div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-r from-evergreen/85 via-emerald/55 to-evergreen/35"
        />

        <div className="container grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="hairline" />
              <p className="eyebrow text-gold-300">{t.story.eyebrow}</p>
            </div>
            <h2 className="mt-4 font-display text-display-lg font-medium leading-[0.98]">
              {t.story.title}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ivory/90 sm:text-lg">
              {t.story.subtitle}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/destinations" className="btn-coral">
                Explore Kerala <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#chapter-munnar" className="btn-ghost-light">
                {t.story.scrollCue}
              </a>
            </div>
          </div>

          <div className="hidden justify-end lg:flex">
            <div className="rounded-3xl border border-white/20 bg-evergreen/55 p-5 text-ivory backdrop-blur-xl">
              <p className="eyebrow text-gold-300">Connected Route</p>
              <ul className="mt-3 space-y-2 text-sm">
                {CHAPTERS.map((ch, idx) => (
                  <li key={ch.id}>
                    <a
                      href={`#chapter-${ch.id}`}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-1.5 transition",
                        activeIndex === idx ? "bg-white/15 font-semibold text-white" : "text-ivory/70 hover:text-white",
                      )}
                    >
                      <span className="font-mono text-xs text-coral">{ch.index}</span>
                      <span>{ch.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Organic wave mask transitioning smoothly into warm ivory */}
        <svg
          aria-hidden
          viewBox="0 0 1440 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 h-12 w-full text-ivory sm:h-20"
        >
          <path
            fill="currentColor"
            d="M0,48 C320,104 620,-12 960,44 C1180,80 1340,62 1440,34 L1440,90 L0,90 Z"
          />
        </svg>
      </div>

      {/* Connected Storytelling Chapters on Warm Ivory */}
      <div className="relative bg-ivory py-14 sm:py-24">
        {/* Vertical progress track (desktop) */}
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-24 left-8 top-16 hidden w-px bg-gradient-to-b from-gold/10 via-gold to-gold/10 xl:left-[max(2rem,calc(50%-640px))] lg:block"
        />

        <div className="container space-y-16 sm:space-y-24">
          {CHAPTERS.map((chapter, index) => {
            const even = index % 2 === 0;
            const active = activeIndex === index;
            return (
              <article
                id={`chapter-${chapter.id}`}
                key={chapter.id}
                className="relative grid scroll-mt-28 items-center gap-8 lg:grid-cols-12 lg:gap-12"
              >
                {/* Chapter narrative */}
                <div className={cn("lg:col-span-5 lg:pl-8", !even && "lg:order-2 lg:pl-0")}>
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                        active ? "border-coral bg-coral text-white" : "border-gold bg-white text-emerald",
                      )}
                    >
                      {chapter.index}
                    </span>
                    <span className="text-xs font-semibold text-navy/50">/ 05</span>
                    <span className="eyebrow text-teal">{chapter.eyebrow}</span>
                  </div>

                  <h3 className="mt-4 font-display text-4xl font-medium italic text-navy sm:text-5xl">
                    {chapter.title}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-navy-500">{chapter.description}</p>
                  <Link
                    href={chapter.href}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-coral-600 transition hover:gap-3"
                  >
                    <span>{chapter.cta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* Chapter Visual with soft organic masking */}
                <div className={cn("relative lg:col-span-7", !even && "lg:order-1")}>
                  <div className="group relative overflow-hidden rounded-[2rem] shadow-lift">
                    <SmartImage
                      image={chapter.image}
                      sizes="(min-width:1024px) 58vw, 100vw"
                      className="aspect-[16/10]"
                      imgClassName="transition-transform duration-1000 ease-lux group-hover:scale-[1.04]"
                    />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-tr from-evergreen/30 via-transparent to-transparent" />
                  </div>

                  {"floatingNote" in chapter && chapter.floatingNote && (
                    <div className="relative z-10 mx-4 -mt-8 rounded-2xl border border-navy/10 bg-ivory-50/95 p-5 shadow-lift backdrop-blur-md sm:absolute sm:bottom-6 sm:right-6 sm:mx-0 sm:mt-0 sm:max-w-xs">
                      <p className="eyebrow text-teal">{chapter.floatingNote.eyebrow}</p>
                      <p className="mt-1 font-display text-2xl font-medium italic text-navy">
                        {chapter.floatingNote.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-navy-500">{chapter.floatingNote.body}</p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Closing Forest Banner transitioning to next section */}
      <div className="relative overflow-hidden bg-emerald py-16 text-ivory sm:py-20">
        <svg
          aria-hidden
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-0 left-0 h-10 w-full text-ivory sm:h-14"
        >
          <path
            fill="currentColor"
            d="M0,0 L1440,0 L1440,28 C1180,68 880,10 560,44 C300,72 140,42 0,18 Z"
          />
        </svg>

        <div className="container relative flex flex-col items-start justify-between gap-8 pt-6 lg:flex-row lg:items-center">
          <div className="flex items-center gap-5">
            <div className="hidden -space-x-4 sm:flex">
              <div className="h-20 w-24 -rotate-6 overflow-hidden rounded-xl border-2 border-ivory shadow-lift">
                <SmartImage image={media.alleppey} sizes="120px" className="h-full w-full" />
              </div>
              <div className="h-20 w-24 rotate-3 overflow-hidden rounded-xl border-2 border-ivory shadow-lift">
                <SmartImage image={media.varkala} sizes="120px" className="h-full w-full" />
              </div>
            </div>
            <div>
              <p className="eyebrow text-gold-300">{t.story.ctaEyebrow}</p>
              <h3 className="mt-2 font-display text-3xl font-medium italic sm:text-4xl">{t.story.ctaTitle}</h3>
              <p className="mt-1.5 max-w-lg text-sm text-ivory/80">{t.story.ctaBody}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/plan" className="btn-coral">
              <Compass className="h-4 w-4" />
              {t.story.startPlanning}
            </Link>
            <button
              type="button"
              onClick={() => openEnquiry({ kind: "TOUR" })}
              className="btn-ghost-light"
            >
              <MapPin className="h-4 w-4" />
              {t.common.enquireNow}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
