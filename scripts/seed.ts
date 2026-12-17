/* Seeds the database with DEMO content (prices, reviews and rates are placeholders). Idempotent: safe to re-run.
   Usage: DATABASE_URL=... npx tsx scripts/seed.ts */
import { PrismaClient } from "../src/generated/prisma/client";
import * as seed from "../src/lib/content/seed";
import { HERO_EXPERIENCES } from "../src/lib/content/editorial";
import type { MediaAsset } from "../src/lib/content/types";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const prisma = new PrismaClient({ datasourceUrl: url });

const img = (m: MediaAsset) => ({ imageSrc: m.src, imageAlt: m.alt, imageTone: m.tone, imageCreditName: m.credit?.name ?? null, imageCreditUrl: m.credit?.url ?? null, imageRepresentative: !!m.representative });

async function main() {
  const s = seed.settings;
  await prisma.businessSettings.upsert({ where: { id: "main" }, update: {}, create: { id: "main", name: s.name, tagline: s.tagline, phoneDisplay: s.phoneDisplay, phoneE164: s.phoneE164, whatsappE164: s.whatsappE164, email: s.email, city: s.city, region: s.region, country: s.country, streetAddress: s.streetAddress, lat: s.geo.lat, lng: s.geo.lng } });

  const destIds = new Map<string, string>();
  for (const [i, d] of seed.destinations.entries()) {
    const row = await prisma.destination.upsert({ where: { slug: d.slug }, update: {}, create: { slug: d.slug, name: d.name, scope: d.scope, state: d.state, summary: d.summary, lat: d.geo.lat, lng: d.geo.lng, approxKm: d.approxKmFromThrissur, sort: i, ...img(d.image) } });
    destIds.set(d.slug, row.id);
  }
  for (const [i, p] of seed.packages.entries()) {
    const exists = await prisma.tourPackage.findUnique({ where: { slug: p.slug } });
    if (exists) continue;
    await prisma.tourPackage.create({ data: {
      slug: p.slug, title: p.title, locationLabel: p.locationLabel, days: p.days, nights: p.nights, categories: p.categories, highlights: p.highlights, overview: p.overview,
      inclusions: p.inclusions, exclusions: p.exclusions, startingPrice: p.startingPrice?.amount ?? null, priceIsIllustrative: p.startingPrice?.illustrative ?? true,
      featured: p.featured, status: "PUBLISHED", sort: i, ...img(p.image),
      destinations: { create: p.destinationSlugs.map((slug, n) => ({ destinationId: destIds.get(slug)!, position: n })) },
      itinerary: { create: p.itinerary.map((d) => ({ day: d.day, title: d.title, description: d.description })) },
    } });
  }
  for (const [i, v] of seed.vehicles.entries()) {
    const row = await prisma.vehicle.upsert({ where: { slug: v.slug }, update: {}, create: { slug: v.slug, name: v.name, seats: v.seats, category: v.category, luggage: v.luggage, airConditioned: v.airConditioned, amenities: v.amenities, suitableFor: v.suitableFor, summary: v.summary, status: "ACTIVE", sort: i, startingPrice: v.startingPrice?.amount ?? null, ...img(v.image) } });
    const r = seed.pricingRules.find((x) => x.vehicleSlug === v.slug);
    if (r) await prisma.pricingRule.upsert({ where: { vehicleId: row.id }, update: {}, create: { vehicleId: row.id, ratePerKm: r.ratePerKm, minKmPerDay: r.minKmPerDay, driverAllowancePerDay: r.driverAllowancePerDay, nightChargePerNight: r.nightChargePerNight, isDemo: r.demo } });
  }
  for (const [i, c] of seed.eventCategories.entries()) await prisma.eventCategory.upsert({ where: { slug: c.slug }, update: {}, create: { slug: c.slug, name: c.name, summary: c.summary, services: c.services, sort: i, ...img(c.image) } });
  for (const [i, t] of seed.eventTiers.entries()) await prisma.eventTier.upsert({ where: { slug: t.slug }, update: {}, create: { slug: t.slug, name: t.name, summary: t.summary, inclusions: t.inclusions, startingPrice: t.startingPrice?.amount ?? null, sort: i } });
  for (const [i, m] of seed.cateringMenus.entries()) await prisma.cateringMenu.upsert({ where: { slug: m.slug }, update: {}, create: { slug: m.slug, name: m.name, description: m.description, diet: m.diet, sampleDishes: m.sampleDishes, pricePerPerson: m.pricePerPerson?.amount ?? null, isSample: m.sample, sort: i, ...img(m.image) } });
  if ((await prisma.decoration.count()) === 0) for (const [i, d] of seed.decorations.entries()) await prisma.decoration.create({ data: { title: d.title, category: d.category, sort: i, ...img(d.image) } });
  if ((await prisma.testimonial.count()) === 0) for (const [i, t] of seed.testimonials.entries()) await prisma.testimonial.create({ data: { quote: t.quote, name: t.name, context: t.context, isDemo: t.demo, sort: i } });
  if ((await prisma.faq.count()) === 0) for (const [i, f] of seed.faqs.entries()) await prisma.faq.create({ data: { question: f.q, answer: f.a, sort: i } });
  const templates = [
    ["tpl_ack", "Enquiry received", "Hello {name}, thank you for contacting Happiness Projects. We have received your enquiry {ref} and will call you shortly to discuss details. This is not yet a confirmed booking."],
    ["tpl_quote", "Quotation follow-up", "Hello {name}, we have shared the quotation for {ref}. Please let us know if you would like any changes. We confirm the booking once the advance is received."],
    ["tpl_adv", "Advance reminder", "Hello {name}, a gentle reminder about the advance for {ref}. You can pay directly to us by cash, UPI or bank transfer, and we will send a receipt."],
    ["tpl_trip", "Trip details", "Hello {name}, your trip {ref} is arranged. Your driver will contact you before pickup. Safe travels!"],
  ];
  for (const [id, name, body] of templates) {
    await prisma.messageTemplate.upsert({ where: { name }, create: { id, name, body }, update: {} });
  }
  for (const [i, exp] of HERO_EXPERIENCES.entries()) {
    await prisma.heroExperience.upsert({
      where: { slug: exp.id },
      update: {},
      create: {
        slug: exp.id,
        title: exp.title,
        eyebrow: exp.eyebrow,
        headlineStart: exp.headlineStart,
        headlineItalic: exp.headlineItalic,
        description: exp.description,
        primaryLabel: exp.primaryCta.label,
        primaryHref: exp.primaryCta.href,
        secondaryLabel: exp.secondaryCta.label,
        secondaryHref: exp.secondaryCta.href,
        destinationSlug: exp.destinationSlug,
        accentColor: exp.accentColor,
        glowTint: exp.glowTint,
        imageSrc: exp.image.src,
        imageAlt: exp.image.alt,
        sort: i,
        active: true,
      },
    });
  }
  console.log("seeded:", await prisma.tourPackage.count(), "packages,", await prisma.vehicle.count(), "vehicles,", await prisma.destination.count(), "destinations");
}
main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
