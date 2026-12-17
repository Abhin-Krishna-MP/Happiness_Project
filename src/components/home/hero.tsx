"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowDown, ArrowRight, Pause, Play } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import { media } from "@/lib/content/media";
import type { Destination, MediaAsset } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { RouteOrb } from "./route-orb";

const SLIDE_MS = 7000;
const EXPERIENCES = [
  { key: "backwater", name: "Backwater Voyages", image: media.backwaters2 },
  { key: "gala", name: "Destination Galas", image: media.weddingStage },
  { key: "munnar", name: "Munnar Highlands", image: media.munnar },
  { key: "coastal", name: "Coastal Escapes", image: media.varkala },
] as const;

/** One parallax layer: moves opposite the pointer, scaled by depth. */
function Layer({ x, y, depth, className, children }: { x: MotionValue<number>; y: MotionValue<number>; depth: number; className?: string; children?: React.ReactNode }) {
  const tx = useTransform(x, (v) => v * depth * -26);
  const ty = useTransform(y, (v) => v * depth * -16);
  return <motion.div aria-hidden style={{ x: tx, y: ty, z: depth * 80 }} className={cn("absolute inset-0 [transform-style:preserve-3d]", className)}>{children}</motion.div>;
}

const Fronds = ({ flip }: { flip?: boolean }) => (
  <svg viewBox="0 0 400 400" className={cn("absolute bottom-0 h-[62%] w-auto drop-shadow-[0_20px_30px_rgba(5,30,24,.55)]", flip ? "right-[-4%] scale-x-[-1]" : "left-[-5%]")}>
    <g fill="#0b3a2c">
      {[-60, -35, -10, 15, 40].map((r) => (
        <path key={r} transform={`rotate(${r} 60 400)`} d="M60 400 C 70 250 150 130 330 90 C 210 150 150 260 70 400Z" />
      ))}
    </g>
    <g fill="#14573f" opacity=".85">
      {[-48, -22, 4, 28].map((r) => (
        <path key={r} transform={`rotate(${r} 40 400)`} d="M40 400 C 60 280 130 190 270 150 C 170 210 120 290 55 400Z" />
      ))}
    </g>
  </svg>
);

export function Hero({ orbDestinations, weddingImage }: { orbDestinations: Destination[]; weddingImage?: MediaAsset }) {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const reduce = mounted && Boolean(prefersReducedMotion);
  const [i, setI] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const playing = !reduce && autoplay && !hovered && !focused;
  const images = {
    backwater: orbDestinations.find((destination) => destination.slug === "alleppey")?.image,
    gala: weddingImage,
    munnar: orbDestinations.find((destination) => destination.slug === "munnar")?.image,
    coastal: orbDestinations.find((destination) => destination.slug === "varkala")?.image,
  };
  const experiences = EXPERIENCES.map((experience) => {
    const image = images[experience.key];
    if (!image?.src || (experience.key === "backwater" && image.src === media.alleppey.src)) return experience;
    return { ...experience, image };
  });
  const active = experiences[i];

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });
  const rotX = useTransform(sy, [-1, 1], [2.2, -2.2]);
  const rotY = useTransform(sx, [-1, 1], [-3, 3]);

  // Match the server-rendered controls until the browser's motion preference is available.
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setI((n) => (n + 1) % EXPERIENCES.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, playing]);

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - left) / width) * 2 - 1);
    py.set(((e.clientY - top) / height) * 2 - 1);
  };

  return (
    <section
      aria-label="Welcome"
      onPointerMove={onMove}
      onPointerLeave={() => { px.set(0); py.set(0); }}
      className="relative isolate min-h-[100svh] overflow-hidden bg-emerald-900 text-white [perspective:1400px]"
    >
      <motion.div style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, scale: 1.06 }} className="absolute inset-0 -z-10 [transform-style:preserve-3d]">
        {/* depth 0: sky + river photograph */}
        <AnimatePresence initial={false}>
          <motion.div key={active.key} initial={{ opacity: 0, scale: reduce ? 1 : 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.2 }, scale: { duration: SLIDE_MS / 1000 + 1.2, ease: "linear" } }} className="absolute inset-0">
            <SmartImage image={active.image} priority={i === 0} className="h-full w-full" sizes="100vw" />
          </motion.div>
        </AnimatePresence>
        {/* depth 1: golden-hour haze */}
        <Layer x={sx} y={sy} depth={0.4} className="bg-[linear-gradient(180deg,rgba(255,196,140,.35),transparent_38%,rgba(5,48,43,.15)_70%,rgba(5,30,24,.55))] mix-blend-soft-light" />
        {/* depth 2-3: foreground foliage */}
        <Layer x={sx} y={sy} depth={1.2}><Fronds /></Layer>
        <Layer x={sx} y={sy} depth={1.6}><Fronds flip /></Layer>
      </motion.div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(5,30,24,.62)_0%,rgba(5,30,24,.18)_48%,transparent_70%),linear-gradient(180deg,transparent_55%,rgba(5,30,24,.7)_100%)]" />

      <div className="container relative flex min-h-[100svh] flex-col justify-end pb-24 pt-28 lg:pt-32">
        <div className="grid items-center gap-8 lg:grid-cols-[1.25fr_1fr]">
          <div className="max-w-[40rem]">
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.8 }} className="text-[0.72rem] font-medium uppercase tracking-[0.2em] text-white/85">
              Kerala • Luxury Tours &amp; Bespoke Events
            </motion.p>
            <h1 className="mt-5 font-display text-[clamp(2.6rem,min(6.4vw,9vh),5.6rem)] font-medium uppercase leading-[0.98] tracking-[0.01em] text-shadow-soft [transform:translateZ(60px)]">
              <motion.span initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 1, ease: [0.22, 0.61, 0.36, 1] }} className="block">Crafting Happiness</motion.span>
              <motion.span initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 1, ease: [0.22, 0.61, 0.36, 1] }} className="block italic">Across Kerala.</motion.span>
            </h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 1 }} className="mt-6 max-w-[36rem] text-[0.95rem] leading-relaxed text-white/90 sm:text-base">
              <span className="font-semibold">Bespoke Travel, Private Voyages &amp; Extraordinary Destination Celebrations.</span>{" "}
              Immersive backwater cruises, misty hill retreats, and tailored celebration across God&rsquo;s Own Country.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85, duration: 0.8 }} className="mt-7 flex flex-wrap gap-3">
              <Link href="/packages" className="btn bg-gradient-to-r from-[#13705F] to-[#E77D68] text-white shadow-[0_10px_24px_-8px_rgba(5,30,24,.7)] hover:-translate-y-0.5 hover:shadow-lift">Explore Journeys <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/events" className="btn border border-white/25 bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25)] backdrop-blur-md hover:bg-white/20">Plan an Event</Link>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5, duration: 1.2 }} className="relative mx-auto hidden w-full max-w-[420px] md:block lg:ml-auto lg:mr-4 lg:-translate-y-10">
            <RouteOrb destinations={orbDestinations} reduce={reduce} />
          </motion.div>
        </div>

        <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-center gap-5 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-white/80">
            <span>Kochi • Munnar • Alleppey • Varkala</span>
            <a href="#intro" className="flex items-center gap-1.5 hover:text-white">Scroll <ArrowDown className="h-3 w-3" /></a>
          </div>

          <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} className="min-w-0 lg:w-[min(56%,620px)]">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/90">Experiences Switcher</p>
              {!reduce && (
                <button
                  type="button"
                  onClick={() => setAutoplay((value) => !value)}
                  aria-label={autoplay ? "Pause experience slideshow" : "Play experience slideshow"}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 text-white hover:bg-white/20"
                >
                  {autoplay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
            <div
              onFocus={() => setFocused(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
              }}
              className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 pt-1 [perspective:800px] lg:mx-0 lg:px-0"
            >
              {experiences.map((s, n) => (
                <button key={s.key} type="button" onClick={() => setI(n)} aria-label={`Show ${s.name}`} aria-pressed={n === i}
                  className={cn("group relative h-[92px] w-36 shrink-0 snap-start overflow-hidden rounded-2xl text-left ring-1 backdrop-blur-sm transition-all duration-500 [transform-style:preserve-3d] hover:[transform:rotateX(6deg)_rotateY(-8deg)_translateZ(14px)]",
                    n === i ? "shadow-[0_18px_30px_-12px_rgba(0,0,0,.7)] ring-2 ring-white/90 [transform:translateZ(12px)]" : "opacity-85 ring-white/30 shadow-[0_10px_20px_-12px_rgba(0,0,0,.6)] hover:opacity-100")}>
                  <SmartImage image={s.image} sizes="160px" className="absolute inset-0" imgClassName="group-hover:scale-110" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <span className="absolute bottom-2 left-3 right-2 text-[0.7rem] font-semibold leading-tight"><span className="mr-1 text-white/70">{String(n + 1).padStart(2, "0")}</span><br />{s.name}</span>
                </button>
              ))}
            </div>
            <span aria-hidden className="block h-0.5 overflow-hidden rounded-full bg-white/25">
              <span key={`${i}-${playing}`} className="block h-full origin-left bg-coral" style={playing ? { animation: `progress ${SLIDE_MS}ms linear forwards` } : undefined} />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
