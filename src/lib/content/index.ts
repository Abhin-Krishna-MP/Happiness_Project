/**
 * Content service — the ONLY way pages read business content.
 *
 * Phase 1 uses the in-repo demo seed. Phase 5 replaces `seedSource` with a
 * Prisma-backed source implementing the same interface; pages are untouched.
 * Admin writes will call `revalidateTag(CONTENT_TAG)` so the site updates
 * immediately after a successful save.
 */
import "server-only";
import * as seed from "./seed";
import type {
  BusinessSettings, CateringMenu, DecorationItem, Destination, EventCategory, EventPackageTier,
  Faq, PricingRule, Testimonial, TourPackage, Vehicle,
} from "./types";


export interface ContentSource {
  getSettings(): Promise<BusinessSettings>;
  listDestinations(scope?: Destination["scope"]): Promise<Destination[]>;
  getDestination(slug: string): Promise<Destination | null>;
  listPackages(opts?: { featured?: boolean }): Promise<TourPackage[]>;
  getPackage(slug: string): Promise<TourPackage | null>;
  listVehicles(): Promise<Vehicle[]>;
  getVehicle(slug: string): Promise<Vehicle | null>;
  listEventCategories(): Promise<EventCategory[]>;
  listEventTiers(): Promise<EventPackageTier[]>;
  listCateringMenus(): Promise<CateringMenu[]>;
  listTestimonials(): Promise<Testimonial[]>;
  listFaqs(): Promise<Faq[]>;
  listPricingRules(): Promise<PricingRule[]>;
  listDecorations(): Promise<DecorationItem[]>;
}

const seedSource: ContentSource = {
  async getSettings() { return seed.settings; },
  async listDestinations(scope) { return scope ? seed.destinations.filter((d) => d.scope === scope) : seed.destinations; },
  async getDestination(slug) { return seed.destinations.find((d) => d.slug === slug) ?? null; },
  async listPackages(opts) {
    const live = seed.packages.filter((p) => p.status === "published");
    return opts?.featured ? live.filter((p) => p.featured) : live;
  },
  async getPackage(slug) { return seed.packages.find((p) => p.slug === slug && p.status === "published") ?? null; },
  async listVehicles() { return seed.vehicles.filter((v) => v.status !== "archived").sort((a, b) => a.seats - b.seats); },
  async getVehicle(slug) { return seed.vehicles.find((v) => v.slug === slug && v.status !== "archived") ?? null; },
  async listEventCategories() { return seed.eventCategories; },
  async listEventTiers() { return seed.eventTiers; },
  async listCateringMenus() { return seed.cateringMenus; },
  async listTestimonials() { return seed.testimonials; },
  async listFaqs() { return seed.faqs; },
  async listPricingRules() { return seed.pricingRules; },
  async listDecorations() { return seed.decorations; },
};

import { dbSource, CONTENT_TAG as TAG } from "./db-source";
export const CONTENT_TAG = TAG;

/**
 * Production source of truth is MongoDB. Without DATABASE_URL (quick local preview only) the demo seed is used,
 * and admin edits obviously cannot apply. Set REQUIRE_DATABASE=1 in production to fail loudly instead.
 */
function pick(): ContentSource {
  if (process.env.DATABASE_URL) return dbSource;
  if (process.env.REQUIRE_DATABASE === "1") throw new Error("DATABASE_URL is required (REQUIRE_DATABASE=1)");
  return seedSource;
}
export const content: ContentSource = new Proxy({} as ContentSource, { get: (_t, k) => (pick() as never)[k] });
export type * from "./types";
