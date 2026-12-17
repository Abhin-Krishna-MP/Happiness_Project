import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { BusinessSettings } from "@/lib/content/types";
import { whatsappLink, waMessages } from "@/lib/whatsapp";

const cols = [
  {
    title: "Tour Packages",
    links: [
      ["All Kerala & India tours", "/packages"],
      ["Backwater & hill escapes", "/packages?category=kerala"],
      ["Honeymoon journeys", "/packages?category=honeymoon"],
      ["Explore destinations", "/destinations"],
      ["Custom route planner", "/plan"],
    ],
  },
  {
    title: "Vehicle Booking",
    links: [
      ["Explore full fleet", "/fleet"],
      ["12–26 Seater Travellers", "/fleet/traveller-17-seater"],
      ["Force Urbania", "/fleet/force-urbania"],
      ["Toyota Innova", "/fleet/toyota-innova"],
      ["Trip cost estimator", "/#estimator"],
    ],
  },
  {
    title: "Events & Company",
    links: [
      ["Event management", "/events"],
      ["Design your celebration", "/events#configurator"],
      ["Catering & Kerala Sadya", "/events#catering"],
      ["About Happiness Projects", "/about"],
      ["Travel journal", "/journal"],
    ],
  },
] as const;

export function SiteFooter({ s }: { s: BusinessSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden bg-evergreen pb-[68px] text-ivory lg:pb-0 grain">
      {/* Subtle Kerala-inspired wave & botanical accent */}
      <svg
        aria-hidden
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        className="pointer-events-none block h-8 w-full text-ivory sm:h-12"
      >
        <path
          fill="currentColor"
          d="M0,0 L1440,0 L1440,22 C1160,54 880,10 560,34 C290,54 120,26 0,14 Z"
        />
      </svg>

      <div aria-hidden className="pointer-events-none absolute -right-16 bottom-6 opacity-[0.06]">
        <svg width="360" height="360" viewBox="0 0 200 200" fill="none">
          <path
            d="M160 180C120 140 100 90 110 30M110 30C90 50 60 65 30 62M110 30C128 52 152 65 180 60M114 75C88 85 60 105 42 125M114 75C138 85 162 104 176 122"
            stroke="#D6B77A"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="container relative py-14 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.25fr_2fr]">
          <div>
            <div className="flex items-center gap-3">
              <Image src="/brand/logo-mark-256.png" alt="Happiness Projects mark" width={256} height={236} className="h-14 w-auto" />
              <div>
                <p className="font-sans text-lg font-extrabold tracking-[0.06em] text-white">HAPPINESS PROJECTS</p>
                <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-gold-300">EVENTS &amp; TOUR PLANNERS</p>
              </div>
            </div>
            <p className="mt-6 max-w-sm font-display text-2xl italic leading-snug text-ivory/90">
              Journeys, chauffeur-driven fleet, and destination celebrations — thoughtfully planned from Thrissur.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-ivory/80">
              <li>
                <a className="flex items-center gap-3 transition hover:text-white" href={`tel:${s.phoneE164}`}>
                  <Phone className="h-4 w-4 shrink-0 text-gold" />
                  {s.phoneDisplay}
                </a>
              </li>
              <li>
                <a className="flex items-center gap-3 break-all transition hover:text-white" href={`mailto:${s.email}`}>
                  <Mail className="h-4 w-4 shrink-0 text-gold" />
                  {s.email}
                </a>
              </li>
              <li>
                <a
                  className="flex items-center gap-3 transition hover:text-white"
                  href={whatsappLink(s.whatsappE164, waMessages.general())}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-gold" />
                  Chat on WhatsApp
                </a>
              </li>
              <li className="flex items-center gap-3">
                <MapPin className="h-4 w-4 shrink-0 text-gold" />
                {s.streetAddress ?? `${s.city}, ${s.region}, ${s.country}`}
              </li>
            </ul>

            {(s.social.instagram || s.social.facebook || s.social.youtube) && (
              <div className="mt-6 flex flex-wrap gap-2">
                {s.social.instagram && (
                  <a href={s.social.instagram} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold hover:border-gold hover:text-gold">
                    Instagram
                  </a>
                )}
                {s.social.facebook && (
                  <a href={s.social.facebook} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold hover:border-gold hover:text-gold">
                    Facebook
                  </a>
                )}
                {s.social.youtube && (
                  <a href={s.social.youtube} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold hover:border-gold hover:text-gold">
                    YouTube
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-10">
            {cols.map((c) => (
              <div key={c.title}>
                <p className="eyebrow text-gold-300">{c.title}</p>
                <ul className="mt-5 space-y-3 text-sm text-ivory/75">
                  {c.links.map(([l, h]) => (
                    <li key={h}>
                      <Link href={h} className="link-underline hover:text-white">
                        {l}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 text-xs text-ivory/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {s.name}. All rights reserved. Enquiries on this website are not confirmed bookings — every booking is verified and confirmed directly by our team.
          </p>
          <ul className="flex flex-wrap gap-6">
            <li>
              <Link href="/privacy" className="hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-white">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white">
                Contact
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
