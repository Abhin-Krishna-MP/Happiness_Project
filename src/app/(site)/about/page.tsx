import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bus, Compass, MapPin, PartyPopper, Phone, ShieldCheck } from "lucide-react";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { Logo } from "@/components/ui/logo";
import { PageHero } from "@/components/ui/page-hero";
import { SmartImage } from "@/components/ui/smart-image";

export const metadata: Metadata = {
  title: "About Us — Happiness Projects, Thrissur",
  description:
    "Rooted in Thrissur, Kerala — Happiness Projects plans Kerala & all-India tours, private group transport, and bespoke family & destination celebrations.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const s = await content.getSettings();

  return (
    <>
      <PageHero
        eyebrow="Our Story"
        title={
          <>
            Hospitality crafted from <em>Thrissur, Kerala.</em>
          </>
        }
        intro="One trusted team bringing together curated journeys, dependable chauffeur-driven vehicles, and thoughtful celebrations."
        image={media.heroBackwaters}
        crumbs={[{ label: "About", href: "/about" }]}
      />

      <div className="container space-y-20 py-14 sm:py-20">
        <section className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="hairline" />
              <p className="eyebrow text-teal">Happiness Projects · {s.tagline}</p>
            </div>
            <h2 className="font-display text-4xl font-medium text-navy sm:text-5xl">
              Travel and celebrations planned by people who know every mile.
            </h2>
            <p className="text-base leading-relaxed text-navy-500">
              Based in {s.city}, {s.region}, {s.name} bridges three services that families and groups most often have to coordinate separately: holiday itineraries across Kerala and India, reliable multi-size passenger vehicles with experienced drivers, and end-to-end event management.
            </p>
            <p className="text-base leading-relaxed text-navy-500">
              Instead of automated bookings or opaque estimates, every enquiry is reviewed by a planner on our team. We confirm real vehicle availability, shape stops and stays around your group, and share a clear written quotation before you commit.
            </p>
            <div className="pt-2">
              <Logo variant="lockup" className="w-52" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <SmartImage image={media.munnar} sizes="360px" className="aspect-[3/4] rounded-xl2 shadow-soft" />
            <SmartImage image={media.eventBackwater} sizes="360px" className="mt-8 aspect-[3/4] rounded-xl2 shadow-lift" />
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Compass,
              title: "Curated Tour Packages",
              body: "Private Kerala circuits across hills, waterfalls, backwaters, and beaches — plus multi-day journeys across India.",
              href: "/packages",
              cta: "Explore Packages",
            },
            {
              icon: Bus,
              title: "Dedicated Fleet",
              body: "12, 17, and 26-seater Travellers, Force Urbania, Toyota Innova, sedans, and 49-seater coaches for tours and guest shuttles.",
              href: "/fleet",
              cta: "View Vehicles",
            },
            {
              icon: PartyPopper,
              title: "Event Management",
              body: "Weddings, engagements, baptisms, birthdays, floral stages, lighting, and traditional Kerala Sadya catering.",
              href: "/events",
              cta: "Plan an Event",
            },
          ].map((item) => (
            <div key={item.title} className="flex flex-col rounded-xl2 bg-white p-7 shadow-soft">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald text-gold">
                <item.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-3xl text-navy">{item.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-500">{item.body}</p>
              <Link href={item.href} className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-coral-600 hover:underline">
                {item.cta} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </section>

        <section className="rounded-xl3 bg-emerald p-8 text-ivory shadow-lift sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="eyebrow text-gold-300">How We Work</p>
              <h2 className="mt-3 font-display text-4xl text-white">No automated guesswork. Real quotations.</h2>
              <ul className="mt-5 space-y-2.5 text-sm text-ivory/85">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span>We do not collect online payments through this website. Advance arrangements happen directly after you approve our written quotation.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span>{s.streetAddress ?? `${s.city}, ${s.region}, ${s.country}`}</span>
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link href="/contact" className="btn-coral">
                Contact Our Team <ArrowRight className="h-4 w-4" />
              </Link>
              <a href={`tel:${s.phoneE164}`} className="btn-ghost-light">
                <Phone className="h-4 w-4" /> {s.phoneDisplay}
              </a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
