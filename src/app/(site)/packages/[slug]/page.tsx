import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock, MapPin, MessageCircle, Phone, X } from "lucide-react";
import { content } from "@/lib/content";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { PackageCard } from "@/components/cards/package-card";
import { PageHero } from "@/components/ui/page-hero";
import { Reveal } from "@/components/ui/reveal";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import { inr, siteUrl } from "@/lib/utils";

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
    openGraph: { images: p.image.src ? [`${p.image.src}?w=1200&q=70&auto=format`] : undefined },
  };
}

export default async function PackagePage({ params }: P) {
  const { slug } = await params;
  const [p, s, all] = await Promise.all([content.getPackage(slug), content.getSettings(), content.listPackages()]);
  if (!p) notFound();
  const related = all.filter((x) => x.slug !== p.slug && x.categories.some((c) => p.categories.includes(c))).slice(0, 3);
  const wa = whatsappLink(s.whatsappE164, waMessages.package(p.title, `${siteUrl()}/packages/${p.slug}`));
  const ld = { "@context": "https://schema.org", "@type": "TouristTrip", name: p.title, description: p.overview, provider: { "@type": "TravelAgency", name: s.name, telephone: s.phoneE164 },
    itinerary: { "@type": "ItemList", itemListElement: p.itinerary.map((d) => ({ "@type": "ListItem", position: d.day, name: d.title, description: d.description })) } };

  return (
    <>
      <PageHero eyebrow={p.locationLabel} title={p.title} intro={p.overview} image={p.image} crumbs={[{ label: "Packages", href: "/packages" }, { label: p.title, href: `/packages/${p.slug}` }]} />
      <div className="container grid gap-12 py-14 lg:grid-cols-[1.6fr_1fr] lg:py-20">
        <div className="space-y-14">
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold shadow-soft"><Clock className="h-4 w-4 text-forest" />{p.days} Days / {p.nights} Night{p.nights === 1 ? "" : "s"}</span>
            <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold shadow-soft"><MapPin className="h-4 w-4 text-forest" />{p.locationLabel}</span>
            {p.highlights.map((h) => <span key={h} className="rounded-full bg-emerald-100 px-4 py-2 font-medium text-emerald">{h}</span>)}
          </div>
          <section>
            <h2 className="font-display text-4xl text-navy">Day-by-day itinerary</h2>
            <ol className="mt-8 space-y-0">
              {p.itinerary.map((d, n) => (
                <Reveal key={d.day} delay={n * 0.05}>
                  <li className="relative flex gap-5 pb-8">
                    {n < p.itinerary.length - 1 && <span className="absolute left-[19px] top-11 h-[calc(100%-2.75rem)] w-px border-l border-dashed border-gold" />}
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald font-bold text-ivory">{d.day}</span>
                    <div><p className="text-lg font-bold text-navy">{d.title}</p><p className="mt-1 text-navy-500">{d.description}</p></div>
                  </li>
                </Reveal>
              ))}
            </ol>
          </section>
          <section className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-xl2 bg-white p-6 shadow-soft"><h3 className="text-lg font-bold text-navy">Included</h3>
              <ul className="mt-4 space-y-2">{p.inclusions.map((i) => <li key={i} className="flex gap-2 text-navy-500"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" />{i}</li>)}</ul></div>
            <div className="rounded-xl2 bg-white p-6 shadow-soft"><h3 className="text-lg font-bold text-navy">Not included</h3>
              <ul className="mt-4 space-y-2">{p.exclusions.map((i) => <li key={i} className="flex gap-2 text-navy-500"><X className="mt-0.5 h-4 w-4 shrink-0 text-coral" />{i}</li>)}</ul></div>
          </section>
          <section id="enquire" className="scroll-mt-28"><EnquiryForm kind="TOUR" title={`Enquire about ${p.title}`} packageSlug={p.slug} whatsappE164={s.whatsappE164} /></section>
          <section className="rounded-xl2 border border-navy/10 p-6">
            <h3 className="text-lg font-bold text-navy">Good to know</h3>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-navy-500">
              <li>Dates, stays and vehicle are confirmed by our team after your enquiry.</li>
              <li>Travel from other cities can be arranged on request.</li>
              <li>An enquiry is not a booking. We confirm by phone and share a written quotation.</li>
            </ul>
          </section>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-xl2 bg-white p-6 shadow-lift">
            {p.startingPrice ? (
              <>
                <p className="text-xs uppercase tracking-wider text-navy-500">Starting from</p>
                <p className="font-display text-5xl font-semibold text-navy">{inr(p.startingPrice.amount)}</p>
                <p className="text-sm text-navy-500">per person</p>
                {p.startingPrice.illustrative && <p className="mt-2 rounded-lg bg-coral-100 px-3 py-2 text-xs font-semibold text-coral-600">Sample price for presentation. Not a quotation.</p>}
              </>
            ) : <p className="font-display text-3xl text-navy">Price on request</p>}
            <div className="mt-6 grid gap-2">
              <a href="#enquire" className="btn-primary">Send an enquiry</a>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-ghost"><MessageCircle className="h-4 w-4" />WhatsApp</a>
              <a href={`tel:${s.phoneE164}`} className="btn-ghost"><Phone className="h-4 w-4" />Call {s.phoneDisplay}</a>
              <Link href="/#plan" className="btn-ghost">Estimate transport cost</Link>
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="container pb-24">
          <h2 className="font-display text-4xl text-navy">You may also like</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <PackageCard key={r.slug} p={r} />)}</div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-navy/10 bg-ivory/95 p-3 pr-24 backdrop-blur lg:hidden">
        <a href="#enquire" className="btn-primary flex-1">Enquire now</a>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
