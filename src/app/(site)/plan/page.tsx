import type { Metadata } from "next";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { PageHero } from "@/components/ui/page-hero";
import { ItineraryBuilder } from "@/components/forms/itinerary-builder";

export const metadata: Metadata = {
  title: "Plan a Custom Trip from Thrissur",
  description:
    "Build your own Kerala or India itinerary stop by stop, download a PDF summary, and send it to our team for an official quotation.",
  alternates: { canonical: "/plan" },
};

export default async function PlanPage({ searchParams }: { searchParams: Promise<{ stops?: string }> }) {
  const sp = await searchParams;
  const initialStops = sp.stops
    ? sp.stops
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const [dests, vehicles, s] = await Promise.all([
    content.listDestinations(),
    content.listVehicles(),
    content.getSettings(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Custom trip planner"
        title={
          <>
            Draw your own <em>route.</em>
          </>
        }
        intro="Add stops, set nights, reorder as you like — then download a PDF or send it to our planners for an official quotation."
        image={media.wayanadHills}
        crumbs={[{ label: "Plan a trip", href: "/plan" }]}
      />
      <div className="container py-12 sm:py-16">
        <ItineraryBuilder
          places={dests.map((d) => d.name)}
          vehicles={vehicles.map(({ slug, name }) => ({ slug, name }))}
          whatsappE164={s.whatsappE164}
          initialStops={initialStops}
        />
      </div>
    </>
  );
}
