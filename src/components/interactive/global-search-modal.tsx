"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Car, Compass, MapPin, PartyPopper, Search, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

interface SearchHit {
  id: string;
  group: "destinations" | "packages" | "vehicles" | "events";
  title: string;
  subtitle: string;
  href: string;
}

export function GlobalSearchModal() {
  const router = useRouter();
  const { catalog, searchOpen, setSearchOpen } = useSiteState();
  const { t, destinationName } = useI18n();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery("");
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (s: string) => !q || s.toLowerCase().includes(q);

    const destHits: SearchHit[] = catalog.destinations
      .filter((d) => match(`${d.name} ${d.state} ${d.summary}`))
      .slice(0, q ? 6 : 4)
      .map((d) => ({
        id: `dest-${d.slug}`,
        group: "destinations",
        title: destinationName(d.slug, d.name),
        subtitle: d.summary,
        href: `/destinations/${d.slug}`,
      }));

    const pkgHits: SearchHit[] = catalog.packages
      .filter((p) => match(`${p.title} ${p.locationLabel} ${p.highlights.join(" ")} ${p.categories.join(" ")}`))
      .slice(0, q ? 6 : 3)
      .map((p) => ({
        id: `pkg-${p.slug}`,
        group: "packages",
        title: p.title,
        subtitle: `${p.days}D/${p.nights}N · ${p.locationLabel}`,
        href: `/packages/${p.slug}`,
      }));

    const vehHits: SearchHit[] = catalog.vehicles
      .filter((v) => match(`${v.name} ${v.category} ${v.summary} ${v.suitableFor.join(" ")}`))
      .slice(0, q ? 5 : 3)
      .map((v) => ({
        id: `veh-${v.slug}`,
        group: "vehicles",
        title: v.name,
        subtitle: `Up to ${v.seats} seats · ${v.summary}`,
        href: `/fleet/${v.slug}`,
      }));

    const evtHits: SearchHit[] = catalog.eventCategories
      .filter((e) => match(`${e.name} ${e.summary} ${e.services.join(" ")}`))
      .slice(0, q ? 4 : 2)
      .map((e) => ({
        id: `evt-${e.slug}`,
        group: "events",
        title: e.name,
        subtitle: e.summary,
        href: `/events#${e.slug === "kerala-sadya" ? "catering" : e.slug}`,
      }));

    return {
      flat: [...destHits, ...pkgHits, ...vehHits, ...evtHits],
      groups: [
        { key: "destinations" as const, label: t.search.groups.destinations, icon: MapPin, items: destHits },
        { key: "packages" as const, label: t.search.groups.packages, icon: Compass, items: pkgHits },
        { key: "vehicles" as const, label: t.search.groups.vehicles, icon: Car, items: vehHits },
        { key: "events" as const, label: t.search.groups.events, icon: PartyPopper, items: evtHits },
      ].filter((g) => g.items.length > 0),
    };
  }, [query, catalog, destinationName, t.search.groups]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => (results.flat.length ? (c + 1) % results.flat.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => (results.flat.length ? (c - 1 + results.flat.length) % results.flat.length : 0));
    } else if (e.key === "Enter" && results.flat[cursor]) {
      e.preventDefault();
      const target = results.flat[cursor];
      setSearchOpen(false);
      router.push(target.href);
    }
  }

  return (
    <AnimatePresence>
      {searchOpen && (
        <div
          className="fixed inset-0 z-[85] flex items-start justify-center p-3 pt-16 sm:p-6 sm:pt-24"
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.search}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 bg-emerald-950/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 0.61, 0.36, 1] }}
            onKeyDown={onKeyDown}
            className="relative z-10 flex max-h-[78dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-ivory-50 text-navy shadow-lift ring-1 ring-white/40"
          >
            <div className="flex items-center gap-3 border-b border-navy/10 bg-white px-4 py-3.5 sm:px-5">
              <Search className="h-5 w-5 shrink-0 text-teal" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search.placeholder}
                aria-label={t.search.placeholder}
                className="h-9 min-w-0 flex-1 bg-transparent text-base text-navy placeholder:text-navy/45 outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="rounded-full px-2 py-1 text-xs font-semibold text-navy/60 hover:bg-cream"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={t.common.close}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-navy/10 text-navy hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {!query.trim() && (
                <p className="mb-3 text-xs font-medium text-navy-500">{t.search.emptyPrompt}</p>
              )}

              {results.groups.length === 0 ? (
                <div className="rounded-2xl bg-white p-8 text-center">
                  <p className="font-display text-2xl text-navy">{t.search.noResults}</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {results.groups.map((group) => (
                    <section key={group.key}>
                      <h3 className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-teal">
                        <group.icon className="h-3.5 w-3.5" />
                        {group.label}
                      </h3>
                      <ul className="space-y-1">
                        {group.items.map((item) => {
                          const flatIndex = results.flat.findIndex((x) => x.id === item.id);
                          const selected = flatIndex === cursor;
                          return (
                            <li key={item.id}>
                              <Link
                                href={item.href}
                                onClick={() => setSearchOpen(false)}
                                onMouseEnter={() => setCursor(flatIndex)}
                                className={cn(
                                  "flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 transition",
                                  selected ? "bg-emerald text-ivory" : "bg-white/80 text-navy hover:bg-white",
                                )}
                              >
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-semibold">{item.title}</span>
                                  <span className={cn("block truncate text-xs", selected ? "text-ivory/75" : "text-navy-500")}>
                                    {item.subtitle}
                                  </span>
                                </span>
                                <ArrowRight className={cn("h-4 w-4 shrink-0", selected ? "text-gold" : "text-navy/40")} />
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-navy/10 bg-ivory px-4 py-2.5 text-[11px] text-navy/60 sm:px-5">
              {t.search.escHint}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
