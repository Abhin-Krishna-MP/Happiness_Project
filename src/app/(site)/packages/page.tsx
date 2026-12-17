import type { Metadata } from "next";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { PageHero } from "@/components/ui/page-hero";
import { PackagesCatalogueClient } from "@/components/packages/packages-catalogue-client";

type SP = Promise<{ category?: string; destination?: string; sort?: string; days?: string }>;

export const metadata: Metadata = {
  title: "Tour Packages from Thrissur — Kerala & India Tours",
  description:
    "Munnar, Alleppey, Wayanad, Thekkady and Goa tour packages from Thrissur. Family, honeymoon, group and weekend trips, fully customisable.",
  alternates: { canonical: "/packages" },
};

export default async function PackagesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [all, dests] = await Promise.all([content.listPackages(), content.listDestinations()]);
  const dest = dests.find((d) => d.slug === sp.destination);

  return (
    <>
      <PageHero
        eyebrow="Journeys"
        title={
          dest ? (
            <>
              Journeys to <em>{dest.name}</em>
            </>
          ) : (
            <>
              Tour packages, <em>made to be tailored.</em>
            </>
          )
        }
        intro="Filter by destination, duration, budget, or traveller style — or compare up to three packages side by side."
        image={dest?.image ?? media.backwaters2}
        crumbs={[{ label: "Packages", href: "/packages" }]}
      />
      <PackagesCatalogueClient
        packages={all}
        destinations={dests}
        initialCategory={sp.category}
        initialDestination={dest?.slug}
        initialDays={sp.days}
        initialSort={sp.sort}
      />
    </>
  );
}
