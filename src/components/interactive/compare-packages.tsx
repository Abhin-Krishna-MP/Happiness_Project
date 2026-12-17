"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Scale, Send, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { useI18n } from "@/lib/i18n/context";
import { inr } from "@/lib/utils";

export function ComparePackagesOverlay() {
  const { catalog, compareSlugs, toggleCompare, clearCompare, compareOpen, setCompareOpen, openEnquiry } = useSiteState();
  const { t } = useI18n();

  const selected = compareSlugs
    .map((slug) => catalog.packages.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (selected.length === 0) return null;

  const rows: { label: string; render: (p: (typeof selected)[number]) => string }[] = [
    {
      label: t.compare.features.price,
      render: (p) =>
        p.startingPrice
          ? `${inr(p.startingPrice.amount)} / person${p.startingPrice.illustrative ? " (Sample)" : ""}`
          : t.common.requestQuote,
    },
    { label: t.compare.features.duration, render: (p) => `${p.days} Days / ${p.nights} Nights` },
    { label: t.compare.features.destinations, render: (p) => p.locationLabel },
    {
      label: t.compare.features.accommodation,
      render: (p) =>
        p.inclusions.find((i) => /stay|hotel|resort|houseboat/i.test(i)) ?? "Confirmed per your preferred stay tier",
    },
    {
      label: t.compare.features.meals,
      render: (p) =>
        p.inclusions.find((i) => /meal|breakfast|dinner|food/i.test(i)) ??
        (p.exclusions.some((e) => /meal/i.test(e)) ? "Optional / as tailored" : "As per quotation"),
    },
    {
      label: t.compare.features.transport,
      render: (p) => p.inclusions.find((i) => /vehicle|transfer|driver/i.test(i)) ?? "Private chauffeur vehicle",
    },
    { label: t.compare.features.sightseeing, render: (p) => p.highlights.join(" · ") },
    { label: t.compare.features.inclusions, render: (p) => p.inclusions.join(" · ") },
    { label: t.compare.features.exclusions, render: (p) => p.exclusions.join(" · ") },
    { label: t.compare.features.customization, render: () => "Dates, stops, stays & vehicle customizable" },
  ];

  return (
    <>
      {/* Floating comparison tray */}
      <div className="fixed bottom-[78px] left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 lg:bottom-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-emerald-950/95 px-4 py-3 text-ivory shadow-lift backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coral text-white">
              <Scale className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-gold">
                {t.compare.trayLabel} ({selected.length}/3)
              </p>
              <p className="truncate text-xs text-ivory/80">{selected.map((p) => p.title).join(" · ")}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={clearCompare} className="rounded-full px-3 py-1.5 text-xs font-semibold text-ivory/75 hover:bg-white/10">
              {t.compare.clear}
            </button>
            <button type="button" onClick={() => setCompareOpen(true)} className="btn-coral min-h-[38px] px-4 text-xs">
              {t.compare.compareNow} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Comparison modal */}
      <AnimatePresence>
        {compareOpen && (
          <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={t.compare.title}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCompareOpen(false)}
              className="fixed inset-0 bg-emerald-950/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              className="relative z-10 flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl bg-ivory-50 text-navy shadow-lift sm:rounded-3xl"
            >
              <div className="flex items-center justify-between border-b border-navy/10 bg-ivory px-5 py-4 sm:px-6">
                <div>
                  <p className="eyebrow text-teal">Side by Side</p>
                  <h2 className="font-display text-3xl font-medium text-navy">{t.compare.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  aria-label={t.common.close}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-navy/15 bg-white text-navy hover:bg-cream"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-auto p-4 sm:p-6">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                    <thead>
                      <tr>
                        <th className="sticky left-0 z-10 w-40 bg-ivory-50 p-3 align-bottom text-xs font-bold uppercase tracking-wider text-navy/60">
                          Feature
                        </th>
                        {selected.map((p) => (
                          <th key={p.slug} className="min-w-[200px] p-3 align-top">
                            <div className="rounded-2xl bg-white p-3 shadow-soft ring-1 ring-navy/5">
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  href={`/packages/${p.slug}`}
                                  onClick={() => setCompareOpen(false)}
                                  className="font-display text-2xl font-semibold leading-tight text-navy hover:text-teal"
                                >
                                  {p.title}
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => toggleCompare(p.slug)}
                                  aria-label={`Remove ${p.title} from comparison`}
                                  className="rounded-full p-1 text-navy/40 hover:bg-coral-100 hover:text-coral-600"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                              <p className="mt-1 text-xs text-navy-500">{p.locationLabel}</p>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy/10">
                      {rows.map((row) => (
                        <tr key={row.label} className="odd:bg-white/60">
                          <th className="sticky left-0 z-10 bg-ivory-50/95 p-3 text-xs font-semibold uppercase tracking-wider text-navy/70 backdrop-blur-sm">
                            {row.label}
                          </th>
                          {selected.map((p) => (
                            <td key={p.slug} className="p-3 text-sm leading-relaxed text-navy">
                              {row.render(p)}
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr>
                        <th className="sticky left-0 z-10 bg-ivory-50 p-3 text-xs font-semibold uppercase tracking-wider text-navy/70">
                          Action
                        </th>
                        {selected.map((p) => (
                          <td key={p.slug} className="p-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setCompareOpen(false);
                                  openEnquiry({ kind: "TOUR", packageSlug: p.slug, destination: p.locationLabel });
                                }}
                                className="btn-coral min-h-[38px] px-4 text-xs"
                              >
                                <Send className="h-3.5 w-3.5" />
                                {t.common.enquireNow}
                              </button>
                              <Link
                                href={`/packages/${p.slug}`}
                                onClick={() => setCompareOpen(false)}
                                className="btn-ghost min-h-[38px] px-3 text-xs"
                              >
                                <Check className="h-3.5 w-3.5" />
                                {t.common.viewDetails}
                              </Link>
                            </div>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
