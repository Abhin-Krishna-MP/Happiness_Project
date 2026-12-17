"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Car, Compass, Globe, Heart, Home, MapPin, MessageCircle, MoreHorizontal, PartyPopper, Phone, Route, Scale, Send, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { useI18n } from "@/lib/i18n/context";
import { LOCALE_META, type Locale } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

const LOCALES: Locale[] = ["en", "ml", "hi"];

export function MobileBottomNav({ phoneE164 }: { phoneE164: string }) {
  const pathname = usePathname();
  const { wishlist, compareSlugs, setWishlistOpen, setCompareOpen, setAssistantOpen, openEnquiry, openWhatsappPreview } = useSiteState();
  const { locale, setLocale, t } = useI18n();
  const [sheet, setSheet] = useState<"explore" | "more" | null>(null);

  const tabs = [
    { key: "home", label: t.mobileNav.home, icon: Home, active: pathname === "/" && !sheet, href: "/" },
    { key: "explore", label: t.mobileNav.explore, icon: Compass, active: sheet === "explore" || pathname.startsWith("/destinations") || pathname.startsWith("/packages") || pathname.startsWith("/fleet") || pathname.startsWith("/events") },
    { key: "plan", label: t.mobileNav.plan, icon: Route, active: pathname.startsWith("/plan") && !sheet, href: "/plan" },
    { key: "wishlist", label: t.mobileNav.wishlist, icon: Heart, active: false, badge: wishlist.length },
    { key: "more", label: t.mobileNav.more, icon: MoreHorizontal, active: sheet === "more" },
  ] as const;

  return (
    <>
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-ivory-50/95 backdrop-blur-xl pb-safe lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {tabs.map((item) => {
            const inner = (
              <>
                <span className="relative">
                  <item.icon className={cn("h-5 w-5", item.key === "wishlist" && wishlist.length > 0 && "text-coral")} />
                  {"badge" in item && item.badge > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-coral px-1 text-[9px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
              </>
            );
            const cls = cn(
              "flex min-h-[58px] w-full flex-col items-center justify-center gap-1 transition-colors",
              item.active ? "text-coral" : "text-navy/70 hover:text-emerald",
            );

            if ("href" in item) {
              return (
                <li key={item.key}>
                  <Link href={item.href} onClick={() => setSheet(null)} className={cls}>
                    {inner}
                  </Link>
                </li>
              );
            }
            return (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => {
                    if (item.key === "wishlist") {
                      setSheet(null);
                      setWishlistOpen(true);
                    } else if (item.key === "explore") {
                      setSheet((s) => (s === "explore" ? null : "explore"));
                    } else {
                      setSheet((s) => (s === "more" ? null : "more"));
                    }
                  }}
                  className={cls}
                >
                  {inner}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Mobile bottom sheets */}
      <AnimatePresence>
        {sheet && (
          <div className="fixed inset-0 z-[75] flex items-end lg:hidden" role="dialog" aria-modal="true" aria-label={sheet === "explore" ? "Explore services" : "More options"}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheet(null)}
              className="fixed inset-0 bg-emerald-950/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
              className="relative z-10 w-full rounded-t-3xl bg-ivory-50 p-5 text-navy shadow-lift pb-safe"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-navy">
                  {sheet === "explore" ? "Explore Kerala & Services" : "Concierge & Settings"}
                </h2>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  aria-label={t.common.close}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-navy/15 bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {sheet === "explore" ? (
                <div className="grid grid-cols-2 gap-3 pb-4">
                  <Link href="/packages" onClick={() => setSheet(null)} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                    <Compass className="h-6 w-6 text-coral" />
                    <p className="mt-2 font-display text-xl font-semibold">{t.nav.tours}</p>
                    <p className="mt-0.5 text-xs text-navy-500">Kerala &amp; India itineraries</p>
                  </Link>
                  <Link href="/fleet" onClick={() => setSheet(null)} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                    <Car className="h-6 w-6 text-teal" />
                    <p className="mt-2 font-display text-xl font-semibold">{t.nav.vehicles}</p>
                    <p className="mt-0.5 text-xs text-navy-500">Travellers, Urbania &amp; Innova</p>
                  </Link>
                  <Link href="/events" onClick={() => setSheet(null)} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                    <PartyPopper className="h-6 w-6 text-gold-700" />
                    <p className="mt-2 font-display text-xl font-semibold">{t.nav.events}</p>
                    <p className="mt-0.5 text-xs text-navy-500">Weddings, décor &amp; Sadya</p>
                  </Link>
                  <Link href="/destinations" onClick={() => setSheet(null)} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                    <MapPin className="h-6 w-6 text-emerald" />
                    <p className="mt-2 font-display text-xl font-semibold">{t.nav.destinations}</p>
                    <p className="mt-0.5 text-xs text-navy-500">Interactive Kerala explorer</p>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4 pb-4">
                  <div className="rounded-2xl bg-white p-3.5 shadow-soft">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy/60">
                      <Globe className="h-3.5 w-3.5 text-teal" /> Language
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {LOCALES.map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setLocale(code)}
                          className={cn(
                            "min-h-[40px] rounded-xl text-xs font-semibold transition",
                            locale === code ? "bg-emerald text-ivory" : "bg-ivory text-navy",
                          )}
                        >
                          {LOCALE_META[code].native}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSheet(null);
                        setAssistantOpen(true);
                      }}
                      className="flex min-h-[48px] items-center gap-2.5 rounded-2xl bg-emerald px-4 text-xs font-semibold text-ivory"
                    >
                      <Bot className="h-4 w-4 text-gold" />
                      Travel Concierge
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSheet(null);
                        openEnquiry({ kind: "TOUR" });
                      }}
                      className="flex min-h-[48px] items-center gap-2.5 rounded-2xl bg-coral px-4 text-xs font-semibold text-white"
                    >
                      <Send className="h-4 w-4" />
                      {t.common.enquireNow}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSheet(null);
                        openWhatsappPreview("Hello Happiness Projects, I would like to plan a journey or celebration.", "General enquiry");
                      }}
                      className="flex min-h-[48px] items-center gap-2.5 rounded-2xl bg-white px-4 text-xs font-semibold text-navy ring-1 ring-navy/10"
                    >
                      <MessageCircle className="h-4 w-4 text-[#1f9d55]" />
                      WhatsApp
                    </button>
                    <a
                      href={`tel:${phoneE164}`}
                      className="flex min-h-[48px] items-center gap-2.5 rounded-2xl bg-white px-4 text-xs font-semibold text-navy ring-1 ring-navy/10"
                    >
                      <Phone className="h-4 w-4 text-teal" />
                      {t.nav.callUs}
                    </a>
                  </div>

                  {compareSlugs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSheet(null);
                        setCompareOpen(true);
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-gold bg-cream px-4 text-xs font-bold text-navy"
                    >
                      <Scale className="h-4 w-4 text-emerald" />
                      Compare Selected Packages ({compareSlugs.length})
                    </button>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs font-semibold text-navy/80">
                    <Link href="/journal" onClick={() => setSheet(null)} className="rounded-xl bg-white py-2.5 ring-1 ring-navy/5">
                      {t.nav.journal}
                    </Link>
                    <Link href="/about" onClick={() => setSheet(null)} className="rounded-xl bg-white py-2.5 ring-1 ring-navy/5">
                      {t.nav.about}
                    </Link>
                    <Link href="/contact" onClick={() => setSheet(null)} className="rounded-xl bg-white py-2.5 ring-1 ring-navy/5">
                      {t.nav.contact}
                    </Link>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
