import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { content } from "@/lib/content";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { VehicleCard } from "@/components/cards/vehicle-card";
import { VehicleShowcaseClient } from "@/components/fleet/vehicle-showcase-client";

type P = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await content.listVehicles()).map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const v = await content.getVehicle((await params).slug);
  if (!v) return {};
  return {
    title: `${v.name} Rental in Thrissur, Kerala`,
    description: `${v.name} with driver for up to ${v.seats} passengers. ${v.summary} Ideal for ${v.suitableFor.join(", ").toLowerCase()}.`,
    alternates: { canonical: `/fleet/${v.slug}` },
  };
}

export default async function VehiclePage({ params }: P) {
  const { slug } = await params;
  const [v, s, all] = await Promise.all([
    content.getVehicle(slug),
    content.getSettings(),
    content.listVehicles(),
  ]);
  if (!v) notFound();

  const related = all
    .filter((x) => x.slug !== v.slug)
    .sort((a, b) => Math.abs(a.seats - v.seats) - Math.abs(b.seats - v.seats))
    .slice(0, 3);

  return (
    <>
      <VehicleShowcaseClient
        vehicle={v}
        allVehicles={all}
        phoneDisplay={s.phoneDisplay}
        phoneE164={s.phoneE164}
      />

      <div className="container py-14 sm:py-20">
        <div id="enquire" className="mx-auto max-w-3xl scroll-mt-28">
          <EnquiryForm
            kind="VEHICLE"
            title={`Book / Enquire about the ${v.name}`}
            vehicleSlug={v.slug}
            vehicleOptions={all.map(({ slug, name }) => ({ slug, name }))}
            whatsappE164={s.whatsappE164}
          />
        </div>
      </div>

      {related.length > 0 && (
        <section className="container pb-24">
          <h2 className="font-display text-4xl text-navy">Other vehicles in our fleet</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <VehicleCard key={r.slug} v={r} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
