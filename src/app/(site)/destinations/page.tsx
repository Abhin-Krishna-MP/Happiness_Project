import type { Metadata } from "next";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { PageHero } from "@/components/ui/page-hero";
import { DestinationExplorerClient } from "@/components/destinations/destination-explorer-client";

export const metadata: Metadata = {
  title: "Destinations Explorer — Kerala & Across India",
  description:
    "Explore Munnar, Alleppey, Varkala, Wayanad, Thekkady, Kochi, Kumarakom, Athirappilly, Goa, Rajasthan and Hampi with Happiness Projects.",
  alternates: { canonical: "/destinations" },
};

export default async function DestinationsPage() {
  const [destinations, packages] = await Promise.all([
    content.listDestinations(),
    content.listPackages(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Destinations"
        title={
          <>
            Where would you <em>like to go?</em>
          </>
        }
        intro="Explore Kerala's hills, waterfalls, backwaters, cliffs and heritage — plus curated routes across India."
        image={media.varkala}
        crumbs={[{ label: "Destinations", href: "/destinations" }]}
      />
      <DestinationExplorerClient destinations={destinations} packages={packages} />
    </>
  );
}
