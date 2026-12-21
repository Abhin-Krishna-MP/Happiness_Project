export type HeroMotionVariant = "tours" | "vehicles" | "events";

export type CubicPts = readonly [
  readonly [number, number],
  readonly [number, number],
  readonly [number, number],
  readonly [number, number],
];

/** Evaluate position and tangent angle (degrees) along a 2D cubic Bezier curve for t in [0, 1]. */
export function evalCubicBezier(pts: CubicPts, t: number) {
  const u = 1 - t;
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = pts;
  const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
  const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
  const dx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2);
  const dy = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angle };
}

/** Build an SVG cubic Bezier path string from 4 control points. */
export function cubicPathD(pts: CubicPts) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = pts;
  return `M ${x0} ${y0} C ${x1} ${y1}, ${x2} ${y2}, ${x3} ${y3}`;
}
