"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, Heart, Send, Trash2, X } from "lucide-react";
import { useSiteState, type WishlistKind } from "@/components/providers/site-state";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

export function WishlistDrawer() {
  const {
    wishlist,
    removeWishlist,
    clearWishlist,
    recentlyViewed,
    clearRecentlyViewed,
    wishlistOpen,
    setWishlistOpen,
    openEnquiry,
  } = useSiteState();
  const { t } = useI18n();
  const [filter, setFilter] = useState<"all" | WishlistKind>("all");

  const filtered = filter === "all" ? wishlist : wishlist.filter((item) => item.kind === filter);

  const tabs: { key: "all" | WishlistKind; label: string }[] = [
    { key: "all", label: t.wishlist.tabs.all },
    { key: "package", label: t.wishlist.tabs.package },
    { key: "destination", label: t.wishlist.tabs.destination },
    { key: "vehicle", label: t.wishlist.tabs.vehicle },
    { key: "event", label: t.wishlist.tabs.event },
    { key: "itinerary", label: t.wishlist.tabs.itinerary },
  ];

  function handleEnquireAll() {
    const summary = filtered.map((x) => `• ${x.title} (${x.kind})`).join("\n");
    setWishlistOpen(false);
    openEnquiry({
      kind: filtered[0]?.kind === "vehicle" ? "VEHICLE" : filtered[0]?.kind === "event" ? "EVENT" : "TOUR",
      prefillMessage: `Saved wishlist items:\n${summary}`,
    });
  }

  return (
    <AnimatePresence>
      {wishlistOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-end sm:items-stretch" role="dialog" aria-modal="true" aria-label={t.wishlist.title}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setWishlistOpen(false)}
            className="fixed inset-0 bg-emerald-950/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
            className="relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-ivory-50 text-navy shadow-lift sm:max-h-none sm:w-[440px] sm:rounded-l-3xl sm:rounded-tr-none"
          >
            <div className="flex items-start justify-between gap-4 border-b border-navy/10 bg-ivory px-5 py-4 sm:px-6 sm:py-5">
              <div>
                <p className="eyebrow flex items-center gap-1.5 text-coral">
                  <Heart className="h-3.5 w-3.5 fill-coral" />
                  {wishlist.length} Saved
                </p>
                <h2 className="mt-1 font-display text-3xl font-medium text-navy">{t.wishlist.title}</h2>
                <p className="mt-0.5 text-xs text-navy-500">{t.wishlist.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                aria-label={t.common.close}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-navy/15 bg-white text-navy hover:bg-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-navy/10 bg-white px-5 py-2.5">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    "min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition",
                    filter === tab.key ? "bg-emerald text-ivory" : "bg-ivory text-navy hover:bg-cream",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5 pb-safe">
              {filtered.length === 0 ? (
                <div className="rounded-2xl bg-white p-7 text-center shadow-soft">
                  <Heart className="mx-auto h-8 w-8 text-coral/50" />
                  <p className="mt-3 text-sm leading-relaxed text-navy-500">{t.wishlist.empty}</p>
                  <Link href="/packages" onClick={() => setWishlistOpen(false)} className="btn-primary mt-5">
                    {t.bento.explorePackages}
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filtered.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-soft ring-1 ring-navy/5">
                      {item.imageSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.imageSrc} alt={item.title} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-emerald text-xs font-bold uppercase text-gold">
                          {item.kind}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal">{item.kind}</span>
                        <Link
                          href={item.href}
                          onClick={() => setWishlistOpen(false)}
                          className="block truncate font-display text-xl font-semibold text-navy hover:text-teal"
                        >
                          {item.title}
                        </Link>
                        <p className="truncate text-xs text-navy-500">{item.subtitle}</p>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => removeWishlist(item.id)}
                          aria-label={`${t.wishlist.remove} ${item.title}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-navy/50 hover:bg-coral-100 hover:text-coral-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <Link
                          href={item.href}
                          onClick={() => setWishlistOpen(false)}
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

              {recentlyViewed.length > 0 && (
                <section className="border-t border-navy/10 pt-5">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy/70">
                      <Clock className="h-3.5 w-3.5 text-teal" />
                      {t.wishlist.recentlyViewed}
                    </h3>
                    <button type="button" onClick={clearRecentlyViewed} className="text-xs font-semibold text-coral-600 hover:underline">
                      {t.wishlist.clearHistory}
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {recentlyViewed.slice(0, 4).map((item) => (
                      <Link
                        key={`${item.kind}:${item.slug}`}
                        href={item.href}
                        onClick={() => setWishlistOpen(false)}
                        className="group overflow-hidden rounded-xl border border-navy/10 bg-white p-2.5 transition hover:border-teal/40"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-teal">{item.kind}</p>
                        <p className="mt-0.5 truncate text-sm font-semibold text-navy group-hover:text-teal">{item.title}</p>
                        <p className="truncate text-[11px] text-navy-500">{item.subtitle}</p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {filtered.length > 0 && (
              <div className="flex gap-2 border-t border-navy/10 bg-ivory p-4 pb-safe">
                <button type="button" onClick={clearWishlist} className="btn-ghost px-4 text-xs">
                  {t.compare.clear}
                </button>
                <button type="button" onClick={handleEnquireAll} className="btn-coral flex-1 text-xs">
                  <Send className="h-3.5 w-3.5" />
                  {t.wishlist.enquireSelected}
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
