import { content } from "@/lib/content";
import { media } from "@/lib/content/media";
import { Hero } from "@/components/home/hero";
import { FleetExplorer } from "@/components/home/fleet-explorer";
import { Estimator } from "@/components/home/estimator";
import { Lookbook } from "@/components/home/lookbook";
import {
  AcrossIndia, Catering, CustomPlanner, EventsShowcase, FaqSection, FeaturedPackages,
  GalleryStrip, Intro, KeralaDestinations, Location, Services, Testimonials, WhatsAppCta, WhyUs,
} from "@/components/home/sections";

export default async function HomePage() {
  const [s, kerala, india, featured, vehicles, events, menus, reviews, faqs, decorations, rules] = await Promise.all([
    content.getSettings(), content.listDestinations("kerala"), content.listDestinations("india"), content.listPackages({ featured: true }),
    content.listVehicles(), content.listEventCategories(), content.listCateringMenus(), content.listTestimonials(), content.listFaqs(),
    content.listDecorations(), content.listPricingRules(),
  ]);
  const priced = new Set(rules.map((r) => r.vehicleSlug));
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };

  return (
    <>
      <Hero orbDestinations={kerala} weddingImage={events.find((event) => event.slug === "weddings")?.image} />
      <Intro />
      <Services />
      <FeaturedPackages packages={featured} />
      <KeralaDestinations items={kerala} />
      <AcrossIndia items={india} />
      <FleetExplorer vehicles={vehicles} />
      <Estimator
        destinations={[...kerala, ...india.filter((d) => d.approxKmFromThrissur < 1200)].map(({ slug, name }) => ({ slug, name }))}
        vehicles={vehicles.filter((v) => priced.has(v.slug)).map(({ slug, name, seats }) => ({ slug, name, seats }))}
        whatsappE164={s.whatsappE164} phoneE164={s.phoneE164}
      />
      <CustomPlanner s={s} />
      <EventsShowcase categories={events} />
      <Lookbook items={decorations} whatsappE164={s.whatsappE164} />
      <Catering menus={menus} />
      <WhyUs />
      <Testimonials items={reviews} />
      <GalleryStrip images={[media.munnar, media.weddingStage, media.alleppey, media.floralArch, media.goa, media.kathakali, media.wayanad, media.reception]} />
      <Location s={s} />
      <FaqSection items={faqs} />
      <WhatsAppCta s={s} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
