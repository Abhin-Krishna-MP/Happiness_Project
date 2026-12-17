import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
export const metadata: Metadata = { title: "Terms & Conditions", robots: { index: true } };
export default function Page() {
  return (<>
    <PageHero eyebrow="Legal" title="Terms & Conditions" crumbs={[{ label: "Terms & Conditions", href: "/terms" }]} />
    <div className="container max-w-3xl space-y-4 py-16 text-navy-500">
      <p className="rounded-xl2 bg-coral-100 p-4 text-sm font-semibold text-coral-600">Draft placeholder. This text must be reviewed by a qualified professional and completed (including Digital Personal Data Protection Act requirements) before launch.</p>
      <p>Terms & Conditions for Happiness Projects will be published here. Enquiries submitted on this website are requests for information, not confirmed bookings, and no online payments are taken.</p>
    </div></>);
}
