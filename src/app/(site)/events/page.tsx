import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { EventConfigurator } from "@/components/events/event-configurator";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { Lookbook } from "@/components/home/lookbook";
import { PageHero } from "@/components/ui/page-hero";
import { SmartImage } from "@/components/ui/smart-image";
import { whatsappLink, waMessages } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Event Management in Thrissur — Weddings, Décor & Kerala Sadya",
  description:
    "Complete event management in Kerala: weddings, destination celebrations, engagements, baptisms, birthdays, stage decoration and traditional Kerala Sadya catering, with optional guest transport.",
  alternates: { canonical: "/events" },
};

export default async function EventsPage() {
  const [cats, tiers, menus, decos, s] = await Promise.all([
    content.listEventCategories(),
    content.listEventTiers(),
    content.listCateringMenus(),
    content.listDecorations(),
    content.getSettings(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Event management"
        title={
          <>
            Every celebration deserves to be <em>extraordinary.</em>
          </>
        }
        intro="From destination weddings and intimate family milestones to traditional Kerala Sadya and coordinated guest transport."
        image={media.eventBackwater}
        crumbs={[{ label: "Events", href: "/events" }]}
      />

      <div className="container space-y-20 py-14 sm:py-20">
        {/* Interactive Event Configurator */}
        <EventConfigurator categories={cats} />

        {/* Event Categories Editorial Rows */}
        <div className="space-y-20">
          {cats.map((c, n) => {
            const id = c.slug === "kerala-sadya" ? "catering" : c.slug;
            return (
              <section key={c.slug} id={id} className="grid scroll-mt-28 items-center gap-8 lg:grid-cols-2 lg:gap-16">
                <SmartImage
                  image={c.image}
                  showLabel
                  sizes="(min-width:1024px) 50vw, 100vw"
                  className={`aspect-[4/3] rounded-xl2 shadow-soft ${n % 2 ? "lg:order-2" : ""}`}
                />
                <div>
                  <p className="eyebrow text-gold-700">Celebration Service</p>
                  <h2 className="mt-2 font-display text-display-md text-navy">{c.name}</h2>
                  <p className="mt-4 text-lg text-navy-500">{c.summary}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {c.services.map((x) => (
                      <li key={x} className="rounded-full bg-cream px-4 py-2 text-sm font-medium text-emerald">
                        {x}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={whatsappLink(s.whatsappE164, waMessages.event(c.name.toLowerCase()))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary mt-7"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Plan {c.name.toLowerCase()}
                  </a>
                </div>
              </section>
            );
          })}
        </div>

        <section id="packages" className="scroll-mt-28 rounded-xl3 bg-cream/75 p-6 sm:p-10">
          <p className="eyebrow text-gold-700">Celebration Tiers</p>
          <h2 className="mt-2 font-display text-display-md text-navy">Celebration packages</h2>
          <p className="mt-2 text-navy-500">
            Pricing is shaped around your guest count and design. Our team shares a written quotation after speaking with you.
          </p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {tiers.map((t) => (
              <div key={t.slug} className="flex flex-col rounded-xl2 bg-white p-6 shadow-soft">
                <h3 className="font-display text-3xl text-navy">{t.name}</h3>
                <p className="mt-2 text-sm text-navy-500">{t.summary}</p>
                <ul className="mt-4 flex-1 space-y-1.5 text-sm text-navy">
                  {t.inclusions.map((i) => (
                    <li key={i}>• {i}</li>
                  ))}
                </ul>
                <p className="mt-5 text-sm font-semibold text-teal">
                  {t.startingPrice ? `Starting from ₹${t.startingPrice.amount.toLocaleString("en-IN")}` : "Quotation on request"}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-display text-display-md text-navy">Catering menus</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {menus.map((m) => (
              <div key={m.slug} className="rounded-xl2 border border-navy/10 bg-white p-6 shadow-soft">
                <p className="flex items-center justify-between text-xl font-bold text-navy">
                  {m.name}
                  {m.sample && (
                    <span className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider">
                      Sample menu
                    </span>
                  )}
                </p>
                <p className="mt-1 text-navy-500">{m.description}</p>
                <p className="mt-3 text-sm font-medium text-navy">{m.sampleDishes.join(" · ")}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Lookbook items={decos} whatsappE164={s.whatsappE164} />

      <section id="enquire" className="container max-w-3xl scroll-mt-28 pb-20">
        <EnquiryForm
          kind="EVENT"
          title="Tell us about your celebration"
          eventCategories={cats.map(({ slug, name }) => ({ slug, name }))}
          whatsappE164={s.whatsappE164}
        />
      </section>

      <p className="container pb-16 text-center text-sm text-navy-500">
        Need guest transport too?{" "}
        <Link href="/fleet" className="font-semibold text-teal underline">
          See our fleet
        </Link>
      </p>
    </>
  );
}
