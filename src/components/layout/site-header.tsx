"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Globe, Heart, Menu, Phone, Search, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { Logo } from "@/components/ui/logo";
import { useI18n } from "@/lib/i18n/context";
import { LOCALE_META, type Locale } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import { AssistantWidget } from "./assistant-widget";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { NAV } from "./nav-config";
import { WhatsAppFab } from "./whatsapp-fab";
import styles from "./site-header.module.css";

const LOCALES: Locale[] = ["en", "ml", "hi"];

export function SiteHeader({ phoneE164, whatsappHref }: { phoneE164: string; whatsappHref: string }) {
  const pathname = usePathname();
  const { wishlist, setSearchOpen, setWishlistOpen, openEnquiry } = useSiteState();
  const { locale, setLocale, t } = useI18n();

  const [open, setOpen] = useState<string | null>(null);
  const [langOpen, setLangOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [passedHero, setPassedHero] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const langRef = useRef<HTMLDivElement>(null);

  const atHeroTop = pathname === "/" && !passedHero;
  const isFleetPage = pathname === "/fleet" || pathname.startsWith("/fleet/");
  const isServicePage =
    pathname === "/packages" ||
    pathname.startsWith("/packages/") ||
    pathname === "/events" ||
    pathname.startsWith("/events/");
  const useHomePillNav = isFleetPage || isServicePage;

  useEffect(() => {
    if (pathname !== "/") {
      setPassedHero(true);
      return;
    }
    const update = () => {
      const hero = document.getElementById("landing-hero");
      setPassedHero(hero !== null && hero.getBoundingClientRect().bottom <= 96);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  useEffect(() => {
    setMobile(false);
    setOpen(null);
    setLangOpen(false);
  }, [pathname]);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    if (mobile) document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobile(false);
        setOpen(null);
        setLangOpen(false);
      }
    };
    const onOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onOutside);
      if (mobile) document.body.style.overflow = overflow;
    };
  }, [mobile]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  const enter = (label: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(label);
  };
  const leave = () => {
    closeTimer.current = setTimeout(() => setOpen(null), 150);
  };
  const closeMobile = () => setMobile(false);

  if (useHomePillNav) {
    const pillNavItems = [
      { label: "Home", href: "/", active: false },
      { label: "Fleet", href: "/fleet", active: isFleetPage },
      { label: "Services", href: "/packages", active: isServicePage },
      { label: "Contact", href: "/contact", active: false },
    ];
    const enquiryKind = isFleetPage ? "VEHICLE" : pathname.startsWith("/events") ? "EVENT" : "TOUR";

    return (
      <>
        <header className="fixed inset-x-0 top-0 z-50 grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 px-[clamp(0.85rem,4.2vw,5.2rem)] pt-[max(0.75rem,env(safe-area-inset-top))] md:grid-cols-[1fr_auto_1fr] md:gap-x-[clamp(1rem,3vw,3rem)] md:pt-[max(1.1rem,env(safe-area-inset-top))]">
          <Link
            href="/"
            aria-label="Happiness Project home"
            className="inline-flex min-h-[44px] w-fit items-center justify-self-start"
          >
            <Logo variant="lockup" className="w-[clamp(5.8rem,8.5vw,9rem)]" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="col-span-2 row-start-2 flex h-[44px] items-center justify-self-center rounded-[40px] bg-[rgba(255,252,244,0.94)] px-[3px] text-[#122d22] shadow-[0_4px_16px_rgba(140,100,30,0.18),inset_0_0_0_1px_rgba(255,255,255,0.95)] backdrop-blur-[8px] md:col-span-1 md:col-start-2 md:row-start-1 md:h-[54px] md:px-[8px]"
          >
            {pillNavItems.map((item, idx) => {
              const prevActive = idx > 0 && pillNavItems[idx - 1].active;
              const showDivider = idx > 0 && !item.active && !prevActive;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex items-center rounded-[30px] font-display font-medium leading-none no-underline transition-colors",
                    item.active
                      ? "mx-[2px] h-[36px] bg-gradient-to-b from-[#0f5a2a] to-[#073a1a] bg-[#0b4a22] px-[clamp(1.1rem,1.85vw,1.85rem)] text-[0.88rem] text-white shadow-[0_0_0_1.5px_#d4a334,0_3px_8px_rgba(0,50,20,0.35)] md:h-[42px] md:text-[clamp(.92rem,1.15vw,1.12rem)]"
                      : "min-h-[36px] px-[clamp(0.85rem,1.45vw,1.45rem)] text-[0.88rem] text-[#122d22] hover:text-[#a67418] md:min-h-[40px] md:text-[clamp(.92rem,1.15vw,1.12rem)]",
                  )}
                >
                  {showDivider && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 top-1/2 h-[18px] w-px -translate-y-1/2 bg-[#dec07a]"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => openEnquiry({ kind: enquiryKind })}
            className="col-start-2 row-start-1 inline-flex min-h-[40px] w-fit items-center justify-center gap-3 justify-self-end whitespace-nowrap rounded-[40px] bg-gradient-to-b from-[#0f5a2a] to-[#063617] px-[1.1rem] font-display text-[0.92rem] font-medium leading-none text-white shadow-[0_0_0_2.5px_#d9a52b,0_6px_14px_rgba(60,50,0,0.3)] transition hover:-translate-y-[1px] hover:brightness-[1.08] md:col-start-3 md:min-h-[54px] md:px-8 md:text-[1.25rem]"
          >
            <span>Enquire</span>
            <svg
              width="24"
              height="14"
              viewBox="0 0 24 14"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-[14px] w-[22px] shrink-0"
            >
              <path d="M1 7h21M16 1l6 6-6 6" />
            </svg>
          </button>
        </header>

        <MobileBottomNav phoneE164={phoneE164} />

        <div>
          <WhatsAppFab />
          <AssistantWidget hideTrigger />
        </div>
      </>
    );
  }

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 px-3 transition-all duration-300 sm:px-5",
          atHeroTop ? "pt-3 sm:pt-5" : "pt-2.5",
          atHeroTop && styles.atHeroTop,
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-[1380px] items-center justify-between gap-2 rounded-full transition-all duration-300 sm:gap-3",
            atHeroTop
              ? "h-[64px] bg-ivory-50/85 px-4 shadow-glass ring-1 ring-white/75 backdrop-blur-xl sm:h-[68px] sm:px-6"
              : "h-[58px] bg-ivory-50/95 px-3.5 shadow-lift ring-1 ring-navy/10 backdrop-blur-xl sm:h-[62px] sm:px-5",
            styles.shell,
          )}
        >
          <Link href="/" aria-label="Happiness Project home" className={cn("shrink-0", styles.logo)} onClick={closeMobile}>
            <Logo className="w-24 sm:w-28" />
          </Link>

          <nav aria-label="Main" className="hidden xl:block">
            <ul className="flex items-center gap-0.5">
              {NAV.map((item) => {
                const label = t.nav[item.key];
                const active =
                  (atHeroTop && item.href === "/packages") ||
                  [item.href, ...(item.children?.map((child) => child.href) ?? [])].some((href) => {
                    const path = href.split(/[?#]/)[0];
                    return path !== "/" && (pathname === path || pathname.startsWith(`${path}/`));
                  });
                return (
                  <li
                    key={item.key}
                    className="relative"
                    onMouseEnter={() => item.children && enter(item.key)}
                    onMouseLeave={leave}
                  >
                    <div className="flex items-center">
                      <Link
                        href={item.href}
                        onClick={() => setOpen(null)}
                        className={cn(
                          "relative rounded-full px-3 py-2 text-[0.875rem] font-semibold transition-colors hover:text-emerald",
                          active ? "text-emerald" : "text-navy/80",
                        )}
                      >
                        {label}
                        {active && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-coral" />}
                      </Link>
                      {item.children && (
                        <button
                          type="button"
                          aria-label={`${label} menu`}
                          aria-expanded={open === item.key}
                          onClick={() => setOpen(open === item.key ? null : item.key)}
                          className="-ml-2 rounded-full p-1 text-navy/55 hover:text-navy"
                        >
                          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open === item.key && "rotate-180")} />
                        </button>
                      )}
                    </div>
                    <AnimatePresence>
                      {item.children && open === item.key && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 6 }}
                          transition={{ duration: 0.2 }}
                          className="absolute left-1/2 top-full w-[440px] pt-3 [translate:-50%_0]"
                        >
                          <ul className="grid grid-cols-2 gap-1 rounded-2xl bg-ivory-50 p-3 shadow-lift ring-1 ring-navy/10">
                            {item.children.map((c) => (
                              <li key={c.href + c.label}>
                                <Link
                                  href={c.href}
                                  onClick={() => setOpen(null)}
                                  className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-cream/80"
                                >
                                  <span className="block text-sm font-semibold text-navy">{c.label}</span>
                                  {c.description && <span className="mt-0.5 block text-xs text-navy-500">{c.description}</span>}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Compact tablet nav (lg to xl) */}
          <nav aria-label="Main compact" className="hidden lg:block xl:hidden">
            <ul className="flex items-center gap-0.5">
              {NAV.slice(0, 5).map((item) => {
                const label = t.nav[item.key];
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      className={cn(
                        "rounded-full px-2.5 py-2 text-xs font-semibold transition-colors hover:text-emerald",
                        active ? "text-emerald underline decoration-coral decoration-2 underline-offset-4" : "text-navy/80",
                      )}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Search trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t.nav.search}
              className="flex h-10 w-10 items-center justify-center rounded-full text-navy ring-1 ring-navy/10 transition hover:bg-white"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Wishlist trigger */}
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label={`${t.nav.wishlist} (${wishlist.length})`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-navy ring-1 ring-navy/10 transition hover:bg-white"
            >
              <Heart className={cn("h-4 w-4", wishlist.length > 0 && "fill-coral text-coral")} />
              {wishlist.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Language Selector */}
            <div ref={langRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                aria-expanded={langOpen}
                aria-label="Select language"
                className="flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-navy ring-1 ring-navy/10 transition hover:bg-white"
              >
                <Globe className="h-3.5 w-3.5 text-teal" />
                <span>{LOCALE_META[locale].label}</span>
                <ChevronDown className={cn("h-3 w-3 text-navy/60 transition-transform", langOpen && "rotate-180")} />
              </button>
              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute right-0 top-full mt-2 w-40 overflow-hidden rounded-2xl bg-ivory-50 p-1.5 shadow-lift ring-1 ring-navy/10"
                  >
                    {LOCALES.map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setLocale(code);
                          setLangOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition",
                          locale === code ? "bg-emerald text-ivory" : "text-navy hover:bg-cream",
                        )}
                      >
                        <span>{LOCALE_META[code].native}</span>
                        <span className="text-[10px] opacity-70">{LOCALE_META[code].label}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Plan Your Journey / Enquire CTA */}
            <button
              type="button"
              onClick={() => openEnquiry({ kind: "TOUR" })}
              className="btn hidden min-h-[42px] bg-gradient-to-r from-coral to-[#F0624F] px-5 text-xs font-bold text-white shadow-[0_10px_22px_-8px_rgba(255,113,85,.85)] hover:-translate-y-0.5 sm:inline-flex lg:px-5 lg:text-sm"
            >
              {t.nav.planJourney} <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobile((m) => !m)}
              aria-label={mobile ? "Close menu" : "Open menu"}
              aria-expanded={mobile}
              aria-controls="mobile-nav"
              className="flex h-10 w-10 items-center justify-center rounded-full text-navy ring-1 ring-navy/10 lg:hidden"
            >
              {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobile && (
            <motion.div
              id="mobile-nav"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="mx-auto mt-2 max-h-[calc(100dvh-130px)] max-w-[1360px] overflow-y-auto rounded-2xl bg-ivory-50 p-4 shadow-lift ring-1 ring-navy/10 lg:hidden"
            >
              <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-cream/70 p-2">
                <span className="text-xs font-semibold text-navy/70">Language</span>
                <div className="flex gap-1">
                  {LOCALES.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLocale(code)}
                      className={cn(
                        "min-h-[34px] rounded-full px-3 text-xs font-semibold transition",
                        locale === code ? "bg-emerald text-ivory" : "bg-white text-navy",
                      )}
                    >
                      {LOCALE_META[code].native}
                    </button>
                  ))}
                </div>
              </div>

              <nav aria-label="Mobile">
                <ul className="divide-y divide-navy/5">
                  {NAV.map((item) => {
                    const label = t.nav[item.key];
                    return (
                      <li key={item.key}>
                        {item.children ? (
                          <details className="group">
                            <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 font-display text-2xl text-navy">
                              {label}
                              <ChevronDown className="h-5 w-5 text-navy/50 transition-transform group-open:rotate-180" />
                            </summary>
                            <ul className="grid grid-cols-2 gap-1 pb-3">
                              {item.children.map((c) => (
                                <li key={c.href + c.label}>
                                  <Link
                                    href={c.href}
                                    onClick={closeMobile}
                                    className="block rounded-lg px-2 py-2.5 text-sm font-medium text-navy/80 active:bg-cream"
                                  >
                                    {c.label}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </details>
                        ) : (
                          <Link href={item.href} onClick={closeMobile} className="block py-3.5 font-display text-2xl text-navy">
                            {label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <a href={`tel:${phoneE164}`} className="btn-ghost">
                  <Phone className="h-4 w-4" />
                  {t.nav.callUs}
                </a>
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => {
                    closeMobile();
                    openEnquiry({ kind: "TOUR" });
                  }}
                  className="btn-coral col-span-2"
                >
                  {t.nav.planJourney}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile bottom tab bar */}
      <MobileBottomNav phoneE164={phoneE164} />

      {/* Floating contact stack & concierge dialog (hidden over Hero to preserve unobstructed storytelling) */}
      <div hidden={atHeroTop}>
        <WhatsAppFab />
        <AssistantWidget hideTrigger />
      </div>
    </>
  );
}
