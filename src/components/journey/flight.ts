import { CatmullRomCurve3, Vector3, MathUtils } from "three";
import { clamp, ease } from "./timeline";

export type Rig = {
  progress: number;
  x: number;
  y: number;
  paused: boolean;
  turn: number;
  invalidate?: () => void;
};
export const ground = -4;
export const roadCenter = (d: number) => 1 + 2.65 * Math.sin((d - 54) * 0.166);
export const laneWidth = 4.65;
const lerp = MathUtils.lerp;
// World units are metres. The camera tracks down -Z from the veranda to the reception.
// t, x, y, z, horizontal and vertical gaze offsets per metre, vertical FOV
const flight = [
  [0, 0.42, 2.88, 13.6, 0, 0.014, 44],
  [0.105, 0.85, 2.48, 10.4, 0.075, -0.025, 45],
  [0.17, 3.61, 2.62, 2.45, 0.01, -0.08, 51],
  [0.225, 3.45, 3, -4, -0.16, -0.21, 51],
  [0.3, 1.5, 4.45, -12, -0.175, -0.167, 49],
  [0.38, -1.9, 1.2, -23, -0.06, -0.151, 48],
  [0.435, 1, -1.62, -33, 0.048, -0.135, 50],
  [0.49, -0.76, -2.02, -40, -0.076, -0.06, 45],
  [0.56, -1.55, -2.06, -42.6, -0.015, -0.07, 42],
  [0.64, -2.27, -2.17, -44.4, 0.12, -0.076, 46],
  [0.705, -0.58, -2.02, -60, 0.073, -0.02, 55],
  [0.775, 1.83, -2.26, -74, -0.08, 0.01, 53],
  [0.84, 0.62, -2.22, -78, -0.02, 0.018, 49],
  [0.92, 0.03, -2.21, -81, 0.064, 0.01, 48],
  [1, 1, -2.14, -87, -0.075, -0.05, 49],
];
export function cameraPose(p: number, aspect: number) {
  const i = Math.max(
      1,
      flight.findIndex((k) => k[0] >= p),
    ),
    a = flight[i - 1],
    b = flight[i];
  const t = clamp((p - a[0]) / (b[0] - a[0]));
  const portrait = 1 - ease(0.54, 1.28, aspect);
  const opening = 1 - ease(0.1, 0.169, p);
  const inspect = ease(0.43, 0.51, p) * (1 - ease(0.63, 0.7, p));
  const [, x, y, z, pan, tilt, fov] = a.map((v, j) => {
    const prev = flight[Math.max(0, i - 2)],
      next = flight[Math.min(flight.length - 1, i + 1)];
    const m0 = ((b[j] - prev[j]) * (b[0] - a[0])) / (b[0] - prev[0]);
    const m1 = ((next[j] - v) * (b[0] - a[0])) / (next[0] - a[0]);
    return lerp(v, b[j], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * m0 - t * m1);
  });
  return {
    x: x + portrait * (opening * 2.9 + inspect * 1.58),
    y,
    z: z + portrait * (opening * 2.65 + inspect * 2.6),
    pan: pan + portrait * ((0.096 - 0.142 * ease(0.565, 0.638, p)) * inspect + 0.157 * ease(0.72, 0.8, p)),
    tilt: tilt + portrait * (0.224 * opening + 0.238 * inspect + 0.06),
    fov: fov + portrait * 20,
  };
}

// Continuous arc-length follow-the-leader silk rail:
//   [0..10]  exact opening wrap around the carved arch (visible at p = 0)
//   [10..15] rotates smoothly up & forward over the outer upper-right arch shoulder (zero stone collision)
//   [15..22] glides dead-center straight through the clear arch opening into Munnar's hills
const railCurve = new CatmullRomCurve3(
  [
    [1.80, 2.22, 2.02], // -1: hidden cleanly behind the left carved pilaster (no visible cut end at p = 0)
    [1.30, 2.15, 2.15], // 0: emerges from behind the left pillar edge against the sunlit cream wall
    [0.42, 1.82, 2.92], // 1: sweeping outward left
    [0.06, 1.18, 3.68], // 2: wide left outer bend
    [0.78, 0.72, 4.08], // 3: lower-left sweep
    [1.80, 0.62, 4.18], // 4: IN FRONT of left carved pilaster
    [3.18, 0.42, 4.22], // 5: sleek low U-dip across arch opening
    [4.52, 0.85, 4.16], // 6: sweeping diagonally up & right
    [5.68, 1.98, 3.98], // 7: IN FRONT of right carved pilaster
    [6.82, 3.22, 3.50], // 8: wide right sweep
    [6.68, 4.38, 2.68], // 9: upper-right inward curl
    [5.25, 5.18, 2.04], // 10: tucked cleanly BEHIND upper-right arch ring (END of p = 0 wrap)
    [5.48, 5.88, 2.02], // 11: rotates smoothly up around outer arch shoulder
    [4.68, 6.54, 2.66], // 12: clears top-right crown smoothly
    [3.64, 6.40, 3.74], // 13: sweeps cleanly forward above keystone
    [2.98, 4.92, 4.55], // 14: graceful downward curve in front of opening
    [3.32, 3.18, 4.05], // 15: aligns straight into dead-center of portal
    [3.61, 2.05, 2.65], // 16: glides STRAIGHT INTO clear arch opening
    [3.61, 1.70, 1.15], // 17: cleanly through barrel vault soffit
    [3.52, 1.32, -2.5], // 18: emerging straight into Munnar hills
    [2.65, -0.15, -8.0], // 19
    [0.85, -1.95, -15.0], // 20
    [1.85, -3.3, -23.0], // 21
    [3.1, -3.65, -31.0], // 22
  ].map((v) => new Vector3(...v)),
);
// Exact normalized arc-length fraction where control point 10 sits behind the upper-right arch shoulder
const RAIL_OPEN_END = 0.236;
const RAIL_EXIT_TAIL = 0.56; // keeps trailing end flowing into the arch opening at p = 0.19
export const rows = 168,
  cols = 28;
export function silkState(p: number) {
  const unroll = ease(0.015, 0.19, p),
    hills = ease(0.144, 0.268, p),
    road = ease(0.378, 0.493, p);
  const lift = ease(0.63, 0.775, p),
    finish = ease(0.91, 1, p);
  const asphalt = road * (1 - ease(0.637, 0.713, p));
  return { unroll, hills, road, lift, finish, asphalt };
}
export function center(row: number, p: number, s: ReturnType<typeof silkState>, target: Vector3) {
  const u = row / rows;
  const d = lerp(-4, 37, ease(0.155, 0.516, p)) + lerp(0, 34, ease(0.562, 0.79, p)) + u * lerp(67, 39, s.lift);
  const x = roadCenter(d);
  const high =
    (1 - s.road) * (0.61 + 0.21 * Math.sin(u * 18 - p * 21)) +
    0.12 * ease(0.645, 0.677, p) * (1 - ease(0.707, 0.736, p));
  const rising = ease(0.701 - 0.003 * (d - 58), 0.747 - 0.003 * (d - 58), p) * ease(0.636, 0.692, p);
  const y = ground + 0.045 + high + rising * (5.87 + 0.48 * Math.cos(u * 18)) - s.finish * (1 - u) * 1.4;

  // Follow-the-leader sliding window along railCurve: leading end rotates over the arch and
  // enters straight through the opening while the trailing end follows the exact same path.
  const slide = ease(0.008, 0.185, p);
  const tail = lerp(0, RAIL_EXIT_TAIL, slide);
  const head = lerp(RAIL_OPEN_END, 1, slide);
  railCurve.getPointAt(lerp(tail, head, u), target);

  target.x = lerp(target.x, lerp(x, 1.58 + 2.3 * Math.sin(u * 7), s.lift), s.hills);
  target.x -=
    (3.35 + 0.83 * Math.cos(u * 8)) * Math.sin(Math.PI * rising) +
    2.23 * ease(0.66, 0.7, p) * (1 - ease(0.709, 0.757, p));
  target.y = lerp(target.y, y, s.hills);
  target.z = lerp(target.z, -d, s.hills);
  return target;
}
