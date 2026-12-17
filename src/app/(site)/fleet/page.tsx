import type { Metadata } from "next";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { FleetCatalogueClient } from "@/components/fleet/fleet-catalogue-client";
import { PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = {
  title: "Traveller, Bus, Urbania & Innova Rental in Thrissur",
  description:
    "Rent a 12, 17 or 26-seater Traveller, a 49-seater bus, Force Urbania, Toyota Innova or car with driver from Thrissur, Kerala, for tours, weddings and transfers.",
  alternates: { canonical: "/fleet" },
};

export default async function FleetPage() {
  const vehicles = await content.listVehicles();
  return (
    <>
      <PageHero
        eyebrow="Fleet & transport"
        title={
          <>
            The right vehicle <em>for every group.</em>
          </>
        }
        intro="Every trip comes with an experienced driver. Availability and pricing are confirmed by our team for your dates."
        image={media.heroTransfers}
        crumbs={[{ label: "Fleet", href: "/fleet" }]}
      />
      <FleetCatalogueClient vehicles={vehicles} />
    </>
  );
}
