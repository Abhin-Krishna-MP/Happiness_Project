import type { Metadata } from "next";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { PageHero } from "@/components/ui/page-hero";
import { ItineraryBuilder } from "@/components/forms/itinerary-builder";

export const metadata: Metadata = { title: "Plan a Custom Trip from Thrissur", description: "Build your own Kerala or India itinerary stop by stop and send it to our team for an official quotation.", alternates: { canonical: "/plan" } };

export default async function PlanPage() {
  const [dests, vehicles, s] = await Promise.all([content.listDestinations(), content.listVehicles(), content.getSettings()]);
  return (
    <>
      <PageHero eyebrow="Custom trip planner" title={<>Draw your own <em>route.</em></>} intro="Add stops, set nights, reorder as you like — then send it to us. We refine it with you and send a written quotation." image={media.wayanadHills} crumbs={[{ label: "Plan a trip", href: "/plan" }]} />
      <div className="container py-12 sm:py-16">
        <ItineraryBuilder places={dests.map((d) => d.name)} vehicles={vehicles.map(({ slug, name }) => ({ slug, name }))} whatsappE164={s.whatsappE164} />
      </div>
    </>
  );
}
