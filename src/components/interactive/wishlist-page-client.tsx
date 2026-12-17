"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock, Heart, Send, Trash2 } from "lucide-react";
import { useSiteState, type WishlistKind } from "@/components/providers/site-state";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

export function WishlistPageClient() {
  const { wishlist, removeWishlist, clearWishlist, recentlyViewed, clearRecentlyViewed, openEnquiry } = useSiteState();
  const { t } = useI18n();
  const [filter, setFilter] = useState<"all" | WishlistKind>("all");

  const filtered = filter === "all" ? wishlist : wishlist.filter((x) => x.kind === filter);
  const tabs: { key: "all" | WishlistKind; label: string }[] = [
    { key: "all", label: t.wishlist.tabs.all },
    { key: "package", label: t.wishlist.tabs.package },
    { key: "destination", label: t.wishlist.tabs.destination },
    { key: "vehicle", label: t.wishlist.tabs.vehicle },
    { key: "event", label: t.wishlist.tabs.event },
    { key: "itinerary", label: t.wishlist.tabs.itinerary },
  ];

  return (
    <div className="container space-y-16 py-12 sm:py-16">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "min-h-[40px] shrink-0 rounded-full px-4 text-xs font-semibold transition",
                  filter === tab.key ? "bg-emerald text-ivory" : "bg-white text-navy ring-1 ring-navy/10",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filtered.length > 0 && (
            <div className="flex gap-2">
              <button type="button" onClick={clearWishlist} className="btn-ghost min-h-[40px] px-4 text-xs">
                Clear Saved
              </button>
              <button
                type="button"
                onClick={() =>
                  openEnquiry({
                    kind: "TOUR",
                    prefillMessage: `Saved items:\n${filtered.map((x) => `• ${x.title}`).join("\n")}`,
                  })
                }
                className="btn-coral min-h-[40px] px-4 text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                {t.wishlist.enquireSelected}
              </button>
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-xl2 bg-white p-10 text-center shadow-soft">
            <Heart className="mx-auto h-10 w-10 text-coral/50" />
            <p className="mt-3 font-display text-3xl text-navy">{t.wishlist.empty}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/packages" className="btn-primary">Explore Packages</Link>
              <Link href="/destinations" className="btn-ghost">Explore Destinations</Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <div key={item.id} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                {item.imageSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imageSrc} alt={item.title} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-emerald text-xs font-bold uppercase text-gold">
                    {item.kind}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal">{item.kind}</span>
                  <Link href={item.href} className="block truncate font-display text-2xl font-semibold text-navy hover:text-teal">
                    {item.title}
                  </Link>
                  <p className="truncate text-xs text-navy-500">{item.subtitle}</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => removeWishlist(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-navy/50 hover:bg-coral-100 hover:text-coral-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <Link
                    href={item.href}
                    aria-label={`Open ${item.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory text-navy hover:bg-emerald hover:text-ivory"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {recentlyViewed.length > 0 && (
        <section className="border-t border-navy/10 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-3xl text-navy">
              <Clock className="h-5 w-5 text-teal" />
              {t.wishlist.recentlyViewed}
            </h2>
            <button type="button" onClick={clearRecentlyViewed} className="text-xs font-bold text-coral-600 hover:underline">
              {t.wishlist.clearHistory}
            </button>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.map((item) => (
              <Link
                key={`${item.kind}:${item.slug}`}
                href={item.href}
                className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5 transition hover:shadow-lift"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal">{item.kind}</p>
                <p className="mt-1 font-display text-2xl font-medium text-navy">{item.title}</p>
                <p className="mt-0.5 truncate text-xs text-navy-500">{item.subtitle}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
