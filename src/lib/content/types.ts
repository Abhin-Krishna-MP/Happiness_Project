/**
 * Domain types for public content.
 * These mirror the Prisma models planned for Phase 5 (Package, Vehicle,
 * Destination, EventCategory, CateringMenu, BusinessSettings, PricingRule…)
 * so pages never need to change when the data source moves to MongoDB.
 */

export type Tone = "emerald" | "sunset" | "lagoon" | "gold" | "navy" | "coral";

export interface MediaAsset {
  /** Absolute URL (Unsplash CDN now, S3/Cloudinary later) or null when no photo exists yet. */
  src: string | null;
  alt: string;
  /** Fallback art direction used while loading / when no photo is available. */
  tone: Tone;
  credit?: { name: string; url: string };
  /** Representative stock photo, not the company's own asset. */
  representative?: boolean;
}

export interface Money {
  amount: number;
  currency: "INR";
  /** true = demonstration figure, not a company quotation. Shown with a label in UI. */
  illustrative: boolean;
}

export interface BusinessSettings {
  name: string;
  tagline: string;
  phoneDisplay: string;
  phoneE164: string;
  whatsappE164: string;
  email: string;
  city: string;
  region: string;
  country: string;
  /** Exact street address — intentionally null until the owner configures it. */
  streetAddress: string | null;
  geo: { lat: number; lng: number };
  social: { instagram?: string; facebook?: string; youtube?: string };
}

export interface Destination {
  slug: string;
  name: string;
  scope: "kerala" | "india";
  state: string;
  summary: string;
  geo: { lat: number; lng: number };
  /** Approximate road distance from Thrissur in km — replaced by Maps Distance Matrix in Phase 3. */
  approxKmFromThrissur: number;
  image: MediaAsset;
}

export type PackageCategory = "kerala" | "india" | "honeymoon" | "family" | "group" | "weekend";

export interface ItineraryDay { day: number; title: string; description: string }

export interface TourPackage {
  slug: string;
  title: string;
  locationLabel: string;
  destinationSlugs: string[];
  days: number;
  nights: number;
  categories: PackageCategory[];
  highlights: string[];
  overview: string;
  itinerary: ItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  startingPrice: Money | null;
  featured: boolean;
  image: MediaAsset;
  status: "published" | "draft" | "archived";
}

export type VehicleCategory = "traveller" | "bus" | "van" | "muv" | "car";

export interface Vehicle {
  slug: string;
  name: string;
  category: VehicleCategory;
  seats: number;
  /** Owner-entered — null until configured (never assumed). */
  luggage: string | null;
  airConditioned: boolean | null;
  amenities: string[];
  suitableFor: string[];
  summary: string;
  image: MediaAsset;
  startingPrice: Money | null;
  status: "active" | "maintenance" | "archived";
}

export interface EventCategory {
  slug: string;
  name: string;
  summary: string;
  services: string[];
  image: MediaAsset;
}

export interface EventPackageTier {
  slug: string;
  name: string;
  summary: string;
  inclusions: string[];
  startingPrice: Money | null;
}

export interface CateringMenu {
  slug: string;
  name: string;
  description: string;
  diet: "veg" | "non-veg" | "mixed";
  sampleDishes: string[];
  pricePerPerson: Money | null;
  image: MediaAsset;
  sample: boolean;
}

export interface Testimonial {
  quote: string;
  name: string;
  context: string;
  /** Demonstration content — must be replaced with real, consented reviews before launch. */
  demo: boolean;
}

export interface Faq { q: string; a: string }

/** Demo pricing rule for the indicative estimator; editable in admin (Phase 6). */
export interface PricingRule {
  vehicleSlug: string;
  ratePerKm: number;
  minKmPerDay: number;
  driverAllowancePerDay: number;
  nightChargePerNight: number;
  demo: boolean;
}

export interface DecorationItem { id: string; title: string; category: string; image: MediaAsset }
