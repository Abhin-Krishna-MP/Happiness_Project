import type { Metadata } from "next";
import Link from "next/link";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { VehicleCard } from "@/components/cards/vehicle-card";
import { PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = {
  title: "Traveller, Bus, Urbania & Innova Rental in Thrissur",
  description: "Rent a 12, 17 or 26-seater Traveller, a 49-seater bus, Force Urbania, Toyota Innova or car with driver from Thrissur, Kerala, for tours, weddings and transfers.",
  alternates: { canonical: "/fleet" },
};

export default async function FleetPage() {
  const vehicles = await content.listVehicles();
  return (
    <>
      <PageHero eyebrow="Fleet & transport" title={<>The right vehicle <em>for every group.</em></>} intro="Every trip comes with an experienced driver. Availability and pricing are confirmed by our team for your dates." image={media.bus} crumbs={[{ label: "Fleet", href: "/fleet" }]} />
      <section className="container py-14 sm:py-20">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{vehicles.map((v) => <VehicleCard key={v.slug} v={v} />)}</div>
        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl2 bg-emerald p-8 text-ivory sm:flex-row sm:items-center">
          <p className="font-display text-3xl">Want a rough idea of cost first?</p>
          <Link href="/#plan" className="btn bg-ivory text-emerald hover:bg-white">Open the trip estimator</Link>
        </div>
      </section>
    </>
  );
}
