import { describe, expect, it } from "vitest";
import { framing, bend, smooth, chapters, navigation, stops } from "@/components/story/choreography";

describe("Homepage camera choreography", () => {
  it("follows alternating bends and returns to center before the controls appear", () => {
    expect(stops).toHaveLength(chapters.length + 1);
    expect(navigation).toHaveLength(stops.length);
    stops.forEach((_, i) => {
      expect(Math.abs(bend(i))).toBe(0);
      expect(Math.abs(bend(i + 0.19))).toBe(0);
      expect(Math.abs(bend(i + 0.81))).toBe(0);
      if (i < 5) expect(bend(i + 0.5)).toBe(i % 2 ? -1 : 1);
    });
    expect(smooth(-1)).toBe(0);
    expect(smooth(2)).toBe(1);
  });

  it.each([
    [320, 568],
    [390, 844],
    [768, 1024],
    [1366, 768],
    [1584, 992],
    [2560, 1080],
  ])("centers the interactive islands inside the scene at %i × %i", (w, h) => {
    const { centerX, centerY, scale } = framing(w, h);
    expect(centerX).toBe(w / 2);
    expect(centerY).toBe(h / 2);
    expect(430 * scale).toBeLessThan(centerX);
    expect(415 * scale).toBeLessThan(centerY);
    for (let i = 1; i <= 5; i++) {
      const scene = framing(w, h, i);
      expect(scene.centerX).toBeCloseTo(w * (w / h <= 1.04 ? 0.5 : i % 2 ? 0.3 : 0.7));
      expect(scene.centerY + 415 * scene.scale).toBeLessThan(h);
      expect(scene.centerX - 420 * scene.scale).toBeGreaterThan(0);
      expect(scene.centerX + 420 * scene.scale).toBeLessThan(w);
    }
  });
});
