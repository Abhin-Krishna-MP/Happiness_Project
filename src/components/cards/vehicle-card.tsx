import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import type { Vehicle } from "@/lib/content/types";
import { cn } from "@/lib/utils";

export function VehicleCard({ v, className }: { v: Vehicle; className?: string }) {
  return (
    <article className={cn("group relative overflow-hidden rounded-xl2 bg-white shadow-soft transition-shadow duration-500 hover:shadow-lift", className)}>
      <div className="relative aspect-[16/10] overflow-hidden">
        <SmartImage image={v.image} sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="absolute inset-0" imgClassName="group-hover:scale-105" />
        {v.image.representative && <span className="absolute bottom-3 left-3 rounded-full bg-navy/70 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur">Representative photo</span>}
        {v.status === "maintenance" && <span className="absolute right-3 top-3 rounded-full bg-coral px-2.5 py-1 text-[10px] font-bold text-white">Under maintenance</span>}
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy"><Link href={`/fleet/${v.slug}`} className="after:absolute after:inset-0">{v.name}</Link></h3>
          <ArrowUpRight className="h-5 w-5 text-navy/40 transition-colors group-hover:text-coral" />
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-forest"><Users className="h-4 w-4" />Up to {v.seats} passengers</p>
        <p className="mt-2 text-sm text-navy-500">{v.summary}</p>
        <p className="mt-3 text-xs font-medium text-navy/60">Availability confirmed on enquiry</p>
      </div>
    </article>
  );
}
