"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, Pause, Play } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import { HERO_EXPERIENCES, type HeroExperienceConfig } from "@/lib/content/editorial";
import type { Destination, MediaAsset } from "@/lib/content/types";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import type { MapSlug } from "./kerala-map-data";
import { RouteOrb } from "./route-orb";

export function Hero({
  orbDestinations,
  weddingImage,
  experiencesData,
}: {
  orbDestinations: Destination[];
  weddingImage?: MediaAsset;
  experiencesData?: HeroExperienceConfig[];
}) {
  const prefersReducedMotion = useReducedMotion();
  const { openEnquiry } = useSiteState();
  const { t } = useI18n();

  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [interacting, setInteracting] = useState(false);
  const rail = useRef<HTMLDivElement>(null);

  const reduce = mounted && Boolean(prefersReducedMotion);

  useEffect(() => {
    setMounted(true);
  }, []);

  const experiences = (experiencesData?.length ? experiencesData : HERO_EXPERIENCES).map((exp) => {
    const destImg =
      exp.id === "celebrations" && weddingImage?.src
        ? exp.image
        : exp.image;
    return { ...exp, resolvedImage: destImg };
  });

  const current = experiences[active];

  // Auto-advance hero experiences unless paused, interacting, or reduced motion
  useEffect(() => {
    if (!autoPlay || interacting || reduce) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % experiences.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [autoPlay, interacting, reduce, experiences.length]);

  const scrollCardIntoView = (index: number) => {
    const container = rail.current;
    const card = container?.children[index] as HTMLElement | undefined;
    if (!container || !card) return;
    const viewport = container.getBoundingClientRect();
    const target = card.getBoundingClientRect();
    const offset =
      target.left < viewport.left
        ? target.left - viewport.left - 8
        : Math.max(0, target.right - viewport.right + 8);
    if (offset) container.scrollBy({ left: offset, behavior: reduce ? "instant" : "smooth" });
  };

  const selectExperience = (index: number) => {
    setActive(index);
    scrollCardIntoView(index);
  };

  const selectDestination = (slug: MapSlug) => {
    const idx = experiences.findIndex((exp) => exp.destinationSlug === slug);
    if (idx >= 0) {
      selectExperience(idx);
    }
  };

  return (
    <section
      id="landing-hero"
      aria-label="Welcome to Happiness Projects"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false);
      }}
      className="relative isolate flex min-h-[100svh] flex-col justify-between overflow-clip bg-evergreen px-4 pb-20 pt-24 text-white sm:px-6 lg:min-h-[min(100svh,940px)] lg:px-10 lg:pb-8 lg:pt-28"
    >
      {/* Layered cinematic background crossfade */}
      <div className="pointer-events-none absolute inset-0 -z-20" aria-hidden>
        <AnimatePresence mode="sync">
          <motion.div
            key={current.id}
            initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 1.05, ease: [0.22, 0.61, 0.36, 1] }}
            className="absolute inset-0"
          >
            <SmartImage image={current.resolvedImage} priority sizes="100vw" className="h-full w-full" imgClassName="object-center" />
          </motion.div>
        </AnimatePresence>

        {/* Readability vignette & subtle experience-tinted environmental lighting */}
        <div
          className="absolute inset-0 transition-colors duration-700"
          style={{
            background: `linear-gradient(96deg, rgba(6,30,25,0.78) 0%, rgba(9,44,37,0.44) 44%, rgba(6,30,25,0.18) 100%), linear-gradient(180deg, rgba(6,30,25,0.34) 0%, transparent 32%, rgba(6,30,25,0.78) 100%)`,
          }}
        />
        <div
          className="absolute inset-0 opacity-75 transition-all duration-1000"
          style={{
            background: `radial-gradient(56% 52% at 78% 46%, ${current.glowTint}, transparent 72%)`,
          }}
        />
      </div>

      {/* Main Hero Grid: Left Editorial Story, Right Transparent 3D Kerala Map */}
      <div className="mx-auto my-auto grid w-full max-w-[1360px] items-center gap-8 py-4 lg:grid-cols-[1.15fr_0.85fr] lg:gap-6">
        <div className="max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
            >
              <div className="flex items-center gap-3">
                <span className="h-px w-10 bg-gold" />
                <p className="eyebrow text-gold-300">{current.eyebrow}</p>
              </div>
              <h1 className="mt-4 font-display text-[clamp(2.5rem,5.4vw,4.8rem)] font-medium uppercase leading-[0.98] tracking-[-0.015em] text-shadow-soft">
                {current.headlineStart}
                <span className="block font-normal italic normal-case text-gold-300" style={{ color: current.accentColor === "#FF7155" ? "#FF9C84" : "#E6CFA0" }}>
                  {current.headlineItalic}
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-ivory/90 sm:text-base lg:text-lg">
                {current.description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={current.primaryCta.href}
                  className="btn-coral min-h-[48px] px-7 text-sm font-bold"
                >
                  {active === 0 ? t.hero.exploreJourneys : current.primaryCta.label}
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {current.secondaryCta.action === "event-enquiry" ? (
                  <button
                    type="button"
                    onClick={() => openEnquiry({ kind: "EVENT", eventCategory: "Weddings" })}
                    className="btn-ghost-light min-h-[48px] bg-evergreen/45 px-6 text-sm font-semibold"
                  >
                    {active === 0 ? t.hero.planEvent : current.secondaryCta.label}
                  </button>
                ) : (
                  <Link
                    href={current.secondaryCta.href}
                    className="btn-ghost-light min-h-[48px] bg-evergreen/45 px-6 text-sm font-semibold"
                  >
                    {current.secondaryCta.label}
                  </Link>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Genuine 3D Kerala Map blended seamlessly without a rectangular card */}
        <div className="mx-auto w-full max-w-[360px] sm:max-w-[420px] lg:max-w-[470px]">
          <RouteOrb
            destinations={orbDestinations}
            reduce={reduce}
            activeSlug={current.destinationSlug}
            onSelect={selectDestination}
          />
        </div>
      </div>

      {/* Bottom Bar: Scroll cue + 6-Experience Switcher Rail */}
      <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center justify-between gap-4 text-[11px] font-bold uppercase tracking-[0.16em] text-ivory/80 lg:justify-start">
          <span className="hidden sm:inline">Kochi • Munnar • Alleppey • Varkala</span>
          <a
            href="#experiences-bento"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/20 bg-evergreen/45 px-3.5 py-1 text-ivory backdrop-blur-md transition hover:border-gold hover:text-gold"
          >
            <span>{t.hero.scroll}</span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" aria-hidden />
          </a>
        </div>

        <div className="min-w-0 lg:max-w-[70%]" aria-label="Hero experiences switcher">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-300">
              {t.hero.switcherTitle}
            </p>
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              aria-label={autoPlay ? t.hero.pauseAuto : t.hero.playAuto}
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-white/20 bg-evergreen/55 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-ivory/90 backdrop-blur-md hover:border-gold"
            >
              {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{autoPlay ? "Pause" : "Auto"}</span>
            </button>
          </div>

          <div
            ref={rail}
            role="tablist"
            aria-label={t.hero.switcherTitle}
            className="no-scrollbar flex gap-2 overflow-x-auto pb-1 scroll-smooth snap-x snap-mandatory"
          >
            {experiences.map((item, index) => {
              const selected = index === active;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectExperience(index)}
                  className={cn(
                    "group relative h-[74px] w-[138px] shrink-0 snap-start overflow-hidden rounded-xl border-2 text-left transition-all duration-300 sm:h-[82px] sm:w-[144px] xl:w-[148px]",
                    selected
                      ? "border-coral shadow-[0_8px_24px_-6px_rgba(255,113,85,0.65)]"
                      : "border-white/30 opacity-85 hover:border-white/70 hover:opacity-100",
                  )}
                >
                  <SmartImage
                    image={item.thumbnail}
                    sizes="170px"
                    className="absolute inset-0"
                    imgClassName={cn("transition-transform duration-500", selected ? "scale-105" : "group-hover:scale-105")}
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-evergreen/90 via-evergreen/30 to-transparent" />
                  <span className="relative z-10 flex h-full flex-col justify-end p-2.5">
                    <span className="text-[10px] font-bold text-gold-300">{String(index + 1).padStart(2, "0")}</span>
                    <span className="line-clamp-1 text-xs font-bold leading-tight text-white">{item.title}</span>
                  </span>
                  {selected && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-coral" aria-hidden />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
