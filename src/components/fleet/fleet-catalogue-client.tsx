"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { VehicleCard } from "@/components/cards/vehicle-card";
import type { Vehicle, VehicleCategory } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const CATEGORIES: { key: "all" | VehicleCategory; label: string }[] = [
  { key: "all", label: "All Vehicles" },
  { key: "traveller", label: "Travellers" },
  { key: "van", label: "Premium Vans" },
  { key: "muv", label: "Innova / MUV" },
  { key: "bus", label: "49-Seater Coach" },
  { key: "car", label: "Sedans & Cars" },
];

export function FleetCatalogueClient({ vehicles }: { vehicles: Vehicle[] }) {
  const [cat, setCat] = useState<"all" | VehicleCategory>("all");
  const [minSeats, setMinSeats] = useState<number>(1);

  const list = useMemo(
    () => vehicles.filter((v) => (cat === "all" || v.category === cat) && v.seats >= minSeats),
    [vehicles, cat, minSeats],
  );

  return (
    <section className="container py-12 sm:py-16">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCat(c.key)}
              className={cn(
                "min-h-[40px] shrink-0 rounded-full px-4 text-xs font-semibold transition",
                cat === c.key ? "bg-emerald text-ivory shadow-soft" : "bg-white text-navy ring-1 ring-navy/10 hover:ring-teal/40",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-navy/70">
          <span>Minimum Seats</span>
          <select
            value={minSeats}
            onChange={(e) => setMinSeats(Number(e.target.value))}
            className="h-10 rounded-full border border-navy/15 bg-white px-4 text-xs font-semibold text-navy outline-none focus:border-teal"
          >
            <option value={1}>Any size</option>
            <option value={7}>7+ passengers</option>
            <option value={12}>12+ passengers</option>
            <option value={17}>17+ passengers</option>
            <option value={26}>26+ passengers</option>
          </select>
        </label>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((v) => (
          <VehicleCard key={v.slug} v={v} />
        ))}
      </div>

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl2 bg-emerald p-8 text-ivory sm:flex-row sm:items-center">
        <div>
          <p className="eyebrow text-gold-300">Instant Trip Estimator</p>
          <p className="mt-1 font-display text-3xl">Want an indicative transport estimate first?</p>
        </div>
        <Link href="/#estimator" className="btn bg-ivory text-emerald hover:bg-white">
          Open the trip estimator
        </Link>
      </div>
    </section>
  );
}
