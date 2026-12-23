import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Mail, MapPin, Phone } from "lucide-react";
import type { BusinessSettings } from "@/lib/content/types";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import { FooterBookButton, FooterEnquiryLink } from "./footer-actions";

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "Fleet", href: "/fleet" },
  { label: "Services", href: "/packages" },
] as const;

const SERVICE_LINKS = [
  { label: "Airport Transfers", href: "/fleet/toyota-innova" },
  { label: "Corporate Travel", href: "/events#corporate" },
  { label: "Wedding Chauffeur", href: "/events#weddings" },
] as const;

const MORE_LINKS = [
  { label: "Booking", href: "/plan" },
  { label: "Contact", href: "/contact" },
] as const;

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <p className="font-sans text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#E6C77A]">
        {children}
      </p>
      <span
        aria-hidden="true"
        className="mt-2.5 block h-px w-16 bg-gradient-to-r from-[#DEC07A]/80 via-[#DEC07A]/35 to-transparent"
      />
    </div>
  );
}

function FooterLinkRow({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 py-1 text-[0.85rem] text-[#DCE6DF]/85 transition hover:text-[#F6DF9C]"
    >
      <span>{label}</span>
      <ChevronRight
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0 text-[#D9B96E]/80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#F6DF9C]"
      />
    </Link>
  );
}

export function SiteFooter({ s }: { s: BusinessSettings }) {
  const year = new Date().getFullYear();
  const waHref = whatsappLink(s.whatsappE164, waMessages.general());
  const locationLabel = s.streetAddress ?? `${s.city}, ${s.region}, ${s.country}`;

  return (
    <footer className="relative overflow-hidden bg-[linear-gradient(155deg,#072316_0%,#04170E_48%,#03120B_100%)] pb-[74px] text-[#F5EFE2] lg:pb-0">
      {/* Ambient silk-emerald depth glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-96 rounded-full bg-[radial-gradient(circle,rgba(25,94,58,0.42),transparent_70%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-80 w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(20,76,47,0.38),transparent_70%)] blur-2xl"
      />

      {/* Top silk waves + delicate champagne-gold stroke */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-0 h-[120px] w-full sm:h-[155px]"
      >
        <defs>
          <linearGradient id="hp-fw-top-fill-1" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#174931" stopOpacity="0.58" />
            <stop offset="45%" stopColor="#0C2E1E" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#061D12" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="hp-fw-top-fill-2" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#0D3421" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#092718" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#123F29" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id="hp-fw-gold-top" x1="0" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#F5D88B" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#C99A3B" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#8E671F" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 0 L1440 0 L1440 94 C1290 128 1170 52 1030 22 C870 -12 720 68 545 50 C375 33 255 18 0 116 Z"
          fill="url(#hp-fw-top-fill-1)"
        />
        <path
          d="M0 0 L840 0 C650 38 490 80 340 42 C215 10 110 52 0 112 Z"
          fill="url(#hp-fw-top-fill-2)"
        />
        <path
          d="M-8 104 C125 60 225 22 365 0"
          stroke="url(#hp-fw-gold-top)"
          strokeWidth="2.2"
          fill="none"
        />
        <path
          d="M-8 122 C135 84 265 40 440 0"
          stroke="url(#hp-fw-gold-top)"
          strokeWidth="1"
          strokeOpacity="0.5"
          fill="none"
        />
      </svg>

      {/* Bottom silk waves + delicate champagne-gold stroke */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[84px] w-full sm:h-[112px]"
      >
        <defs>
          <linearGradient id="hp-fw-bot-fill" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#0C3120" stopOpacity="0.5" />
            <stop offset="48%" stopColor="#061D12" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#14432C" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="hp-fw-gold-bot" x1="0.3" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#8F691F" stopOpacity="0" />
            <stop offset="52%" stopColor="#CFA145" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#F5DA90" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <path
          d="M0 120 L1440 120 L1440 12 C1325 32 1210 92 1030 78 C830 62 670 30 480 48 C295 66 160 88 0 46 Z"
          fill="url(#hp-fw-bot-fill)"
        />
        <path
          d="M0 120 L1440 120 L1440 42 C1270 100 1070 108 860 80 C650 52 440 60 220 96 C115 112 48 100 0 88 Z"
          fill="#072215"
          fillOpacity="0.52"
        />
        <path
          d="M720 122 C960 98 1190 92 1448 22"
          stroke="url(#hp-fw-gold-bot)"
          strokeWidth="2.1"
          fill="none"
        />
        <path
          d="M900 122 C1105 94 1275 68 1448 0"
          stroke="url(#hp-fw-gold-bot)"
          strokeWidth="1"
          strokeOpacity="0.45"
          fill="none"
        />
      </svg>

      {/* Main footer content */}
      <div className="container relative z-10 pb-10 pt-20 sm:pb-12 sm:pt-24">
        <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-[minmax(0,1.82fr)_auto_minmax(0,0.82fr)_auto_minmax(0,0.94fr)_auto_minmax(0,0.72fr)_auto_minmax(0,1.05fr)] xl:items-stretch xl:gap-6">
          {/* Column 1: Brand + Tagline + Address & Social */}
          <div className="flex flex-col justify-between">
            <div>
              <Link href="/" className="group inline-flex items-center gap-3.5">
                <Image
                  src="/brand/logo-mark-256.png"
                  alt={`${s.name} mark`}
                  width={256}
                  height={236}
                  className="h-14 w-auto shrink-0 transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span aria-hidden="true" className="h-11 w-px shrink-0 bg-gradient-to-b from-transparent via-[#D6B46A]/65 to-transparent" />
                <div>
                  <p className="whitespace-nowrap font-sans text-[1.04rem] font-semibold uppercase tracking-[0.12em] text-[#FAF5E8]">
                    {s.name}
                  </p>
                  <p className="mt-1 whitespace-nowrap font-sans text-[0.58rem] font-medium uppercase tracking-[0.26em] text-[#E1C174]">
                    {s.tagline}
                  </p>
                </div>
              </Link>

              <p className="mt-5 max-w-[30ch] font-display text-[1.08rem] italic leading-[1.45] text-[#F1ECE0]/90">
                Journeys, celebrations and new experiences — planned with happiness.
              </p>

              <span
                aria-hidden="true"
                className="mt-5 block h-px w-48 max-w-full bg-gradient-to-r from-[#DEC07A]/60 via-[#DEC07A]/25 to-transparent"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 text-[0.78rem] text-[#DCE6DF]/85">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#E1C174]" aria-hidden="true" />
                <span>{locationLabel}</span>
              </span>
              <span aria-hidden="true" className="hidden h-4 w-px bg-[#D6B46A]/40 sm:inline-block" />
              <div className="flex items-center gap-3">
                {s.social.instagram && (
                  <a
                    href={s.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                    className="text-[#E1C174] transition hover:scale-110 hover:text-[#FAF0CF]"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                )}
                {s.social.youtube && (
                  <a
                    href={s.social.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    title="YouTube"
                    className="text-[#E1C174] transition hover:scale-110 hover:text-[#FAF0CF]"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[19px] w-[19px]" aria-hidden="true">
                      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
                      <polygon points="10,9.2 15.5,12 10,14.8" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                )}
                {s.social.facebook && (
                  <a
                    href={s.social.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    title="Facebook"
                    className="text-[#E1C174] transition hover:scale-110 hover:text-[#FAF0CF]"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                  </a>
                )}
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  title="WhatsApp"
                  className="text-[#E1C174] transition hover:scale-110 hover:text-[#FAF0CF]"
                >
                  <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[19px] w-[19px]" aria-hidden="true">
                    <path d="M3 25l1.8-6A11 11 0 1 1 9 23.2z" />
                    <path d="M10 9c-1 2 0 5 3 8s6 4 8 3c.5-1 .3-1.7-.3-2l-2-1c-.6-.2-1 .3-1.4.8-1.5-.6-3.2-2.3-3.8-3.8.5-.4 1-.8.8-1.4l-1-2c-.3-.6-1-.8-2.3-.6z" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Vertical gold divider */}
          <span aria-hidden="true" className="hidden w-px self-stretch bg-gradient-to-b from-transparent via-[#D6B46A]/45 to-transparent xl:block" />

          {/* Column 2: Quick Links */}
          <div className="pt-1">
            <FooterHeading>Quick Links</FooterHeading>
            <ul className="mt-4 space-y-2.5">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <FooterLinkRow label={item.label} href={item.href} />
                </li>
              ))}
            </ul>
          </div>

          {/* Vertical gold divider */}
          <span aria-hidden="true" className="hidden w-px self-stretch bg-gradient-to-b from-transparent via-[#D6B46A]/45 to-transparent xl:block" />

          {/* Column 3: Our Services */}
          <div className="pt-1">
            <FooterHeading>Our Services</FooterHeading>
            <ul className="mt-4 space-y-2.5">
              {SERVICE_LINKS.map((item) => (
                <li key={item.href}>
                  <FooterLinkRow label={item.label} href={item.href} />
                </li>
              ))}
            </ul>
          </div>

          {/* Vertical gold divider */}
          <span aria-hidden="true" className="hidden w-px self-stretch bg-gradient-to-b from-transparent via-[#D6B46A]/45 to-transparent xl:block" />

          {/* Column 4: More */}
          <div className="pt-1">
            <FooterHeading>More</FooterHeading>
            <ul className="mt-4 space-y-2.5">
              {MORE_LINKS.map((item) => (
                <li key={item.href}>
                  <FooterLinkRow label={item.label} href={item.href} />
                </li>
              ))}
              <li>
                <FooterEnquiryLink />
              </li>
            </ul>
          </div>

          {/* Vertical gold divider */}
          <span aria-hidden="true" className="hidden w-px self-stretch bg-gradient-to-b from-transparent via-[#D6B46A]/45 to-transparent xl:block" />

          {/* Column 5: CTA + Phone + Email */}
          <div className="flex flex-col justify-center gap-5 pt-1">
            <FooterBookButton />
            <ul className="space-y-3 text-[0.82rem] text-[#E6ECE7]/90">
              <li>
                <a
                  href={`tel:${s.phoneE164}`}
                  className="inline-flex items-center gap-3 transition hover:text-[#F6DF9C]"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#E1C174]" aria-hidden="true" />
                  <span>{s.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${s.email}`}
                  className="inline-flex items-center gap-3 break-all transition hover:text-[#F6DF9C]"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#E1C174]" aria-hidden="true" />
                  <span>{s.email}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Horizontal champagne-gold divider */}
        <div
          aria-hidden="true"
          className="mt-12 h-px w-full bg-gradient-to-r from-[#DEC07A]/15 via-[#DEC07A]/65 to-[#DEC07A]/15"
        />

        {/* Bottom bar */}
        <div className="mt-5 flex flex-col gap-3 text-[0.76rem] text-[#D7E2DA]/75 sm:flex-row sm:items-center sm:justify-between lg:pr-[18.5rem]">
          <p>© {year} {s.name}. All rights reserved.</p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <li>
              <Link href="/privacy" className="transition hover:text-[#F6DF9C]">
                Privacy Policy
              </Link>
            </li>
            <li aria-hidden="true" className="h-3.5 w-px bg-[#D6B46A]/45" />
            <li>
              <Link href="/terms" className="transition hover:text-[#F6DF9C]">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
