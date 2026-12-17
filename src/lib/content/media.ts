import type { MediaAsset, Tone } from "./types";

const u = (id: string) => `https://images.unsplash.com/${id}`;

function photo(id: string, alt: string, tone: Tone, name: string, page: string, representative = false): MediaAsset {
  return { src: u(id), alt, tone, credit: { name, url: page }, representative };
}

function local(src: string, alt: string, tone: Tone, representative = false): MediaAsset {
  return { src, alt, tone, representative };
}

export const media = {
  varkala: photo("photo-1697193374263-8aeb5488dabe", "Red laterite cliffs and palms above the Arabian Sea at Varkala", "sunset", "Faraz Ghori", "https://unsplash.com/photos/Un0s8OmOEr0"),
  munnar: photo("photo-1742106856764-148b748b4d3c", "Rolling tea plantations covering the hills of Munnar", "emerald", "Rohit Dey", "https://unsplash.com/photos/_kl9kThh4Ms"),
  alleppey: photo("photo-1593693411515-c20261bcad6e", "A traditional houseboat on the Alappuzha backwaters", "lagoon", "Abhishek Prasad", "https://unsplash.com/photos/ii0oWs5abCo"),
  backwaters2: photo("photo-1593417033942-bcdf26b74700", "Palm-lined Kerala backwaters at golden hour", "lagoon", "Kunal Kalra", "https://unsplash.com/s/photos/alleppey"),
  wayanad: photo("photo-1651298219452-d3f2c84561b3", "A waterfall in a green valley in Wayanad", "emerald", "Sm76 .s", "https://unsplash.com/photos/WqacnfOCzkU"),
  wayanadHills: photo("photo-1602590745208-870366224847", "Misty Western Ghats hills in Wayanad", "emerald", "Emmanual Thomas", "https://unsplash.com/s/photos/wayanad"),
  thekkady: photo("photo-1716404985743-8c0e007cb358", "Still water surrounded by dense forest at Thekkady", "emerald", "Rishi Sreekar", "https://unsplash.com/photos/7OjZUOyO_FI"),
  kochi: photo("photo-1645680149311-5a00ae5a2b2a", "Chinese fishing nets on the water near Kochi", "gold", "Avin CP", "https://unsplash.com/photos/YEYVu0d5yA0"),
  athirappilly: local("/landing/kerala-athirappilly.jpg", "Athirappilly waterfalls cascading through emerald rainforest in Kerala", "emerald"),
  goa: photo("photo-1614082242765-7c98ca0f3df3", "Beach huts and palms on a Goa beach", "sunset", "Sumit Sourav", "https://unsplash.com/photos/eSRtxPd9q1c"),
  rajasthan: photo("photo-1662032557730-cd19c3c1cfcb", "The City Palace of Udaipur, Rajasthan", "gold", "Naman Pandey", "https://unsplash.com/photos/bHeGL7qbR7A"),
  hampi: photo("photo-1764426383343-bd8d49069b6b", "The stone chariot at Hampi, Karnataka", "gold", "Lens Fables", "https://unsplash.com/photos/yg8Bqewed6Q"),
  kathakali: photo("photo-1741387793505-b4383d221324", "A Kathakali performer in traditional costume and make-up", "coral", "Daniel Pell", "https://unsplash.com/photos/ci8b6SgHizU"),

  weddingStage: photo("photo-1587271407850-8d438ca9fdf2", "A wedding ceremony beneath a floral canopy", "coral", "Amish Thakkar", "https://unsplash.com/photos/BEdxXAiRfRM"),
  floralArch: photo("photo-1670529776180-60e4132ab90c", "A white floral wedding archway with gold chairs", "gold", "Soulseeker", "https://unsplash.com/photos/aRQrz0fclB8"),
  reception: photo("photo-1772127822525-7eda37383b9f", "An outdoor reception beneath a draped canopy", "gold", "Vidit Goswami", "https://unsplash.com/s/photos/decoration-wedding"),
  birthday: photo("photo-1741969494307-55394e3e4071", "A birthday celebration decorated with balloons", "coral", "Onkar Singh", "https://unsplash.com/photos/D31ZvQgI9z8"),
  sadya: local("/landing/kerala-sadya.jpg", "Traditional Kerala Sadya served on a banana leaf with brass nilavilakku", "emerald"),

  traveller: photo("photo-1535655685871-dc8158ff167e", "A white passenger minibus (representative photo)", "navy", "Fachy Marín", "https://unsplash.com/photos/p_ILi6tlMwM", true),
  bus: photo("photo-1544620347-c4fd4a3d5957", "A tourist coach on an open road (representative photo)", "navy", "Juan Encalada", "https://unsplash.com/photos/6mcVaoGNz1w", true),
  muv: photo("photo-1761048167322-7db1321b796d", "A white SUV on a mountain road (representative photo)", "navy", "Rama Krushna Behera", "https://unsplash.com/photos/Bw_GF24BGyU", true),

  heroBackwaters: local("/landing/kerala-backwaters.png", "Kerala backwaters at golden hour with houseboat, celebrations pavilion, and tourist coach", "emerald"),
  heroMunnar: local("/landing/kerala-munnar.jpg", "Emerald tea gardens across the Munnar highlands", "emerald"),
  heroCoast: local("/landing/kerala-coast.jpg", "Dramatic laterite cliffs and waves along Varkala coast", "sunset"),
  heroGalas: local("/landing/kerala-galas.jpg", "Warm golden chandelier wedding stage and candlelit aisle", "gold"),
  heroTransfers: local("/landing/kerala-private-transfers.jpg", "White luxury tourist van driving through misty Kerala tea plantations (representative scene)", "emerald", true),
  heroCultural: local("/landing/kerala-cultural.jpg", "Traditional Kerala veranda illuminated with brass oil lamps and Kathakali heritage", "gold"),
  heroKochi: local("/landing/kerala-kochi.jpg", "Chinese fishing nets silhouetted against a Kochi sunset", "gold"),

  vanInterior: local("/landing/kerala-van-interior.jpg", "Executive reclining passenger cabin with panoramic hill views (representative interior)", "navy", true),
  eventBackwater: local("/landing/kerala-event-backwater.jpg", "Stone mandapam draped in ivory and florals overlooking Kerala backwaters (conceptual scene)", "gold", true),
  eventBeach: local("/landing/kerala-event-beach.jpg", "Cliff-top sunset wedding archway overlooking Varkala sea (conceptual scene)", "sunset", true),
} satisfies Record<string, MediaAsset>;

/** Build a responsive Unsplash URL. Local or non-Unsplash URLs are returned untouched. */
export function imageUrl(src: string, width: number, quality = 74) {
  if (!src.startsWith("https://images.unsplash.com/")) return src;
  return `${src}?auto=format&fit=crop&w=${width}&q=${quality}`;
}
