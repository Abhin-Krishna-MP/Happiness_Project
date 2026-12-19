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
  [0, 0.28, 2.23, 12.65, 0, -0.035, 44],
  [0.105, 0.68, 2.09, 9.8, 0.07, -0.054, 45],
  [0.17, 3.51, 2.62, 3.65, 0.01, -0.08, 51],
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

const loop = new CatmullRomCurve3(
  [
    [9, 1.05, 4.82],
    [4.42, 0.89, 4.35],
    [2.48, 0.52, 4.43],
    [1.47, 0.78, 5.21],
    [1.15, 1.76, 5.47],
    [2.38, 2.46, 5.11],
    [4.65, 2.98, 5.79],
    [5.65, 3.72, 5.36],
    [4.64, 4.02, 3.47],
    [3.59, 3.1, 1.45],
    [3.45, 2.32, -3.55],
  ].map((v) => new Vector3(...v)),
);
const extended = new CatmullRomCurve3(
  [
    [9, 0.8, 10],
    [6, 0.35, 6],
    [3.87, 0.94, 4],
    [2.09, 1.17, 1.5],
    [2.91, 2, -1],
    [5.16, 1.52, -3.4],
    [6.05, 0.08, -6.8],
    [1.26, -1.77, -11],
    [-1.43, -2.58, -17],
    [1.86, -3.38, -23],
    [3.1, -3.65, -31],
  ].map((v) => new Vector3(...v)),
);
export const rows = 168,
  cols = 28;
const opening = Array.from({ length: rows + 1 }, (_, i) => loop.getPoint(i / rows));
const exit = opening.map((_, i) => extended.getPoint(i / rows));
export function silkState(p: number) {
  const unroll = ease(0.025, 0.185, p),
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
  target.copy(opening[row]).lerp(exit[row], s.unroll);
  target.x = lerp(target.x, lerp(x, 1.58 + 2.3 * Math.sin(u * 7), s.lift), s.hills);
  target.x -=
    (3.35 + 0.83 * Math.cos(u * 8)) * Math.sin(Math.PI * rising) +
    2.23 * ease(0.66, 0.7, p) * (1 - ease(0.709, 0.757, p));
  target.y = lerp(target.y, y, s.hills);
  target.z = lerp(target.z, -d, s.hills);
  return target;
}
