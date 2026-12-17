"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Menu, Phone, X } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { NAV } from "./nav-config";

export function SiteHeader({ phoneE164, whatsappHref }: { phoneE164: string; whatsappHref: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setMobile(false); setOpen(null); }, [pathname]);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    if (mobile) document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setMobile(false), setOpen(null));
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (mobile) document.body.style.overflow = overflow;
    };
  }, [mobile]);
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  const enter = (label: string) => { if (closeTimer.current) clearTimeout(closeTimer.current); setOpen(label); };
  const leave = () => { closeTimer.current = setTimeout(() => setOpen(null), 140); };
  const closeMobile = () => setMobile(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="mx-auto flex h-[68px] max-w-[1360px] items-center justify-between gap-2 rounded-full bg-white/80 px-4 shadow-[0_18px_40px_-16px_rgba(16,27,43,.45),inset_0_1px_0_rgba(255,255,255,.9)] ring-1 ring-white/70 backdrop-blur-xl sm:gap-4 sm:px-7">
        <Link href="/" aria-label="Happiness Projects home" className="shrink-0" onClick={closeMobile}>
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => {
              const active = [item.href, ...(item.children?.map((child) => child.href) ?? [])].some((href) => {
                const path = href.split(/[?#]/)[0];
                return path !== "/" && (pathname === path || pathname.startsWith(`${path}/`));
              });
              return (
                <li key={item.label} className="relative" onMouseEnter={() => item.children && enter(item.label)} onMouseLeave={leave}>
                  <div className="flex items-center">
                    <Link
                      href={item.href}
                      onClick={() => setOpen(null)}
                      className={cn(
                        "relative rounded-full px-3.5 py-2 text-[0.9rem] font-medium transition-colors hover:text-navy",
                        active ? "text-navy" : "text-navy/80",
                      )}
                    >
                      {item.label}
                      {active && <span className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-coral" />}
                    </Link>
                    {item.children && (
                      <button
                        type="button"
                        aria-label={`${item.label} menu`}
                        aria-expanded={open === item.label}
                        onClick={() => setOpen(open === item.label ? null : item.label)}
                        className="-ml-2 rounded-full p-1 text-navy/60"
                      >
                        <ChevronDown className={cn("h-4 w-4 transition-transform", open === item.label && "rotate-180")} />
                      </button>
                    )}
                  </div>
                  <AnimatePresence>
                    {item.children && open === item.label && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.22 }}
                        className="absolute left-1/2 top-full w-[440px] pt-3 [translate:-50%_0]"
                      >
                        <ul className="grid grid-cols-2 gap-1 rounded-2xl bg-ivory-50 p-3 shadow-lift ring-1 ring-navy/5">
                          {item.children.map((c) => (
                            <li key={c.href + c.label}>
                              <Link href={c.href} onClick={() => setOpen(null)} className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-ivory-200/70">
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

        <div className="flex items-center gap-2">
          <a href={`tel:${phoneE164}`} aria-label="Call us" className="hidden h-11 w-11 items-center justify-center rounded-full text-navy ring-1 ring-navy/10 transition-colors hover:bg-white sm:flex">
            <Phone className="h-4 w-4" />
          </a>
          <Link href="/#plan" onClick={closeMobile} className="btn hidden min-h-[44px] bg-gradient-to-r from-coral to-[#F0624F] px-6 text-white shadow-[0_10px_22px_-8px_rgba(231,125,104,.9)] hover:-translate-y-0.5 sm:inline-flex">
            Start Planning <ArrowUpRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setMobile((m) => !m)}
            aria-label={mobile ? "Close menu" : "Open menu"}
            aria-expanded={mobile}
            aria-controls="mobile-nav"
            className="flex h-11 w-11 items-center justify-center rounded-full text-navy ring-1 ring-navy/10 lg:hidden"
          >
            {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobile && (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}
            className="mx-auto mt-2 max-h-[calc(100dvh-96px)] max-w-[1360px] overflow-y-auto rounded-2xl bg-ivory-50 p-4 shadow-lift ring-1 ring-navy/5 lg:hidden"
          >
            <nav aria-label="Mobile">
              <ul className="divide-y divide-navy/5">
                {NAV.map((item) => (
                  <li key={item.label}>
                    {item.children ? (
                      <details className="group">
                        <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 font-display text-2xl text-navy">
                          {item.label}
                          <ChevronDown className="h-5 w-5 text-navy/50 transition-transform group-open:rotate-180" />
                        </summary>
                        <ul className="grid grid-cols-2 gap-1 pb-3">
                          {item.children.map((c) => (
                            <li key={c.href + c.label}>
                              <Link href={c.href} onClick={closeMobile} className="block rounded-lg px-2 py-2.5 text-sm font-medium text-navy/80 active:bg-ivory-200">{c.label}</Link>
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <Link href={item.href} onClick={closeMobile} className="block py-3.5 font-display text-2xl text-navy">{item.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={`tel:${phoneE164}`} className="btn-ghost">Call us</a>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-primary">WhatsApp</a>
              <Link href="/#plan" onClick={closeMobile} className="btn-coral col-span-2">Start planning</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
