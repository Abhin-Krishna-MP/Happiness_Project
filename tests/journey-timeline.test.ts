import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { chapters, segment } from "@/components/journey/timeline";
import { cameraPose, rows, cols, center, silkState, ground, roadCenter } from "@/components/journey/flight";
import { textile } from "@/components/journey/ribbon";

describe("Golden Journey", () => {
  it("targets the correct service for each link", () => {
    chapters.forEach(({ stop }, i) => expect(segment(stop)).toBe(i));
  });
  it("keeps every surface vertex on the same mesh and reverses deterministically at a fixed ambient time", () => {
    const { geometry, shape } = textile();
    const position = geometry.getAttribute("position");
    const indices = geometry.index;
    expect(position.count).toBe((rows + 1) * (cols + 1));
    for (const progress of [
      0, 0.06, 0.12, 0.17, 0.22, 0.3, 0.38, 0.43, 0.48, 0.56, 0.64, 0.7, 0.76, 0.84, 0.92, 1,
    ]) {
      shape(progress, 0.45);
      const coordinates = position.array.slice();
      expect(coordinates.every(Number.isFinite)).toBe(true);
      shape(1 - progress, 8);
      shape(progress, 0.45);
      expect(geometry.index).toBe(indices);
      expect(geometry.getAttribute("position")).toBe(position);
      expect(coordinates.every((v, i) => v === position.array[i])).toBe(true);
    }
    geometry.dispose();
  });
  it("aligns with the road, then rises to form the canopy", () => {
    const v = new Vector3();
    for (let i = 0; i <= rows; i++) {
      center(i, 0.56, silkState(0.56), v);
      expect(v.x).toBeCloseTo(roadCenter(-v.z));
      expect(v.y).toBeCloseTo(ground + 0.045);
      center(i, 0.84, silkState(0.84), v);
      expect(v.y - ground).toBeGreaterThan(4);
    }
  });
  it.each([390 / 844, 1440 / 900, 1920 / 1080])("moves continuously through the route at aspect %f", (aspect) => {
    let prev = cameraPose(0, aspect);
    for (let i = 1; i <= 1000; i++) {
      const next = cameraPose(i / 1000, aspect);
      expect(Math.hypot(next.x - prev.x, next.y - prev.y, next.z - prev.z)).toBeLessThan(0.42);
      prev = next;
    }
  });
});
