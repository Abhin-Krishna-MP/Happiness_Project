export const places = [
  {
    name: "Munnar",
    slug: "munnar",
    line: "Follow the bends of a tea estate road into the cool air of the Western Ghats.",
    x: -0.24,
    y: 0.15,
  },
  {
    name: "Alleppey",
    slug: "alleppey",
    line: "Drift past coconut groves and waterside homes on a slow cruise through the backwaters.",
    x: 0.02,
    y: -0.05,
  },
  {
    name: "Kochi",
    slug: "kochi",
    line: "Walk the streets of Fort Kochi, then watch the fishing nets rise at sunset.",
    x: 0.29,
    y: 0.115,
  },
];
export const services = [
  {
    name: "Journey",
    action: "Plan a Journey",
    href: "/plan",
    line: "Choose your stops and how long you’d like to stay.",
  },
  {
    name: "Vehicle",
    action: "Book a Vehicle",
    href: "/fleet",
    line: "Find a comfortable ride for your group and route.",
  },
  {
    name: "Event",
    action: "Plan an Event",
    href: "/events#configurator",
    line: "Choose a setting, flowers and a menu for your guests.",
  },
];
export const chapters = ["Discover", "Travel", "Celebrate", "Explore Kerala", "Create", "Remember"];
export type Direction = {
  progress: number;
  x: number;
  y: number;
  rotation: number;
  place: number;
  service: number;
  decorated: boolean;
  reduced: boolean;
};
export function smooth(t: number) {
  const p = Math.min(1, Math.max(0, t));
  return p * p * (3 - 2 * p);
}
// Follow the bend of the ribbon between screens. Keep the camera centered while controls are visible.
export function bend(progress: number) {
  const section = Math.floor(progress);
  if (section >= 5) return 0;
  const crossing = 1 - smooth(Math.abs(progress - section - 0.5) / 0.29);
  return crossing * (section % 2 ? -1 : 1);
}
// One page of scroll advances the camera by one viewport in world units.
export function framing(w: number, h: number, step = 0) {
  const portrait = w / h <= 1.04;
  const x = portrait || step === 0 ? 0.5 : step % 2 ? 0.3 : 0.7;
  const centerY = step === 0 ? 0.5 : portrait ? 0.705 : 0.52;
  const scale = Math.min(((portrait ? 0.94 : 0.56) * w) / 840, (h * (portrait ? 0.455 : 0.76)) / 840);
  return { centerX: w * x, centerY: h * centerY, scale };
}

export const stops = ["home", "discover", "travel", "celebrate", "kerala", "create", "remember"];
export const navigation = ["Start", "Discover", "Travel", "Celebrate", "Kerala", "Plan", "Gallery"];

// Distances along the curve are measured in screen heights. The trailing edge
// leaves first, then the leading edge opens into the next scene around the bend.
export function ribbonSpan(stops: number[], progress: number) {
  const last=stops.length-1;
  const p=Math.max(0,Math.min(progress,last));
  const i=Math.min(Math.floor(p),last-1);
  const t=p-i;
  const start=stops[i], bend=stops[i+1], end=stops[Math.min(i+2,last)];
  const tail=start+(bend-start)*smooth(t/.72);
  const tip=bend+(end-bend)*smooth((t-.28)/.72);
  return {tail,tip};
}
