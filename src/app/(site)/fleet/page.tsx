import type { Metadata } from "next";
import { content } from "@/lib/content";
import { FleetCatalogueClient } from "@/components/fleet/fleet-catalogue-client";

export const metadata: Metadata = {
  title: "Traveller, Bus, Urbania & Innova Rental in Thrissur",
  description:
    "Rent a 12, 17 or 26-seater Traveller, a 49-seater bus, Force Urbania, Toyota Innova or car with driver from Thrissur, Kerala, for tours, weddings and transfers.",
  alternates: { canonical: "/fleet" },
};

export default async function FleetPage() {
  const vehicles = await content.listVehicles();
  return <FleetCatalogueClient vehicles={vehicles} />;
}
