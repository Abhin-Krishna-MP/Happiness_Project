"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, MessageCircle, X } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import type { MediaAsset } from "@/lib/content/types";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export interface LookbookItem { id: string; title: string; category: string; image: MediaAsset }

/** 11 ─ Decoration lookbook: filter + keyboard-accessible lightbox + "enquire about this design". */
export function Lookbook({ items, whatsappE164 }: { items: LookbookItem[]; whatsappE164: string }) {
  const cats = ["All", ...Array.from(new Set(items.map((i) => i.category)))];
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState<number | null>(null);
  const list = cat === "All" ? items : items.filter((i) => i.category === cat);

  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + list.length) % list.length)), [list.length]);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, step]);

  const cur = open !== null ? list[open] : null;

  return (
    <section className="container py-24 sm:py-32">
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3"><span className="hairline" /><p className="eyebrow text-forest">Decoration lookbook</p></div>
          <h2 className="mt-5 font-display text-display-md font-medium text-navy">Stages, florals and <em className="text-forest">settings to remember.</em></h2>
        </div>
        <div role="tablist" aria-label="Filter designs" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {cats.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
              className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors", cat === c ? "bg-navy text-ivory" : "bg-white text-navy ring-1 ring-navy/10 hover:ring-navy/30")}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <motion.div layout className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
        <AnimatePresence>
          {list.map((it, n) => (
            <motion.button
              layout key={it.id} type="button" onClick={() => setOpen(n)}
              initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
              className="group relative block w-full break-inside-avoid overflow-hidden rounded-xl2 text-left"
              aria-label={`View ${it.title}`}
            >
              <SmartImage image={it.image} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className={n % 3 === 1 ? "aspect-[4/5]" : "aspect-[4/3]"} imgClassName="group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
              <span className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                <span><span className="block text-[11px] font-semibold uppercase tracking-wider text-gold-300">{it.category}</span><span className="block font-display text-2xl">{it.title}</span></span>
                <Expand className="h-5 w-5 opacity-0 transition-opacity group-hover:opacity-100" />
              </span>
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>
      <p className="text-xs text-navy-500">Representative photography for now. Our own event portfolio will be added here.</p>

      <AnimatePresence>
        {cur && (
          <motion.div role="dialog" aria-modal="true" aria-label={cur.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex flex-col bg-navy-900/95 p-4 backdrop-blur-sm sm:p-8" onClick={() => setOpen(null)}>
            <div className="flex items-center justify-between text-white" onClick={(e) => e.stopPropagation()}>
              <p><span className="eyebrow text-gold-300">{cur.category}</span><span className="block font-display text-2xl sm:text-3xl">{cur.title}</span></p>
              <button type="button" autoFocus onClick={() => setOpen(null)} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-white/30 hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            <motion.div key={cur.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="relative my-4 flex-1 overflow-hidden rounded-xl2" onClick={(e) => e.stopPropagation()}>
              <SmartImage image={cur.image} sizes="100vw" className="absolute inset-0" imgClassName="!object-contain" />
            </motion.div>
            <div className="flex flex-wrap items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex gap-2">
                <button type="button" onClick={() => step(-1)} aria-label="Previous" className="flex h-11 w-11 items-center justify-center rounded-full text-white ring-1 ring-white/30 hover:bg-white/10"><ChevronLeft className="h-5 w-5" /></button>
                <button type="button" onClick={() => step(1)} aria-label="Next" className="flex h-11 w-11 items-center justify-center rounded-full text-white ring-1 ring-white/30 hover:bg-white/10"><ChevronRight className="h-5 w-5" /></button>
              </div>
              <a href={whatsappLink(whatsappE164, `Hello Happiness Projects, I'd like to enquire about this design: "${cur.title}" (${cur.category}).\nEvent date:\nLocation:\nGuests:`)} target="_blank" rel="noopener noreferrer" className="btn-coral">
                <MessageCircle className="h-4 w-4" />Enquire about this design
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
