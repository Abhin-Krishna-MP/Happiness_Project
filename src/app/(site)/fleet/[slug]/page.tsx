import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, MessageCircle, Phone, Users } from "lucide-react";
import { content } from "@/lib/content";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { VehicleCard } from "@/components/cards/vehicle-card";
import { PageHero } from "@/components/ui/page-hero";
import { SmartImage } from "@/components/ui/smart-image";
import { whatsappLink, waMessages } from "@/lib/whatsapp";

type P = { params: Promise<{ slug: string }> };
export async function generateStaticParams() { return (await content.listVehicles()).map((v) => ({ slug: v.slug })); }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const v = await content.getVehicle((await params).slug);
  if (!v) return {};
  return { title: `${v.name} Rental in Thrissur, Kerala`, description: `${v.name} with driver for up to ${v.seats} passengers. ${v.summary} Ideal for ${v.suitableFor.join(", ").toLowerCase()}.`, alternates: { canonical: `/fleet/${v.slug}` } };
}

const tbc = "Confirmed on enquiry";
export default async function VehiclePage({ params }: P) {
  const { slug } = await params;
  const [v, s, all] = await Promise.all([content.getVehicle(slug), content.getSettings(), content.listVehicles()]);
  if (!v) notFound();
  const related = all.filter((x) => x.slug !== v.slug).sort((a, b) => Math.abs(a.seats - v.seats) - Math.abs(b.seats - v.seats)).slice(0, 3);
  const wa = whatsappLink(s.whatsappE164, waMessages.vehicle(v.name));
  const specs: [string, string][] = [
    ["Seating", `Up to ${v.seats} passengers`],
    ["Air conditioning", v.airConditioned === null ? tbc : v.airConditioned ? "Yes" : "No"],
    ["Luggage", v.luggage ?? tbc],
    ["Pricing", v.startingPrice ? `From ₹${v.startingPrice.amount.toLocaleString("en-IN")}` : "Per km with daily minimum, quoted per trip"],
    ["Driver", "Included"],
  ];
  return (
    <>
      <PageHero eyebrow="Fleet" title={v.name} intro={v.summary} crumbs={[{ label: "Fleet", href: "/fleet" }, { label: v.name, href: `/fleet/${v.slug}` }]} />
      <div className="container grid gap-12 py-14 lg:grid-cols-[1.5fr_1fr] lg:py-20">
        <div>
          <div className="relative">
            <SmartImage image={v.image} priority className="aspect-[16/10] rounded-xl2" sizes="(min-width:1024px) 60vw, 100vw" />
            {v.image.representative && <span className="absolute bottom-3 left-3 rounded-full bg-navy/70 px-2.5 py-1 text-[11px] font-medium text-white">Representative photo. Our own vehicle photos are coming soon.</span>}
          </div>
          <dl className="mt-10 divide-y divide-navy/10 rounded-xl2 bg-white px-6 shadow-soft">
            {specs.map(([k, val]) => <div key={k} className="flex justify-between gap-6 py-4"><dt className="font-semibold text-navy">{k}</dt><dd className="text-right text-navy-500">{val}</dd></div>)}
          </dl>
          <h2 className="mt-12 font-display text-3xl text-navy">Well suited for</h2>
          <ul className="mt-4 flex flex-wrap gap-2">{v.suitableFor.map((t) => <li key={t} className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-2 text-sm font-medium text-emerald"><Check className="h-4 w-4" />{t}</li>)}</ul>
          <div id="enquire" className="mt-12 scroll-mt-28"><EnquiryForm kind="VEHICLE" title={`Enquire about the ${v.name}`} vehicleSlug={v.slug} vehicleOptions={all.map(({ slug, name }) => ({ slug, name }))} whatsappE164={s.whatsappE164} /></div>
          {v.amenities.length > 0 && <p className="mt-6 text-navy-500">Amenities: {v.amenities.join(" · ")} (exact features confirmed for your booking).</p>}
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-xl2 bg-white p-6 shadow-lift">
            <p className="flex items-center gap-2 text-forest"><Users className="h-5 w-5" />Up to {v.seats} passengers</p>
            <p className="mt-3 font-display text-3xl text-navy">Check availability for your dates</p>
            <p className="mt-2 text-sm text-navy-500">Send your pickup, destination, dates and group size. Our team confirms availability and shares a quotation.</p>
            <div className="mt-6 grid gap-2">
              <a href="#enquire" className="btn-primary">Send an enquiry</a>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-ghost"><MessageCircle className="h-4 w-4" />WhatsApp</a>
              <a href={`tel:${s.phoneE164}`} className="btn-ghost"><Phone className="h-4 w-4" />Call {s.phoneDisplay}</a>
              <Link href="/#plan" className="btn-ghost">Estimate trip cost</Link>
            </div>
          </div>
        </aside>
      </div>
      <section className="container pb-24"><h2 className="font-display text-4xl text-navy">Other vehicles</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <VehicleCard key={r.slug} v={r} />)}</div></section>
    </>
  );
}
