import { geoMercator } from "d3-geo";
import type { Destination } from "@/lib/content/types";
import geojson from "./kerala-districts.json";

export type Coordinate = [number, number];
type Ring = Coordinate[];
type Polygon = Ring[];
type DistrictGeometry =
  | { type: "Polygon"; coordinates: Polygon }
  | { type: "MultiPolygon"; coordinates: Polygon[] };

export const MAP_HEIGHT = 4.9;
export const MAP_WIDTH = (MAP_HEIGHT * 246) / 202;
export const MAP_TILT = Math.PI / 16;
export const MAP_DEPTH = 0.14;

// Use D3 geoMercator anchored on Kerala's geographic center (immune to GeoJSON ring winding order)
const rawMercator = geoMercator().center([76.32, 10.48]).scale(48).translate([0, 0]);

export function project(lng: number, lat: number): Coordinate {
  const pt = rawMercator([lng, lat]);
  if (!pt) return [0, 0];
  return [pt[0], -pt[1]];
}

export const districts = geojson.features.map(({ properties, geometry }) => {
  const shape = geometry as DistrictGeometry;
  const polygons = shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates;
  return {
    name: properties.name.replace(/ district$/i, ""),
    rawName: properties.name,
    polygons: polygons.map((polygon) =>
      polygon.map((ring) => ring.map(([lng, lat]) => project(lng, lat))),
    ),
  };
});

// Deduplicate shared district borders so internal lines have consistent brightness vs coastline.
const edges = new Map<string, { start: Coordinate; end: Coordinate; count: number }>();
for (const { polygons } of districts) {
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (let index = 1; index < ring.length; index++) {
        const start = ring[index - 1];
        const end = ring[index];
        if (start[0] === end[0] && start[1] === end[1]) continue;
        const key = [start.map((n) => n.toFixed(4)).join(","), end.map((n) => n.toFixed(4)).join(",")].sort().join("/");
        const previous = edges.get(key);
        if (previous) previous.count++;
        else edges.set(key, { start, end, count: 1 });
      }
    }
  }
}

export const boundaries = [...edges.values()];
export const districtPaths = districts.map(({ name, polygons }) => ({
  name,
  path: polygons
    .flat()
    .map((ring) => ring.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(4)} ${y.toFixed(4)}`).join("") + "Z")
    .join(""),
}));

export const PIN_LAYOUT = [
  {
    slug: "wayanad",
    label: "Wayanad • Forest Peaks",
    shortLabel: "Wayanad",
    district: "Wayanad",
    geo: { lat: 11.6854, lng: 76.132 },
    anchor: [66, 17] as const,
    side: "right" as const,
    primary: false,
  },
  {
    slug: "athirappilly",
    label: "Athirappilly • Cascades",
    shortLabel: "Athirappilly",
    district: "Thrissur",
    geo: { lat: 10.2851, lng: 76.5698 },
    anchor: [68, 28] as const,
    side: "right" as const,
    primary: false,
  },
  {
    slug: "kochi",
    label: "Kochi • Heritage",
    shortLabel: "Kochi",
    district: "Ernakulam",
    geo: { lat: 9.9658, lng: 76.2421 },
    anchor: [35, 34] as const,
    side: "left" as const,
    primary: true,
  },
  {
    slug: "munnar",
    label: "Munnar • Mist Retreats",
    shortLabel: "Munnar",
    district: "Idukki",
    geo: { lat: 10.0889, lng: 77.0595 },
    anchor: [67, 39] as const,
    side: "right" as const,
    primary: true,
  },
  {
    slug: "thekkady",
    label: "Thekkady • Periyar",
    shortLabel: "Thekkady",
    district: "Idukki",
    geo: { lat: 9.6031, lng: 77.1615 },
    anchor: [68, 52] as const,
    side: "right" as const,
    primary: false,
  },
  {
    slug: "kumarakom",
    label: "Kumarakom • Lake Calm",
    shortLabel: "Kumarakom",
    district: "Kottayam",
    geo: { lat: 9.6175, lng: 76.43 },
    anchor: [34, 49] as const,
    side: "left" as const,
    primary: false,
  },
  {
    slug: "alleppey",
    label: "Alleppey • Backwaters",
    shortLabel: "Alleppey",
    district: "Alappuzha",
    geo: { lat: 9.4981, lng: 76.3388 },
    anchor: [40, 59] as const,
    side: "left" as const,
    primary: true,
  },
  {
    slug: "varkala",
    label: "Varkala • Coastal Cliffs",
    shortLabel: "Varkala",
    district: "Thiruvananthapuram",
    geo: { lat: 8.7379, lng: 76.7163 },
    anchor: [43, 79] as const,
    side: "left" as const,
    primary: true,
  },
] as const;

export type MapSlug = (typeof PIN_LAYOUT)[number]["slug"];
export type MapPin = (typeof PIN_LAYOUT)[number] & { point: Coordinate; fallbackAnchor: Coordinate };

export function getMapPins(destinations: Destination[]): MapPin[] {
  return PIN_LAYOUT.map((pin) => {
    const { lat, lng } = destinations.find(({ slug }) => slug === pin.slug)?.geo ?? pin.geo;
    const point = project(lng, lat);
    const [x, y] = point;
    const sin = Math.sin(MAP_TILT);
    const cos = Math.cos(MAP_TILT);
    const fallbackAnchor: Coordinate = [
      50 + ((x * cos - y * sin) / MAP_WIDTH) * 100,
      50 - ((x * sin + y * cos) / MAP_HEIGHT) * 100,
    ];
    return { ...pin, point, fallbackAnchor };
  });
}

export type OrbitKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "Home";
