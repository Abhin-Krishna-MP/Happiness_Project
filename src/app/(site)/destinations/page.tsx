import type { Metadata } from "next";
import Link from "next/link";
import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { PageHero } from "@/components/ui/page-hero";
import { SmartImage } from "@/components/ui/smart-image";

export const metadata: Metadata = {
  title: "Destinations — Kerala & Across India",
  description: "Munnar, Alleppey, Varkala, Wayanad, Thekkady, Kochi, Goa, Rajasthan and Hampi — destinations we plan from Thrissur.",
  alternates: { canonical: "/destinations" },
};

export default async function DestinationsPage() {
  const all = await content.listDestinations();
  const groups = [{ t: "Kerala", items: all.filter((d) => d.scope === "kerala") }, { t: "Across India", items: all.filter((d) => d.scope === "india") }];
  return (
    <>
      <PageHero eyebrow="Destinations" title={<>Where would you <em>like to go?</em></>} intro="Kerala is home; India is the map." image={media.varkala} crumbs={[{ label: "Destinations", href: "/destinations" }]} />
      <div className="container space-y-16 py-14 sm:py-20">
        {groups.map((g) => (
          <section key={g.t}>
            <h2 className="font-display text-4xl text-navy">{g.t}</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((d) => (
                <Link key={d.slug} href={`/packages?destination=${d.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-xl2 text-white">
                  <SmartImage image={d.image} sizes="(min-width:1024px) 33vw, 100vw" className="absolute inset-0" imgClassName="group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-navy/80 to-transparent" />
                  <span className="absolute bottom-5 left-5 right-5"><span className="block font-display text-3xl">{d.name}</span><span className="text-sm text-white/80">{d.summary}</span></span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
