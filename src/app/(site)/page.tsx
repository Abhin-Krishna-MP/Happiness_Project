import { content } from "@/lib/content";
import { getHeroExperiences } from "@/lib/content/hero-experiences";
import { media } from "@/lib/content/media";
import { Hero } from "@/components/home/hero";
import { ExperiencesBento } from "@/components/home/experiences-bento";
import { KeralaStorytelling } from "@/components/home/kerala-storytelling";
import { JourneyBuilder } from "@/components/home/journey-builder";
import { FleetExplorer } from "@/components/home/fleet-explorer";
import { Estimator } from "@/components/home/estimator";
import { Lookbook } from "@/components/home/lookbook";
import {
  AcrossIndia,
  Catering,
  EventsShowcase,
  FaqSection,
  FeaturedPackages,
  GalleryStrip,
  Location,
  Testimonials,
  WhatsAppCta,
  WhyUs,
} from "@/components/home/sections";

export default async function HomePage() {
  const [s, kerala, india, featured, allPackages, vehicles, events, menus, reviews, faqs, decorations, rules, heroExperiences] =
    await Promise.all([
      content.getSettings(),
      content.listDestinations("kerala"),
      content.listDestinations("india"),
      content.listPackages({ featured: true }),
      content.listPackages(),
      content.listVehicles(),
      content.listEventCategories(),
      content.listCateringMenus(),
      content.listTestimonials(),
      content.listFaqs(),
      content.listDecorations(),
      content.listPricingRules(),
      getHeroExperiences(),
    ]);

  const priced = new Set(rules.map((r) => r.vehicleSlug));
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <Hero
        orbDestinations={kerala}
        weddingImage={events.find((event) => event.slug === "weddings")?.image}
        experiencesData={heroExperiences}
      />
      <ExperiencesBento />
      <KeralaStorytelling />
      <FeaturedPackages packages={featured} />
      <JourneyBuilder
        packages={allPackages}
        destinations={[...kerala, ...india]}
        vehicles={vehicles}
        pricingRules={rules}
      />
      <FleetExplorer vehicles={vehicles} />
      <Estimator
        destinations={[...kerala, ...india.filter((d) => d.approxKmFromThrissur < 1200)].map(({ slug, name }) => ({
          slug,
          name,
        }))}
        vehicles={vehicles.filter((v) => priced.has(v.slug)).map(({ slug, name, seats }) => ({ slug, name, seats }))}
        whatsappE164={s.whatsappE164}
        phoneE164={s.phoneE164}
      />
      <EventsShowcase categories={events} />
      <Lookbook items={decorations} whatsappE164={s.whatsappE164} />
      <Catering menus={menus} />
      <AcrossIndia items={india} />
      <WhyUs />
      <Testimonials items={reviews} />
      <GalleryStrip
        images={[
          media.munnar,
          media.eventBackwater,
          media.alleppey,
          media.athirappilly,
          media.eventBeach,
          media.kochi,
          media.wayanad,
          media.sadya,
        ]}
      />
      <Location s={s} />
      <FaqSection items={faqs} />
      <WhatsAppCta s={s} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
