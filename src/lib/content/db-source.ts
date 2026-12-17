import "server-only";
import { unstable_cache } from "next/cache";
import { db, nullOrMissing } from "@/server/db";
import type { ContentSource } from "./index";
import type { MediaAsset, Money, Tone } from "./types";

export const CONTENT_TAG = "public-content";

type ImgRow = { imageSrc: string | null; imageAlt: string; imageTone: string; imageCreditName: string | null; imageCreditUrl: string | null; imageRepresentative: boolean };
const img = (r: ImgRow): MediaAsset => ({ src: r.imageSrc, alt: r.imageAlt, tone: r.imageTone as Tone, representative: r.imageRepresentative || undefined, credit: r.imageCreditName && r.imageCreditUrl ? { name: r.imageCreditName, url: r.imageCreditUrl } : undefined });
const money = (amount: number | null, illustrative: boolean): Money | null => (amount == null ? null : { amount, currency: "INR", illustrative });

/** Every read is cached under CONTENT_TAG; admin writes call revalidateTag(CONTENT_TAG) after the DB commit. */
const cached = <T>(key: string, fn: () => Promise<T>) => unstable_cache(fn, ["content", key], { tags: [CONTENT_TAG], revalidate: 3600 });

const live = nullOrMissing("deletedAt");

const loadDestinations = cached("destinations", async () =>
  (await db().destination.findMany({ where: live, orderBy: { sort: "asc" } })).map((d) => ({
    slug: d.slug, name: d.name, scope: d.scope as "kerala" | "india", state: d.state, summary: d.summary, geo: { lat: d.lat, lng: d.lng }, approxKmFromThrissur: d.approxKm, image: img(d),
  })));

const loadPackages = cached("packages", async () =>
  (await db().tourPackage.findMany({ where: { ...live, status: "PUBLISHED" }, orderBy: { sort: "asc" }, include: { destinations: { orderBy: { position: "asc" }, include: { destination: { select: { slug: true } } } }, itinerary: { orderBy: { day: "asc" } } } })).map((p) => ({
    slug: p.slug, title: p.title, locationLabel: p.locationLabel, destinationSlugs: p.destinations.map((x) => x.destination.slug), days: p.days, nights: p.nights,
    categories: p.categories as never, highlights: p.highlights, overview: p.overview, itinerary: p.itinerary.map((d) => ({ day: d.day, title: d.title, description: d.description })),
    inclusions: p.inclusions, exclusions: p.exclusions, startingPrice: money(p.startingPrice, p.priceIsIllustrative), featured: p.featured, image: img(p), status: "published" as const,
  })));

const loadVehicles = cached("vehicles", async () =>
  (await db().vehicle.findMany({ where: { ...live, status: { not: "ARCHIVED" } }, orderBy: { seats: "asc" } })).map((v) => ({
    slug: v.slug, name: v.name, category: v.category as never, seats: v.seats, luggage: v.luggage, airConditioned: v.airConditioned, amenities: v.amenities, suitableFor: v.suitableFor,
    summary: v.summary, image: img(v), startingPrice: money(v.startingPrice, true), status: v.status === "MAINTENANCE" ? ("maintenance" as const) : ("active" as const),
  })));

const loadSettings = cached("settings", async () => {
  const s = await db().businessSettings.findUniqueOrThrow({ where: { id: "main" } });
  const social: { instagram?: string; facebook?: string; youtube?: string } = {};
  if (s.instagramUrl) social.instagram = s.instagramUrl;
  if (s.facebookUrl) social.facebook = s.facebookUrl;
  if (s.youtubeUrl) social.youtube = s.youtubeUrl;
  return {
    name: s.name,
    tagline: s.tagline,
    phoneDisplay: s.phoneDisplay,
    phoneE164: s.phoneE164,
    whatsappE164: s.whatsappE164,
    email: s.email,
    city: s.city,
    region: s.region,
    country: s.country,
    streetAddress: s.streetAddress,
    geo: { lat: s.lat, lng: s.lng },
    social,
  };
});
const loadEvents = cached("event-categories", async () => (await db().eventCategory.findMany({ where: live, orderBy: { sort: "asc" } })).map((c) => ({ slug: c.slug, name: c.name, summary: c.summary, services: c.services, image: img(c) })));
const loadTiers = cached("event-tiers", async () => (await db().eventTier.findMany({ orderBy: { sort: "asc" } })).map((t) => ({ slug: t.slug, name: t.name, summary: t.summary, inclusions: t.inclusions, startingPrice: money(t.startingPrice, true) })));
const loadMenus = cached("catering", async () => (await db().cateringMenu.findMany({ where: live, orderBy: { sort: "asc" } })).map((m) => ({ slug: m.slug, name: m.name, description: m.description, diet: m.diet as never, sampleDishes: m.sampleDishes, pricePerPerson: money(m.pricePerPerson, m.isSample), image: img(m), sample: m.isSample })));
const loadReviews = cached("testimonials", async () => (await db().testimonial.findMany({ where: { published: true }, orderBy: { sort: "asc" } })).map((t) => ({ quote: t.quote, name: t.name, context: t.context, demo: t.isDemo })));
const loadFaqs = cached("faqs", async () => (await db().faq.findMany({ orderBy: { sort: "asc" } })).map((f) => ({ q: f.question, a: f.answer })));
const loadDecorations = cached("decorations", async () => (await db().decoration.findMany({ where: live, orderBy: { sort: "asc" } })).map((d) => ({ id: d.id, title: d.title, category: d.category, image: img(d) })));
const loadRules = cached("pricing-rules", async () => (await db().pricingRule.findMany({ include: { vehicle: { select: { slug: true } } } })).map((r) => ({ vehicleSlug: r.vehicle.slug, ratePerKm: r.ratePerKm, minKmPerDay: r.minKmPerDay, driverAllowancePerDay: r.driverAllowancePerDay, nightChargePerNight: r.nightChargePerNight, demo: r.isDemo })));

export const dbSource: ContentSource = {
  getSettings: () => loadSettings(),
  async listDestinations(scope) { const all = await loadDestinations(); return scope ? all.filter((d) => d.scope === scope) : all; },
  async getDestination(slug) { return (await loadDestinations()).find((d) => d.slug === slug) ?? null; },
  async listPackages(opts) { const all = await loadPackages(); return opts?.featured ? all.filter((p) => p.featured) : all; },
  async getPackage(slug) { return (await loadPackages()).find((p) => p.slug === slug) ?? null; },
  listVehicles: () => loadVehicles(),
  async getVehicle(slug) { return (await loadVehicles()).find((v) => v.slug === slug) ?? null; },
  listEventCategories: () => loadEvents(),
  listEventTiers: () => loadTiers(),
  listCateringMenus: () => loadMenus(),
  listTestimonials: () => loadReviews(),
  listFaqs: () => loadFaqs(),
  listPricingRules: () => loadRules(),
  listDecorations: () => loadDecorations(),
};
