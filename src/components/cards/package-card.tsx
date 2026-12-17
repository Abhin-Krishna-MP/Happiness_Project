import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import type { TourPackage } from "@/lib/content/types";
import { cn, inr } from "@/lib/utils";

export function PackageCard({ p, className, tall = false }: { p: TourPackage; className?: string; tall?: boolean }) {
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-xl2 bg-white shadow-soft transition-shadow duration-500 hover:shadow-lift", className)}>
      <div className={cn("relative overflow-hidden", tall ? "aspect-[4/5]" : "aspect-[4/3]")}>
        <SmartImage image={p.image} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="absolute inset-0" imgClassName="group-hover:scale-[1.06]" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <span className="rounded-full bg-ivory/90 px-3 py-1 text-[11px] font-semibold text-navy backdrop-blur">{p.locationLabel}</span>
          {p.featured && <span className="rounded-full bg-gold px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy">Featured</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-medium text-forest"><Clock className="h-3.5 w-3.5" />{p.days} Days / {p.nights} Night{p.nights === 1 ? "" : "s"}</div>
        <h3 className="mt-2 font-display text-[1.7rem] font-semibold leading-tight text-navy">
          <Link href={`/packages/${p.slug}`} className="after:absolute after:inset-0">{p.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-navy-500">{p.highlights.join(" · ")}</p>
        <div className="mt-auto flex items-end justify-between pt-5">
          <div>
            {p.startingPrice ? (
              <>
                <p className="text-[11px] uppercase tracking-wider text-navy-500">Starting from</p>
                <p className="text-lg font-bold text-navy">{inr(p.startingPrice.amount)}<span className="text-xs font-medium text-navy-500"> /person</span></p>
                {p.startingPrice.illustrative && <p className="text-[10px] font-semibold uppercase tracking-wider text-coral-600">Sample price</p>}
              </>
            ) : <p className="text-sm font-semibold text-navy">Price on request</p>}
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory text-navy transition-all duration-500 group-hover:bg-emerald group-hover:text-ivory"><ArrowUpRight className="h-5 w-5" /></span>
        </div>
      </div>
    </article>
  );
}
