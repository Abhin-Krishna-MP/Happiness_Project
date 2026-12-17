import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { BusinessSettings } from "@/lib/content/types";
import { whatsappLink, waMessages } from "@/lib/whatsapp";

const cols = [
  { title: "Journeys", links: [["Kerala tours", "/packages?category=kerala"], ["India tours", "/packages?category=india"], ["Honeymoon", "/packages?category=honeymoon"], ["Group tours", "/packages?category=group"], ["Destinations", "/destinations"]] },
  { title: "Fleet", links: [["Travellers", "/fleet"], ["49-seater bus", "/fleet/bus-49-seater"], ["Force Urbania", "/fleet/force-urbania"], ["Toyota Innova", "/fleet/toyota-innova"], ["Trip estimator", "/#plan"]] },
  { title: "Celebrations", links: [["Weddings", "/events#weddings"], ["Engagements", "/events#engagements"], ["Baptism & Communion", "/events#baptism-first-communion"], ["Birthdays", "/events#birthdays"], ["Catering & Sadya", "/events#catering"]] },
] as const;

export function SiteFooter({ s }: { s: BusinessSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden bg-navy text-ivory grain">
      <div className="container relative py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <div className="flex items-center gap-3">
              <Image src="/brand/logo-mark-256.png" alt="" width={256} height={236} className="h-14 w-auto" />
              <div>
                <p className="font-sans text-lg font-extrabold tracking-[0.06em]">HAPPINESS PROJECTS</p>
                <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-ivory/60">EVENTS &amp; TOUR PLANNERS</p>
              </div>
            </div>
            <p className="mt-6 max-w-sm font-display text-2xl italic leading-snug text-ivory/85">Journeys, transport and celebrations — thoughtfully planned from Thrissur.</p>
            <ul className="mt-8 space-y-3 text-sm text-ivory/75">
              <li><a className="flex items-center gap-3 hover:text-white" href={`tel:${s.phoneE164}`}><Phone className="h-4 w-4 text-gold" />{s.phoneDisplay}</a></li>
              <li><a className="flex items-center gap-3 break-all hover:text-white" href={`mailto:${s.email}`}><Mail className="h-4 w-4 shrink-0 text-gold" />{s.email}</a></li>
              <li><a className="flex items-center gap-3 hover:text-white" href={whatsappLink(s.whatsappE164, waMessages.general())} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4 text-gold" />Chat on WhatsApp</a></li>
              <li className="flex items-center gap-3"><MapPin className="h-4 w-4 text-gold" />{s.streetAddress ?? `${s.city}, ${s.region}, ${s.country}`}</li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {cols.map((c) => (
              <div key={c.title}>
                <p className="eyebrow text-gold-300">{c.title}</p>
                <ul className="mt-5 space-y-3 text-sm text-ivory/75">
                  {c.links.map(([l, h]) => <li key={h}><Link href={h} className="link-underline hover:text-white">{l}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-4 border-t border-white/10 pt-8 text-xs text-ivory/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {s.name}. All rights reserved. Enquiries are not bookings — every booking is confirmed by our team.</p>
          <ul className="flex gap-6">
            <li><Link href="/privacy" className="hover:text-white">Privacy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
