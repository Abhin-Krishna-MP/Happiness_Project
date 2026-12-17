import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock, MapPin, Phone, X } from "lucide-react";
import { content } from "@/lib/content";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { PackageCard } from "@/components/cards/package-card";
import { PackageActionsClient } from "@/components/packages/package-actions-client";
import { VisualItinerary } from "@/components/packages/visual-itinerary";
import { PageHero } from "@/components/ui/page-hero";
import { inr } from "@/lib/utils";

type P = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await content.listPackages()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await content.getPackage((await params).slug);
  if (!p) return {};
  return {
    title: `${p.title} — ${p.days} Days / ${p.nights} Nights`,
    description: `${p.overview} ${p.highlights.join(", ")}. Planned from Thrissur by Happiness Projects.`,
    alternates: { canonical: `/packages/${p.slug}` },
    openGraph: { images: p.image.src ? [p.image.src] : undefined },
  };
}

export default async function PackagePage({ params }: P) {
  const { slug } = await params;
  const [p, s, all, destinations, testimonials] = await Promise.all([
    content.getPackage(slug),
    content.getSettings(),
    content.listPackages(),
    content.listDestinations(),
    content.listTestimonials(),
  ]);
  if (!p) notFound();

  const related = all.filter((x) => x.slug !== p.slug && x.categories.some((c) => p.categories.includes(c))).slice(0, 3);
  const ld = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: p.title,
    description: p.overview,
    provider: { "@type": "TravelAgency", name: s.name, telephone: s.phoneE164 },
    itinerary: {
      "@type": "ItemList",
      itemListElement: p.itinerary.map((d) => ({
        "@type": "ListItem",
        position: d.day,
        name: d.title,
        description: d.description,
      })),
    },
  };

  return (
    <>
      <PageHero
        eyebrow={p.locationLabel}
        title={p.title}
        intro={p.overview}
        image={p.image}
        crumbs={[
          { label: "Packages", href: "/packages" },
          { label: p.title, href: `/packages/${p.slug}` },
        ]}
      />

      <div className="container grid gap-12 py-12 lg:grid-cols-[1.6fr_1fr] lg:py-20">
        <div className="space-y-12">
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold shadow-soft">
              <Clock className="h-4 w-4 text-teal" />
              {p.days} Days / {p.nights} Night{p.nights === 1 ? "" : "s"}
            </span>
            <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold shadow-soft">
              <MapPin className="h-4 w-4 text-teal" />
              {p.locationLabel}
            </span>
            {p.highlights.map((h) => (
              <span key={h} className="rounded-full bg-emerald-100 px-4 py-2 font-medium text-emerald">
                {h}
              </span>
            ))}
          </div>

          <section>
            <p className="eyebrow text-teal">Visual Route &amp; Schedule</p>
            <h2 className="mt-1 mb-6 font-display text-4xl text-navy">Day-by-day itinerary</h2>
            <VisualItinerary pkg={p} destinations={destinations} />
          </section>

          <section className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-xl2 bg-white p-6 shadow-soft">
              <h3 className="text-lg font-bold text-navy">Included</h3>
              <ul className="mt-4 space-y-2">
                {p.inclusions.map((i) => (
                  <li key={i} className="flex gap-2 text-navy-500">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                    {i}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl2 bg-white p-6 shadow-soft">
              <h3 className="text-lg font-bold text-navy">Not included</h3>
              <ul className="mt-4 space-y-2">
                {p.exclusions.map((i) => (
                  <li key={i} className="flex gap-2 text-navy-500">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
                    {i}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {testimonials.length > 0 && (
            <section className="rounded-xl2 bg-cream/65 p-6">
              <p className="eyebrow text-teal">Guest Notes</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {testimonials.slice(0, 2).map((rev, idx) => (
                  <blockquote key={idx} className="relative rounded-2xl bg-white p-5 shadow-soft">
                    {rev.demo && (
                      <span className="mb-2 inline-block rounded-full bg-coral-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-coral-600">
                        Demo content
                      </span>
                    )}
                    <p className="font-display text-lg italic text-navy">&ldquo;{rev.quote}&rdquo;</p>
                    <footer className="mt-3 text-xs font-semibold text-navy-500">
                      {rev.name} · {rev.context}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </section>
          )}

          <section id="enquire" className="scroll-mt-28">
            <EnquiryForm kind="TOUR" title={`Enquire about ${p.title}`} packageSlug={p.slug} whatsappE164={s.whatsappE164} />
          </section>

          <section className="rounded-xl2 border border-navy/10 bg-white/60 p-6">
            <h3 className="text-lg font-bold text-navy">Important travel notes</h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-navy-500">
              <li>Dates, stays, and vehicle configuration are confirmed personally by our team after your enquiry.</li>
              <li>Pickups from Kochi Airport, Ernakulam, Thrissur, or other cities are arranged on request.</li>
              <li>An enquiry is not a confirmed booking — we share an official written quotation before confirming.</li>
            </ul>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl2 bg-white p-6 shadow-lift ring-1 ring-navy/5">
            {p.startingPrice ? (
              <>
                <p className="text-xs uppercase tracking-wider text-navy-500">Starting from</p>
                <p className="font-display text-5xl font-semibold text-navy">{inr(p.startingPrice.amount)}</p>
                <p className="text-sm text-navy-500">per person</p>
                {p.startingPrice.illustrative && (
                  <p className="mt-2 rounded-lg bg-coral-100 px-3 py-2 text-xs font-semibold text-coral-600">
                    Sample price for presentation. Not an official quotation.
                  </p>
                )}
              </>
            ) : (
              <p className="font-display text-3xl text-navy">Price on request</p>
            )}

            <div className="mt-6 space-y-2.5">
              <PackageActionsClient pkg={p} />
              <a href={`tel:${s.phoneE164}`} className="btn-ghost w-full">
                <Phone className="h-4 w-4" />
                Call {s.phoneDisplay}
              </a>
              <Link href="/#estimator" className="btn-ghost w-full">
                Estimate transport cost
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="container pb-24">
          <h2 className="font-display text-4xl text-navy">Similar journeys</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <PackageCard key={r.slug} p={r} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile sticky action lifted cleanly above the 58px bottom nav */}
      <div className="fixed inset-x-0 bottom-[58px] z-30 flex items-center justify-between gap-3 border-t border-navy/10 bg-ivory/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-navy">{p.title}</p>
          <p className="text-[11px] text-navy-500">
            {p.startingPrice ? `From ${inr(p.startingPrice.amount)}` : "Price on request"}
          </p>
        </div>
        <a href="#enquire" className="btn-coral min-h-[40px] shrink-0 px-5 text-xs">
          Enquire Now
        </a>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
