export const chapters = [
  { id: "opening", label: "Opening", stop: 0 },
  { id: "tours", label: "Tours", stop: 0.3 },
  { id: "vehicles", label: "Vehicles", stop: 0.56 },
  { id: "events", label: "Events", stop: 0.84 },
  { id: "closing", label: "Closing", stop: 1 },
] as const;

export type Chapter = (typeof chapters)[number]["id"];
export type Service = "tours" | "vehicles" | "events";

export const fallbacks: Record<Chapter, string> = {
  opening: "/story/studio.webp",
  tours: "/landing/kerala-munnar.jpg",
  vehicles: "/landing/kerala-private-transfers.jpg",
  events: "/landing/kerala-event-backwater.jpg",
  closing: "/story/portrait.webp",
};

export const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function ease(start: number, end: number, value: number) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

export function segment(progress: number) {
  if (progress < 0.17) return 0;
  if (progress < 0.43) return 1;
  if (progress < 0.7) return 2;
  if (progress < 0.955) return 3;
  return 4;
}

export const copy = [
  {
    id: "opening",
    label: "Kerala tours · Vehicle booking · Event management",
    lines: ["Beyond", "the journey."],
    description: "Extraordinary journeys. Effortless travel. Unforgettable celebrations.",
    action: "Explore Experiences",
  },
  {
    id: "tours",
    label: "Tour packages",
    lines: ["Go where life", "feels different."],
    description: "From the tea hills to the backwaters.",
    action: "Explore Tours",
  },
  {
    id: "vehicles",
    label: "Vehicle booking",
    lines: ["Travel", "beautifully."],
    description: "Find the right ride for your route and group.",
    action: "Find a Vehicle",
  },
  {
    id: "events",
    label: "Event management",
    lines: ["Moments", "made timeless."],
    description: "Weddings, celebrations and corporate events in Kerala.",
    action: "Plan an Event",
  },
  {
    id: "closing",
    label: "Happiness Projects",
    lines: ["Make room for", "beautiful moments."],
    description: "",
    action: "Get in Touch",
  },
] as const;
