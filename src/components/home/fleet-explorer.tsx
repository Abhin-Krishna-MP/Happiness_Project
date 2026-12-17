"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Users } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import type { Vehicle } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/** 7 ─ Fleet: pick a group size, see which vehicles fit. */
export function FleetExplorer({ vehicles }: { vehicles: Vehicle[] }) {
  const max = Math.max(...vehicles.map((v) => v.seats));
  const [pax, setPax] = useState(12);
  const best = useMemo(() => vehicles.filter((v) => v.seats >= pax).sort((a, b) => a.seats - b.seats)[0] ?? null, [pax, vehicles]);
  const shown = best ?? vehicles[vehicles.length - 1];

  return (
    <section className="bg-ivory-200/60 py-24 sm:py-32">
      <div className="container grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:items-center">
        <div>
          <div className="flex items-center gap-3"><span className="hairline" /><p className="eyebrow text-forest">Explore our fleet</p></div>
          <h2 className="mt-5 font-display text-display-md font-medium text-navy">How many of you <em className="text-forest">are travelling?</em></h2>
          <p className="mt-5 text-lg text-navy-500">Move the slider and we&rsquo;ll suggest the right vehicle, from a car for two to a 49-seater for the whole family.</p>

          <div className="mt-10 rounded-xl2 bg-white p-6 shadow-soft">
            <label htmlFor="pax" className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-navy">Passengers</span>
              <span className="font-display text-5xl font-semibold tabular-nums text-emerald">{pax}</span>
            </label>
            <input
              id="pax" type="range" min={1} max={max} value={pax} onChange={(e) => setPax(Number(e.target.value))}
              className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-ivory-200 accent-emerald"
              aria-valuetext={`${pax} passengers`}
            />
            <div className="mt-6 flex flex-wrap gap-2">
              {vehicles.map((v) => (
                <button
                  key={v.slug} type="button" onClick={() => setPax(v.seats)}
                  className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors", shown.slug === v.slug ? "border-emerald bg-emerald text-ivory" : v.seats >= pax ? "border-navy/15 text-navy hover:border-navy/40" : "border-navy/5 text-navy/35")}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <motion.div key={shown.slug} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="overflow-hidden rounded-xl2 bg-white shadow-lift">
          <div className="relative aspect-[16/10]">
            <SmartImage image={shown.image} sizes="(min-width:1024px) 55vw, 100vw" className="absolute inset-0" />
            {shown.image.representative && <span className="absolute bottom-3 left-3 rounded-full bg-navy/70 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur">Representative photo</span>}
            <span className="absolute right-4 top-4 rounded-full bg-gold px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy">{best ? "Suggested for your group" : "Our largest vehicle"}</span>
          </div>
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h3 className="font-display text-4xl text-navy">{shown.name}</h3>
                <p className="mt-1 flex items-center gap-2 text-forest"><Users className="h-4 w-4" />Up to {shown.seats} passengers</p>
              </div>
              <Link href={`/fleet/${shown.slug}`} className="btn-primary">View details <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <p className="mt-4 text-navy-500">{shown.summary}</p>
            <p className="mt-2 text-sm text-navy/70">Ideal for: {shown.suitableFor.join(" · ")}</p>
            {!best && <p className="mt-3 text-sm font-semibold text-coral-600">For more than {max} passengers we can combine vehicles — ask us.</p>}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
