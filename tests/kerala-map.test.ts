import { describe, expect, it } from "vitest";
import * as seed from "@/lib/content/seed";
import { districts, districtPaths, getMapPins, MAP_HEIGHT, MAP_WIDTH } from "@/components/home/kerala-map-data";

describe("Kerala 3D map geometry & pins", () => {
  it("loads all 14 Kerala districts from GeoJSON and generates valid SVG fallback paths", () => {
    expect(districts).toHaveLength(14);
    expect(districtPaths).toHaveLength(14);
    for (const d of districtPaths) {
      expect(d.path.startsWith("M")).toBe(true);
      expect(d.path.endsWith("Z")).toBe(true);
    }
  });

  it("includes all 8 key Kerala destinations with valid projected bounds", () => {
    const pins = getMapPins(seed.destinations);
    const slugs = pins.map((p) => p.slug);
    for (const expected of ["kochi", "munnar", "alleppey", "varkala", "wayanad", "thekkady", "kumarakom", "athirappilly"]) {
      expect(slugs).toContain(expected);
    }
    for (const pin of pins) {
      const [x, y] = pin.point;
      expect(Math.abs(x)).toBeLessThan(MAP_WIDTH / 2);
      expect(Math.abs(y)).toBeLessThan(MAP_HEIGHT / 2);
    }
  });
});
