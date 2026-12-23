"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import type { Vehicle } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import styles from "./fleet-catalogue.module.css";

type FilterKey = "all" | "economy" | "family" | "group" | "premium";

const FILTERS: {
  key: FilterKey;
  label: string;
  match: (v: Vehicle) => boolean;
}[] = [
  { key: "all", label: "All Vehicles", match: () => true },
  { key: "economy", label: "Economy & Sedans", match: (v) => v.category === "car" && !isAmg(v) },
  { key: "family", label: "Family (Innova)", match: (v) => v.category === "muv" },
  {
    key: "group",
    label: "Group & Vans",
    match: (v) => v.category === "traveller" || v.category === "van" || v.category === "bus",
  },
  {
    key: "premium",
    label: "☆ Premium Rides",
    match: (v) => v.category === "van" || isAmg(v),
  },
];

function isAmg(v: Vehicle): boolean {
  const s = `${v.slug} ${v.name}`.toLowerCase();
  return s.includes("amg") || s.includes("benz");
}

function categoryLabelFor(v: Vehicle): string {
  if (isAmg(v)) return "Mercedes-AMG";
  switch (v.category) {
    case "car":
      return "Economy";
    case "muv":
      return "Family";
    case "traveller":
      return "Group";
    case "van":
      return "Luxury van";
    case "bus":
      return "Coach";
  }
}

function vehicleArtFor(v: Vehicle): string {
  const s = `${v.slug} ${v.name}`.toLowerCase();
  if (s.includes("e53") || s.includes("e 53")) return "/fleet/e53.png";
  if (s.includes("cla45") || s.includes("cla 45")) return "/fleet/cla45.png";
  if (s.includes("a35") || s.includes("a 35")) return "/fleet/a35.png";
  if (s.includes("urbania")) return "/fleet/urbania.png";
  if (s.includes("innova")) return "/fleet/innova.png";
  if (s.includes("26")) return "/fleet/t26.png";
  if (s.includes("20")) return "/fleet/t20.png";
  if (s.includes("17")) return "/fleet/t17.png";
  if (s.includes("14") || s.includes("12")) return "/fleet/t14.png";
  if (v.category === "bus") return "/fleet/coach.png";
  if (v.category === "van") return "/fleet/urbania.png";
  if (v.category === "traveller") return "/fleet/t17.png";
  if (v.category === "muv") return "/fleet/innova.png";
  return "/fleet/dzire.png";
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function FleetCatalogueClient({ vehicles }: { vehicles: Vehicle[] }) {
  const { openEnquiry } = useSiteState();
  const [filter, setFilter] = useState<FilterKey>("all");

  const activeFilter = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];

  const list = useMemo(
    () => vehicles.filter((v) => activeFilter.match(v)),
    [vehicles, activeFilter],
  );

  const scrollToCatalogue = () => {
    const el = document.getElementById("fleet");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative overflow-x-clip bg-[#EEE2D3] text-[#111C12]">
        {/* Editorial Hero matching v4 #stage */}
        <section
          className="relative overflow-hidden bg-cover bg-top pb-12 pt-36 sm:pb-14 sm:pt-40 lg:pb-16 lg:pt-44"
          style={{ backgroundImage: "url(/fleet/background.jpg)" }}
        >
          <div className="container relative z-10">
            <div className="max-w-[38rem]">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: EASE }}
                className="flex items-center gap-3"
              >
                <span className="h-px w-[51px] bg-[#A98A55]" />
                <span className="font-sans text-[13px] font-medium uppercase tracking-[2px] text-[#9A7130]">
                  OUR FLEET
                </span>
                <span className="h-px w-[45px] bg-[#A98A55]/45" />
              </motion.div>

              <h1 className="mt-3 font-display text-[clamp(3rem,5.8vw,5.8rem)] font-normal leading-[0.98] tracking-[-0.02em] text-[#111C12]">
                <span className="block overflow-hidden pb-1">
                  <motion.span
                    initial={{ y: "105%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.65, delay: 0.1, ease: EASE }}
                    className="block"
                  >
                    Journeys,
                  </motion.span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <motion.span
                    initial={{ y: "105%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.72, delay: 0.2, ease: EASE }}
                    className="block"
                  >
                    Made <em className="italic text-[#A87722]">Exceptional.</em>
                  </motion.span>
                </span>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.34, ease: EASE }}
                className="mt-4 max-w-[33rem] font-display text-[17px] italic leading-[1.45] text-[#111C12]"
              >
                A premium fleet of chauffeur-driven vehicles for
                <br className="hidden sm:inline" /> every occasion — be it a family trip, a corporate tour or a special celebration.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.44, ease: EASE }}
                className="mt-6"
              >
                <button
                  type="button"
                  onClick={scrollToCatalogue}
                  className="group inline-flex items-center gap-3.5 text-[16px] font-medium text-[#111C12] transition-colors hover:text-[#9A7130]"
                >
                  <span>Explore Our Fleet</span>
                  <span className="inline-grid h-[37px] w-[37px] place-items-center rounded-full border-[1.5px] border-[#9D7328] text-[20px] transition-colors duration-200 group-hover:bg-[#A87722] group-hover:text-white">
                    →
                  </span>
                </button>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Fleet Filter Header & 3-Column Card Grid */}
        <section id="fleet" className="mx-auto max-w-[1400px] px-7 pb-10 pt-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <span className="text-[13px] tracking-[2px] text-[#3A3A2C]">
              EXPLORE THE COLLECTION
            </span>

            <div className="flex flex-wrap gap-2.5">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      "cursor-pointer rounded-[40px] border px-[18px] py-[11px] font-sans text-[14px] font-medium transition duration-300",
                      active
                        ? "border-[#17372A] bg-[#17372A] text-white"
                        : "border-[#DDCBA8] bg-[#F9F3E9] text-[#152017] hover:border-[#B79256]",
                    )}
                  >
                    {f.label}
                    {f.key === "all" && (
                      <span className="ml-1.5 inline-block rounded-[20px] bg-[#CDAE72] px-2 py-0.5 text-[12px] font-semibold text-[#17231B]">
                        {vehicles.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span className="text-[13px] tracking-[2px] text-[#3A3A2C]">
              VEHICLES AVAILABLE
            </span>
          </div>

          {list.length === 0 ? (
            <div className="rounded-[24px] border border-[#FFFDF7] bg-[#F8F2E8] p-10 text-center shadow-[0_14px_34px_rgba(90,60,20,0.12)]">
              <p className="font-display text-2xl text-[#111C12]">
                No vehicles match this category
              </p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="mt-5 inline-flex items-center rounded-[40px] bg-[#17372A] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#0F2A1D]"
              >
                Show All Vehicles
              </button>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 gap-[30px] md:grid-cols-2 lg:grid-cols-3"
            >
              <AnimatePresence mode="popLayout">
                {list.map((v, idx) => (
                  <motion.article
                    key={v.slug}
                    layout
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{
                      duration: 0.65,
                      delay: Math.min(idx * 0.08, 0.4),
                      ease: EASE,
                    }}
                    className={styles.vc}
                  >
                    <div className={styles.card}>
                      <svg className={styles.bg} viewBox="0 0 626 397" aria-hidden="true">
                        <path
                          d="M330 0C470 70 420 230 250 320H626V0Z"
                          fill="#e9dcc4"
                          opacity=".45"
                        />
                        <path
                          d="M626 6C560 90 540 215 300 322H360C540 270 590 150 626 90Z"
                          fill="#c4a368"
                        />
                        <path
                          d="M626 14C565 110 545 225 325 322H626Z"
                          fill="#17372a"
                        />
                        <path
                          d="M0 285C80 330 170 330 260 300L250 322H0Z"
                          fill="#fffaf0"
                          opacity=".8"
                        />
                      </svg>

                      <p className={styles.cat}>{categoryLabelFor(v)}</p>
                      <h2 className={cn(styles.title, "font-display")}>{v.name}</h2>
                      <p className={styles.desc}>{v.summary}</p>

                      <img
                        src={vehicleArtFor(v)}
                        alt={v.name}
                        className={styles.img}
                      />

                      <div className={styles.bar}>
                        <span className={styles.barInfo}>
                          <svg viewBox="0 0 24 16" className={styles.barPeople} aria-hidden="true">
                            <path d="M8 7a3 3 0 100-6 3 3 0 000 6zm9 0a3 3 0 100-6 3 3 0 000 6zM1 15c0-8 14-8 14 0zm15 0c0-3-1-5-2-6 4-2 9 0 9 6z" />
                          </svg>
                          {v.seats} SEATER
                          <i className={styles.barDot}>•</i>
                          {v.airConditioned === false ? "NON-AC" : "❄ AC"}
                        </span>

                        <Link
                          href={`/fleet/${v.slug}`}
                          aria-label={`View details of ${v.name}`}
                          className={styles.viewLink}
                        >
                          View Details <b className={styles.viewArrow}>→</b>
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>

        {/* Custom Fleet Quote Section (#quote) */}
        <section id="quote" className="mx-auto mt-5 max-w-[1400px] px-7 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="rounded-[30px] border border-[#DCC99C] bg-[#F8F2E8] px-6 py-16 shadow-[0_16px_40px_rgba(90,60,20,0.1)] outline outline-1 -outline-offset-8 outline-[#E8DABB]"
          >
            <p className="font-sans text-[13px] font-bold tracking-[3px] text-[#93743D]">
              CUSTOM REQUIREMENTS?
            </p>
            <h2 className="my-3.5 font-display text-[clamp(34px,5vw,54px)] font-medium leading-[1.15] text-[#111C12]">
              Need a Custom Fleet Quote?
            </h2>
            <p className="mx-auto max-w-[500px] leading-[1.6] text-[#4A544A]">
              Planning a large event or corporate gathering? We specialize in multi-vehicle
              coordination. Contact us for a customized quote.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3.5">
              <button
                type="button"
                onClick={() => openEnquiry({ kind: "VEHICLE" })}
                className="inline-flex items-center rounded-[40px] border border-[#1F362A] bg-[#1F362A] px-[30px] py-[15px] text-[15px] font-semibold tracking-[1.5px] text-[#DCC291] transition duration-300 hover:-translate-y-[3px] hover:shadow-[0_10px_20px_rgba(0,0,0,0.15)]"
              >
                ◯&nbsp; GET CUSTOM QUOTE
              </button>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-[40px] border border-[#D6C29A] px-[30px] py-[15px] text-[15px] text-[#111C12] transition duration-300 hover:-translate-y-[3px] hover:shadow-[0_10px_20px_rgba(0,0,0,0.12)]"
              >
                <span>Standard Booking Form</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </section>

        <p className="px-5 py-11 text-center text-[13px] tracking-[4px] text-[#3A3A2C]">
          TRAVEL &nbsp;•&nbsp; EXPLORE &nbsp;•&nbsp; CELEBRATE
        </p>
      </div>
    </MotionConfig>
  );
}
