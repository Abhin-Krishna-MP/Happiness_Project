"use client";

import Link from "next/link";
import { useMemo, useState, type ComponentType } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Bus, BusFront, Car, Heart, MessageCircle, Sparkles, Star } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import type { Vehicle, VehicleCategory } from "@/lib/content/types";
import { cn, inr } from "@/lib/utils";
import { waMessages } from "@/lib/whatsapp";

type FilterKey = "all" | "car_innova" | "traveller" | "bus" | "van";

const FILTERS: {
  key: FilterKey;
  label: string;
  icon: ComponentType<{ className?: string }>;
  match: (c: VehicleCategory) => boolean;
}[] = [
  { key: "all", label: "All Vehicles", icon: Sparkles, match: () => true },
  { key: "car_innova", label: "Car / Innova", icon: Car, match: (c) => c === "car" || c === "muv" },
  { key: "traveller", label: "Traveller", icon: BusFront, match: (c) => c === "traveller" },
  { key: "bus", label: "Bus / Coach", icon: Bus, match: (c) => c === "bus" },
  { key: "van", label: "Urbania", icon: Star, match: (c) => c === "van" },
];

function badgeFor(v: Vehicle): { label: string; className: string } {
  if (v.status === "maintenance") {
    return { label: "Maintenance", className: "bg-[#FBE2DC] text-[#9A311D] border-[#F0B8AB]" };
  }
  switch (v.category) {
    case "car":
      return { label: "Economy", className: "bg-[#DFEBE9] text-[#225852] border-[#BDD6D1]" };
    case "muv":
      return { label: "Family", className: "bg-[#F3E6BE] text-[#7A5915] border-[#DFC782]" };
    case "traveller":
      return v.seats >= 17
        ? { label: "Popular", className: "bg-[#DDEEE3] text-[#1D5A36] border-[#B6DAC3]" }
        : { label: "Group", className: "bg-[#DCEBE6] text-[#1E5947] border-[#B5D6CB]" };
    case "van":
      return { label: "Luxury", className: "bg-[#F1DFBA] text-[#744D12] border-[#DBC08A]" };
    case "bus":
      return { label: "Events", className: "bg-[#F5D8B3] text-[#7E4612] border-[#E3B882]" };
  }
}

function featureChips(v: Vehicle): string[] {
  const chips: string[] = [];
  if (v.airConditioned === true) chips.push("AC");
  for (const a of v.amenities) {
    if (a.trim() && !chips.includes(a.trim())) chips.push(a.trim());
  }
  if (v.luggage?.trim()) chips.push(v.luggage.trim());
  if (chips.length < 4) {
    for (const s of v.suitableFor) {
      if (s.trim() && !chips.includes(s.trim())) chips.push(s.trim());
      if (chips.length >= 4) break;
    }
  }
  return chips.slice(0, 4);
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function FleetCatalogueClient({ vehicles }: { vehicles: Vehicle[] }) {
  const { isWishlisted, toggleWishlist, openEnquiry, openWhatsappPreview } = useSiteState();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [minSeats, setMinSeats] = useState<number>(1);

  const activeFilter = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];

  const list = useMemo(
    () => vehicles.filter((v) => activeFilter.match(v.category) && v.seats >= minSeats),
    [vehicles, activeFilter, minSeats],
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative overflow-x-clip bg-[#FAF5EB] text-[#172A25]">
        {/* Subtle warm ambient washes & botanical edge accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(ellipse_62%_55%_at_50%_0%,rgba(229,195,118,0.22),transparent_72%)]"
        />
        <img
          src="/journey/ui/leaf-tr.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-[26rem] hidden w-20 select-none opacity-80 xl:block"
        />
        <img
          src="/journey/ui/leaf-bl.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 bottom-[21rem] hidden w-36 select-none opacity-75 xl:block"
        />

        {/* Compact, modern animated Fleet heading */}
        <header className="container relative pb-8 pt-24 sm:pb-10 sm:pt-28">
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE }}
              className="flex items-center gap-3.5"
            >
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.65, delay: 0.08, ease: EASE }}
                className="h-px w-8 origin-right bg-gradient-to-l from-[#C99B3B] to-transparent sm:w-12"
              />
              <span className="font-sans text-[0.68rem] font-bold uppercase tracking-[0.28em] text-[#8F6A1E]">
                Our Fleet
              </span>
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.65, delay: 0.08, ease: EASE }}
                className="h-px w-8 origin-left bg-gradient-to-r from-[#C99B3B] to-transparent sm:w-12"
              />
            </motion.div>

            <h1 className="mt-3 flex flex-wrap items-baseline justify-center gap-x-2.5 font-display text-[clamp(2.35rem,4.6vw,3.8rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-[#0B3A20]">
              <span className="inline-block overflow-hidden pb-1">
                <motion.span
                  initial={{ y: "105%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.68, delay: 0.12, ease: EASE }}
                  className="inline-block"
                >
                  Fleet &amp;
                </motion.span>
              </span>
              <span className="relative inline-block overflow-visible pb-1">
                <motion.span
                  initial={{ y: "105%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.72, delay: 0.22, ease: EASE }}
                  className="inline-block bg-[linear-gradient(108deg,#9F6E17_0%,#CFA038_42%,#E7BE62_62%,#9E6D16_100%)] bg-clip-text font-normal italic text-transparent"
                >
                  Chauffeur Rides
                </motion.span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 14"
                  fill="none"
                  className="pointer-events-none absolute -bottom-1 left-0 h-3 w-full overflow-visible"
                >
                  <motion.path
                    d="M3 10.5C64 2.5 148 2.5 217 9.5"
                    stroke="url(#fleet-heading-underline)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="240"
                    initial={{ strokeDashoffset: 240, opacity: 0 }}
                    animate={{ strokeDashoffset: 0, opacity: 0.95 }}
                    transition={{ duration: 0.85, delay: 0.48, ease: EASE }}
                  />
                  <defs>
                    <linearGradient id="fleet-heading-underline" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#C8952D" stopOpacity="0.2" />
                      <stop offset="48%" stopColor="#D7A742" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#B88321" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.36, ease: EASE }}
              className="mt-3 max-w-xl text-sm leading-relaxed text-[#4E5F57] sm:text-[0.95rem]"
            >
              Chauffeur-driven vehicles for tours, airport transfers, weddings, and group journeys across Kerala.
            </motion.p>
          </div>

          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
            className="mx-auto mt-7 flex max-w-5xl items-center justify-center gap-3"
          >
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#DECBA4] to-[#D4BA82]" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#CFA34A]" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#DECBA4] to-[#D4BA82]" />
          </motion.div>
        </header>

        {/* Main catalogue section */}
        <section className="container relative pb-16 sm:pb-20">
          {/* Filter bar */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.4, ease: EASE }}
          >
            <p className="text-[0.66rem] font-bold uppercase tracking-[0.18em] text-[#7A847C]">
              Filter by vehicle type
            </p>
            <div className="no-scrollbar -mx-4 mt-3 flex items-center gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {FILTERS.map((f) => {
                const Icon = f.icon;
                const active = filter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      "relative inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-4 text-[0.7rem] font-bold uppercase tracking-[0.09em] transition-colors duration-200",
                      active
                        ? "border-[#0E4A27] text-white"
                        : "border-[#DED4BF] bg-white text-[#23382E] hover:border-[#C6A662] hover:text-[#0E4A27]",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="fleet-filter-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#0E4A27] shadow-[0_6px_16px_-6px_rgba(14,74,39,0.55)]"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                    <span className="relative z-10 whitespace-nowrap">{f.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#7A847C]">
                Showing {list.length} {list.length === 1 ? "vehicle" : "vehicles"}
              </p>

              <label className="inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[#66736C]">
                <span>Min seats</span>
                <select
                  value={minSeats}
                  onChange={(e) => setMinSeats(Number(e.target.value))}
                  className="h-8 rounded-full border border-[#DED4BF] bg-white pl-3.5 pr-6 text-[0.72rem] font-semibold normal-case tracking-normal text-[#1E332A] outline-none transition focus:border-[#0E4A27]"
                >
                  <option value={1}>Any size</option>
                  <option value={7}>7+ passengers</option>
                  <option value={12}>12+ passengers</option>
                  <option value={17}>17+ passengers</option>
                  <option value={26}>26+ passengers</option>
                </select>
              </label>
            </div>
          </motion.div>

          {/* Vehicle card grid */}
          {list.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-[#E6DAC4] bg-white p-10 text-center shadow-[0_4px_18px_-10px_rgba(23,42,37,0.12)]">
              <p className="font-display text-2xl font-semibold text-[#172A25]">No vehicles match those filters</p>
              <p className="mt-1.5 text-sm text-[#586860]">Try lowering the minimum seat count or viewing all vehicles.</p>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setMinSeats(1);
                }}
                className="mt-5 inline-flex min-h-[40px] items-center rounded-full bg-[#0E4A27] px-5 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#09381C]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <motion.div layout className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {list.map((v, idx) => {
                  const badge = badgeFor(v);
                  const chips = featureChips(v);
                  const saved = isWishlisted("vehicle", v.slug);
                  return (
                    <motion.article
                      key={v.slug}
                      layout
                      initial={{ opacity: 0, y: 20, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.06, 0.36), ease: EASE }}
                      className="group relative flex flex-col rounded-[18px] border border-[#E6DAC4] bg-white p-3.5 shadow-[0_3px_14px_-4px_rgba(23,42,37,0.06)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-[#D4B572] hover:shadow-[0_18px_40px_-16px_rgba(9,44,37,0.2)]"
                    >
                      {/* Vehicle image well */}
                      <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] bg-[#F5F1E9]">
                        <SmartImage
                          image={v.image}
                          sizes="(min-width:1024px) 30vw, (min-width:640px) 46vw, 96vw"
                          className="absolute inset-0"
                          imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.045]"
                        />

                        <span
                          className={cn(
                            "absolute left-2.5 top-2.5 z-10 rounded-md border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.09em] backdrop-blur-sm",
                            badge.className,
                          )}
                        >
                          {badge.label}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            toggleWishlist({
                              kind: "vehicle",
                              slug: v.slug,
                              title: v.name,
                              subtitle: `${v.seats} Seater`,
                              href: `/fleet/${v.slug}`,
                              imageSrc: v.image.src,
                            })
                          }
                          aria-label={`${saved ? "Remove from" : "Save to"} wishlist: ${v.name}`}
                          aria-pressed={saved}
                          className={cn(
                            "absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition",
                            saved
                              ? "border-coral bg-coral text-white"
                              : "border-white/70 bg-white/80 text-[#2E4239] hover:bg-white hover:text-[#0E4A27]",
                          )}
                        >
                          <Heart className={cn("h-3.5 w-3.5", saved && "fill-white")} />
                        </button>

                        {v.image.representative && (
                          <span className="absolute bottom-2 left-2.5 z-10 rounded-full bg-[#092C25]/70 px-2 py-0.5 text-[9.5px] font-medium text-white/95 backdrop-blur-sm">
                            Representative photo
                          </span>
                        )}
                      </div>

                      {/* Card body */}
                      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-4">
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="text-[1.1rem] font-bold leading-snug tracking-[-0.01em] text-[#172A25]">
                            <Link
                              href={`/fleet/${v.slug}`}
                              className="transition-colors hover:text-[#0E4A27] focus-visible:outline-offset-2"
                            >
                              {v.name}
                            </Link>
                          </h2>
                          <span className="shrink-0 whitespace-nowrap pt-0.5 text-[0.76rem] font-semibold text-[#3C4F46]">
                            {v.seats} Seater
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-3 text-[0.8rem] leading-[1.55] text-[#55655D]">
                          {v.summary}
                        </p>

                        {chips.length > 0 && (
                          <ul className="mt-3.5 flex flex-wrap gap-1.5" aria-label="Features">
                            {chips.map((chip) => (
                              <li
                                key={chip}
                                className="rounded border border-[#E5DBCA] bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[#3B4C44]"
                              >
                                {chip}
                              </li>
                            ))}
                          </ul>
                        )}

                        {v.startingPrice && (
                          <p className="mt-3 text-[0.74rem] font-semibold text-[#0E4A27]">
                            From {inr(v.startingPrice.amount)}
                            {v.startingPrice.illustrative ? " (indicative)" : ""}
                          </p>
                        )}

                        <div className="mt-auto flex items-center gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() =>
                              openEnquiry({
                                kind: "VEHICLE",
                                vehicleSlug: v.slug,
                                passengers: v.seats,
                              })
                            }
                            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1A633C] px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#104A2B] active:scale-[0.98]"
                          >
                            <span>Book Now</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Chat on WhatsApp about ${v.name}`}
                            title={`WhatsApp: ${v.name}`}
                            onClick={() => openWhatsappPreview(waMessages.vehicle(v.name), v.name)}
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#389E5C] text-white transition hover:bg-[#2C824A] active:scale-[0.98]"
                          >
                            <svg
                              viewBox="0 0 28 28"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="h-5 w-5"
                              aria-hidden="true"
                            >
                              <path d="M3 25l1.8-6A11 11 0 1 1 9 23.2z" />
                              <path
                                d="M10 9c-1 2 0 5 3 8s6 4 8 3c.5-1 .3-1.7-.3-2l-2-1c-.6-.2-1 .3-1.4.8-1.5-.6-3.2-2.3-3.8-3.8.5-.4 1-.8.8-1.4l-1-2c-.3-.6-1-.8-2.3-.6z"
                                fill="currentColor"
                                stroke="none"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Custom Fleet Quote callout card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative mt-12 rounded-xl border border-[#DFC793] bg-[#FCF9F2] p-1.5 shadow-[0_6px_26px_-14px_rgba(110,82,28,0.22)]"
          >
            <div className="relative rounded-lg border border-[#E9D9B5] px-6 py-10 text-center sm:px-10 sm:py-12">
              <p className="font-sans text-[0.68rem] font-bold uppercase tracking-[0.2em] text-[#A27C32]">
                Custom Requirements?
              </p>
              <h2 className="mt-2 font-display text-[clamp(1.85rem,3.4vw,2.65rem)] font-semibold leading-tight text-[#172A25]">
                Need a Custom Fleet Quote?
              </h2>
              <p className="mx-auto mt-2.5 max-w-lg text-[0.86rem] leading-relaxed text-[#52625A]">
                Planning a large event or corporate gathering? We specialize in multi-vehicle coordination. Contact us for a customized quote.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openEnquiry({ kind: "VEHICLE" })}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#E4BD62] px-5 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-[#172A25] shadow-sm transition hover:bg-[#D7AE4D] active:scale-[0.98]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Get Custom Quote</span>
                </button>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#DDD3BE] bg-white px-5 text-[0.76rem] font-semibold text-[#1E332A] transition hover:border-[#C6A662] hover:text-[#0E4A27]"
                >
                  <span>Standard Booking Form</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </section>
      </div>
    </MotionConfig>
  );
}
