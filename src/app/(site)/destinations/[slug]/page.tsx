import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { content } from "@/lib/content";
import { DESTINATION_EDITORIAL } from "@/lib/content/editorial";
import { PageHero } from "@/components/ui/page-hero";
import { DestinationDetailClient } from "@/components/destinations/destination-detail-client";

type P = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await content.listDestinations()).map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = await content.getDestination((await params).slug);
  if (!d) return {};
  return {
    title: `${d.name}, ${d.state} — Travel Guide & Packages`,
    description: `${d.summary} Plan tours and private transfers to ${d.name} with Happiness Projects, Thrissur.`,
    alternates: { canonical: `/destinations/${d.slug}` },
  };
}

export default async function DestinationDetailPage({ params }: P) {
  const { slug } = await params;
  const [dest, allDestinations, allPackages, vehicles] = await Promise.all([
    content.getDestination(slug),
    content.listDestinations(),
    content.listPackages(),
    content.listVehicles(),
  ]);
  if (!dest) notFound();

  const editorial = DESTINATION_EDITORIAL[dest.slug];
  const matchingPackages = allPackages.filter((p) => p.destinationSlugs.includes(dest.slug));
  const nearbyDestinations = (editorial?.nearbySlugs ?? [])
    .map((s) => allDestinations.find((d) => d.slug === s))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  return (
    <>
      <PageHero
        eyebrow={`${dest.state} · Destination Guide`}
        title={dest.name}
        intro={dest.summary}
        image={dest.image}
        crumbs={[
          { label: "Destinations", href: "/destinations" },
          { label: dest.name, href: `/destinations/${dest.slug}` },
        ]}
      />
      <DestinationDetailClient
        dest={dest}
        editorial={editorial}
        matchingPackages={matchingPackages}
        nearbyDestinations={nearbyDestinations}
        vehicles={vehicles}
      />
    </>
  );
}
