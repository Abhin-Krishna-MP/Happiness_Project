import { media } from "./media";
import type { MediaAsset } from "./types";

export interface HeroExperienceConfig {
  id: string;
  slug: string;
  title: string;
  eyebrow: string;
  headlineStart: string;
  headlineItalic: string;
  description: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string; action?: "event-enquiry" | "link" };
  destinationSlug: "alleppey" | "munnar" | "varkala" | "kochi" | "athirappilly" | "kumarakom";
  accentColor: string;
  glowTint: string;
  image: MediaAsset;
  thumbnail: MediaAsset;
}

export const HERO_EXPERIENCES: HeroExperienceConfig[] = [
  {
    id: "backwaters",
    slug: "alleppey",
    title: "Backwater Voyages",
    eyebrow: "Kerala • Luxury Tours & Bespoke Events",
    headlineStart: "Crafting Happiness",
    headlineItalic: "Across Kerala.",
    description:
      "Bespoke Travel, Private Voyages & Extraordinary Destination Celebrations. Immersive backwater cruises, misty hill retreats, and tailored hospitality across God's Own Country.",
    primaryCta: { label: "Explore Journeys", href: "/packages" },
    secondaryCta: { label: "Plan an Event", href: "/events", action: "event-enquiry" },
    destinationSlug: "alleppey",
    accentColor: "#FF7155",
    glowTint: "rgba(22, 124, 117, 0.34)",
    image: media.heroBackwaters,
    thumbnail: media.alleppey,
  },
  {
    id: "hills",
    slug: "munnar",
    title: "Hill Retreats",
    eyebrow: "High Ranges • Tea Estates & Cloud Peaks",
    headlineStart: "Misty Mornings in",
    headlineItalic: "the High Ranges.",
    description:
      "Wake above rolling tea carpets in Munnar, rainforest trails in Wayanad, and spice-scented breezes along Periyar — driven smoothly in private comfort.",
    primaryCta: { label: "View Hill Packages", href: "/packages?destination=munnar" },
    secondaryCta: { label: "Build Custom Route", href: "/plan" },
    destinationSlug: "munnar",
    accentColor: "#D6B77A",
    glowTint: "rgba(9, 44, 37, 0.45)",
    image: media.heroMunnar,
    thumbnail: media.munnar,
  },
  {
    id: "coast",
    slug: "varkala",
    title: "Coastal Escapes",
    eyebrow: "Arabian Sea • Laterite Cliffs & Sunsets",
    headlineStart: "Golden Horizons by",
    headlineItalic: "the Arabian Sea.",
    description:
      "Dramatic red cliffs at Varkala, quiet palm beaches, and unhurried seaside stays seamlessly linked with backwater and heritage stops.",
    primaryCta: { label: "Discover Coast", href: "/destinations/varkala" },
    secondaryCta: { label: "Explore Packages", href: "/packages" },
    destinationSlug: "varkala",
    accentColor: "#FF7155",
    glowTint: "rgba(255, 113, 85, 0.25)",
    image: media.heroCoast,
    thumbnail: media.varkala,
  },
  {
    id: "celebrations",
    slug: "kumarakom",
    title: "Destination Celebrations",
    eyebrow: "Events & Hospitality • One Dedicated Team",
    headlineStart: "Celebrations Styled",
    headlineItalic: "with Grace.",
    description:
      "From backwater mandapams and floral stages to traditional Kerala Sadya and coordinated guest transport — every detail handled with calm precision.",
    primaryCta: { label: "Design Your Event", href: "/events#configurator" },
    secondaryCta: { label: "Plan an Event", href: "/events", action: "event-enquiry" },
    destinationSlug: "kumarakom",
    accentColor: "#D6B77A",
    glowTint: "rgba(214, 183, 122, 0.28)",
    image: media.eventBackwater,
    thumbnail: media.heroGalas,
  },
  {
    id: "transfers",
    slug: "athirappilly",
    title: "Private Transfers",
    eyebrow: "Chauffeur Fleet • Thrissur to Everywhere",
    headlineStart: "Every Mile Driven",
    headlineItalic: "in Quiet Comfort.",
    description:
      "12, 17, and 26-seater Travellers, Force Urbania, Toyota Innova, sedans, and 49-seater coaches — matched to your group size with experienced drivers.",
    primaryCta: { label: "Explore Our Fleet", href: "/fleet" },
    secondaryCta: { label: "Estimate Trip Cost", href: "/#estimator" },
    destinationSlug: "athirappilly",
    accentColor: "#167C75",
    glowTint: "rgba(22, 124, 117, 0.36)",
    image: media.heroTransfers,
    thumbnail: media.heroTransfers,
  },
  {
    id: "cultural",
    slug: "kochi",
    title: "Cultural Experiences",
    eyebrow: "Heritage & Art • Living Traditions",
    headlineStart: "Timeless Heritage,",
    headlineItalic: "Lived Slow.",
    description:
      "Sunset walks past Fort Kochi's Chinese fishing nets, temple festivals in Thrissur, spice trails, and private Kathakali evenings woven into your journey.",
    primaryCta: { label: "Explore Heritage", href: "/destinations/kochi" },
    secondaryCta: { label: "Plan Custom Trip", href: "/plan" },
    destinationSlug: "kochi",
    accentColor: "#D6B77A",
    glowTint: "rgba(214, 183, 122, 0.22)",
    image: media.heroCultural,
    thumbnail: media.heroKochi,
  },
];

export interface DestinationEditorial {
  category: "Hills" | "Backwaters" | "Coast" | "Waterfalls & Wildlife" | "Heritage" | "Across India";
  bestSeason: string;
  recommendedDuration: string;
  thingsToDo: string[];
  experiences: string[];
  nearbySlugs: string[];
  gallery: MediaAsset[];
}

export const DESTINATION_EDITORIAL: Record<string, DestinationEditorial> = {
  munnar: {
    category: "Hills",
    bestSeason: "September to March for crisp misty mornings; June to August for monsoon greenery.",
    recommendedDuration: "2–3 Nights",
    thingsToDo: ["Walk through high-altitude tea estates", "Sunrise viewpoints around Top Station", "Eravikulam national park habitats", "Mattupetty & Kundala lakeside stops"],
    experiences: ["Tea Plantation Walks", "Misty Viewpoints", "Waterfall Stops", "Honeymoon Stays"],
    nearbySlugs: ["thekkady", "athirappilly", "kochi"],
    gallery: [media.munnar, media.heroMunnar, media.wayanadHills],
  },
  alleppey: {
    category: "Backwaters",
    bestSeason: "October to March for pleasant canal breezes; monsoon stays offer quiet emerald landscapes.",
    recommendedDuration: "1–2 Nights",
    thingsToDo: ["Day cruise or overnight traditional kettuvallam", "Shikara rides through narrow village canals", "Fresh Kerala backwater lunch onboard", "Sunset along Punnamada lake"],
    experiences: ["Private Houseboats", "Village Canals", "Sunset Cruises"],
    nearbySlugs: ["kumarakom", "kochi", "varkala"],
    gallery: [media.alleppey, media.backwaters2, media.heroBackwaters],
  },
  varkala: {
    category: "Coast",
    bestSeason: "October to March for calm Arabian Sea evenings and clear cliff sunsets.",
    recommendedDuration: "2 Nights",
    thingsToDo: ["Evening walk along North Cliff laterite promenade", "Unwind by Papanasam & quieter southern coves", "Kappil backwater-meets-sea spit drive", "Cliffside seafood and artisan cafés"],
    experiences: ["Cliffside Sunsets", "Beachfront Stays", "Coastal Celebrations"],
    nearbySlugs: ["alleppey", "kumarakom"],
    gallery: [media.varkala, media.heroCoast, media.eventBeach],
  },
  wayanad: {
    category: "Hills",
    bestSeason: "October to May for mountain views and trails; July to September for lush waterfalls.",
    recommendedDuration: "2–3 Nights",
    thingsToDo: ["Banasura Sagar dam & hill views", "Ancient Edakkal caves walk", "Soochipara & Meenmutty waterfall trails", "Kuruvadweep bamboo river islands"],
    experiences: ["Forest Trails", "Waterfalls", "Group Retreats"],
    nearbySlugs: ["athirappilly", "kochi"],
    gallery: [media.wayanad, media.wayanadHills, media.athirappilly],
  },
  thekkady: {
    category: "Waterfalls & Wildlife",
    bestSeason: "September to April for Periyar lake safaris and comfortable forest weather.",
    recommendedDuration: "1–2 Nights",
    thingsToDo: ["Morning Periyar lake boat excursion", "Guided aromatic spice plantation tour", "Evening Kathakali or Kalaripayattu cultural show", "Drive through cardamom hills"],
    experiences: ["Wildlife & Lakes", "Spice Gardens", "Cultural Evenings"],
    nearbySlugs: ["munnar", "kumarakom", "alleppey"],
    gallery: [media.thekkady, media.kathakali, media.munnar],
  },
  kochi: {
    category: "Heritage",
    bestSeason: "Year-round destination; peak festive cultural atmosphere between October and March.",
    recommendedDuration: "1–2 Nights",
    thingsToDo: ["Fort Kochi Chinese fishing nets at sunset", "Jew Town & Mattancherry heritage walk", "Art galleries, spice warehouses & cafés", "Harbour boat cruise"],
    experiences: ["Heritage Walks", "Harbour Sunsets", "Airport Gateways"],
    nearbySlugs: ["athirappilly", "alleppey", "kumarakom"],
    gallery: [media.kochi, media.heroKochi, media.heroCultural],
  },
  kumarakom: {
    category: "Backwaters",
    bestSeason: "November to February for migratory birds at Kumarakom sanctuary and serene Vembanad evenings.",
    recommendedDuration: "1–2 Nights",
    thingsToDo: ["Kumarakom bird sanctuary morning trail", "Vembanad lakeside resort relaxation", "Country boat paddling through toddy-tapping canals", "Backwater celebration pavilion evenings"],
    experiences: ["Lakeside Resorts", "Bird Sanctuary", "Backwater Weddings"],
    nearbySlugs: ["alleppey", "kochi", "thekkady"],
    gallery: [media.backwaters2, media.eventBackwater, media.alleppey],
  },
  athirappilly: {
    category: "Waterfalls & Wildlife",
    bestSeason: "June to January when cascades run full and Sholayar forests stay lush.",
    recommendedDuration: "Day Trip or 1 Night",
    thingsToDo: ["Athirappilly & Vazhachal waterfall viewpoints", "Scenic drive along the Chalakudy rainforest corridor", "Combine easily as a scenic stop between Thrissur and Munnar or Kochi"],
    experiences: ["Rainforest Cascades", "Scenic Drives", "Day Excursions"],
    nearbySlugs: ["kochi", "munnar", "wayanad"],
    gallery: [media.athirappilly, media.wayanad, media.heroTransfers],
  },
  goa: {
    category: "Across India",
    bestSeason: "November to February for coastal sunshine; monsoon for quiet heritage greenery.",
    recommendedDuration: "3–4 Nights",
    thingsToDo: ["Old Goa Basilica & Latin Quarter Fontainhas", "North Goa forts and vibrant coves", "Peaceful South Goa beaches"],
    experiences: ["Coastal Holidays", "Group Trips", "Heritage"],
    nearbySlugs: ["hampi"],
    gallery: [media.goa],
  },
  rajasthan: {
    category: "Across India",
    bestSeason: "October to March for pleasant desert days.",
    recommendedDuration: "5–7 Nights",
    thingsToDo: ["Udaipur lakes & palace architecture", "Jaipur forts and bazaars", "Jodhpur blue city ramparts"],
    experiences: ["Palaces & Forts", "Family Circuits"],
    nearbySlugs: [],
    gallery: [media.rajasthan],
  },
  hampi: {
    category: "Across India",
    bestSeason: "October to February for boulder-trail sightseeing.",
    recommendedDuration: "2–3 Nights",
    thingsToDo: ["Vittala temple stone chariot", "Tungabhadra coracle crossing", "Sunset atop Matanga Hill"],
    experiences: ["UNESCO Ruins", "Photography"],
    nearbySlugs: ["goa"],
    gallery: [media.hampi],
  },
};

export interface JournalEntry {
  slug: string;
  title: string;
  category: string;
  readTime: string;
  excerpt: string;
  image: MediaAsset;
  destinationSlug?: string;
  highlights: string[];
}

export const JOURNAL_ENTRIES: JournalEntry[] = [
  {
    slug: "planning-an-unhurried-kerala-circuit",
    title: "How to Pace an Unhurried Kerala Circuit from Thrissur",
    category: "Travel Craft",
    readTime: "4 min guide",
    excerpt: "Why leaving space between hill climbs, forest mornings, and canal evenings turns a checklist into a memorable holiday.",
    image: media.heroBackwaters,
    destinationSlug: "alleppey",
    highlights: ["Combine Munnar with Thekkady before dropping down to Vembanad", "Keep drive legs realistic around ghat roads", "Choose houseboats or lakeside stays based on your group pace"],
  },
  {
    slug: "monsoon-waterfalls-and-tea-trails",
    title: "Waterfalls & Misty Tea Estates: Kerala Beyond the Dry Season",
    category: "Seasonal Notes",
    readTime: "3 min guide",
    excerpt: "From Athirappilly's thunderous cascades to Wayanad's rain-washed canopies, discover why green season holds quiet charm.",
    image: media.athirappilly,
    destinationSlug: "athirappilly",
    highlights: ["Athirappilly & Vazhachal along the rainforest corridor", "Cooler afternoon mist across Munnar estates", "Thoughtful driver scheduling for mountain fog"],
  },
  {
    slug: "kerala-weddings-one-team-end-to-end",
    title: "Coordinating Décor, Sadya & Guest Transport Under One Roof",
    category: "Celebrations",
    readTime: "5 min guide",
    excerpt: "When the stage florals, banana-leaf sadya timing, and wedding guest shuttles speak the same schedule, hosts can actually celebrate.",
    image: media.eventBackwater,
    highlights: ["Synchronized arrivals using Travellers, Urbania & coaches", "Traditional Kerala Sadya alongside custom reception spreads", "Floral and lighting themes tailored to your venue"],
  },
  {
    slug: "choosing-the-right-vehicle-for-ghat-roads",
    title: "Choosing Between an Innova, Urbania, and 17-Seater Traveller",
    category: "Fleet Notes",
    readTime: "3 min guide",
    excerpt: "Matching passenger comfort, luggage volume, and hill-climb agility for family holidays, corporate retreats, and wedding guests.",
    image: media.heroTransfers,
    highlights: ["Account for luggage plus strollers or wedding attire", "Up to 7 seats in Innova vs 13–26 in Traveller/Urbania", "Multi-vehicle pairing for groups over 49 passengers"],
  },
];

export interface EventConfiguratorOption {
  id: string;
  label: string;
  description: string;
  image: MediaAsset;
}

export const EVENT_VENUE_STYLES: EventConfiguratorOption[] = [
  { id: "backwater-lawn", label: "Backwater Pavilion", description: "Calm palm-fringed lagoon setting with gentle twilight reflections.", image: media.eventBackwater },
  { id: "cliff-beach", label: "Coastal Cliff & Beach", description: "Open ocean breeze along Kerala's red cliffs and golden sands.", image: media.eventBeach },
  { id: "grand-hall", label: "Grand Heritage Ballroom", description: "Chandelier-lit indoor stage with dramatic floral framing.", image: media.heroGalas },
  { id: "garden-canopy", label: "Garden Floral Canopy", description: "Soft draped linen beneath tropical palms and candlelight.", image: media.weddingStage },
];

export const EVENT_COLOR_PALETTES = [
  { id: "ivory-gold", name: "Ivory & Champagne Gold", swatches: ["#F7F1E7", "#D6B77A", "#092C25"] },
  { id: "coral-jasmine", name: "Sunset Coral & Jasmine", swatches: ["#FF7155", "#FCF9F4", "#167C75"] },
  { id: "kasavu-emerald", name: "Traditional Kasavu & Emerald", swatches: ["#E6CFA0", "#092C25", "#9E7E44"] },
  { id: "blush-pearl", name: "Soft Rose & Warm Pearl", swatches: ["#F4C4BA", "#EDE5D7", "#4A5E58"] },
] as const;

export const EVENT_DECOR_THEMES = [
  "Floral Mandap & Archway",
  "Traditional Kerala Brass & Kasavu",
  "Minimalist Draped Canopy",
  "Twilight Candlelit Reception",
] as const;

export const EVENT_LIGHTING_STYLES = [
  "Warm Amber & Brass Lamps",
  "Fairy Canopy String Lights",
  "Soft Chandelier & Spotlights",
  "Natural Golden Hour",
] as const;
