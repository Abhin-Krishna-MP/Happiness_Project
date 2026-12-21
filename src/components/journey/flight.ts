import { CatmullRomCurve3, Quaternion, Vector3, MathUtils } from "three";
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
  [0.775, 1.75, -2.24, -74, -0.06, 0.01, 53],
  [0.84, 0.82, -2.2, -78.5, 0.045, 0.018, 49],
  [0.91, 2.25, -2.2, -86.5, 0.012, 0.022, 48],
  [0.965, 2.82, -2.24, -92.0, 0.002, 0.026, 50],
  [1, 2.85, -2.25, -94.2, 0, 0.03, 52],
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
  const aisle = ease(0.72, 0.8, p) * (1 - ease(.88, .97, p));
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
    pan: pan + portrait * (0.096 - 0.142 * ease(0.565, 0.638, p)) * inspect + lerp(-.16, .04, portrait) * aisle,
    tilt: tilt + portrait * (0.224 * opening + 0.238 * inspect + .19 * aisle + 0.06),
    fov: fov + portrait * 20,
  };
}

// Continuous arc-length follow-the-leader silk rail matching the reference opening wrap:
//   [0..13]  sculptural S-wrap around the carved arch with both ends tucked cleanly behind stone at p = 0
//   [13..22] unspools smoothly behind the upper-right arch shoulder and glides straight through the open vault into Munnar
const railCurve = new CatmullRomCurve3(
  [
    [1.69, 3.10, 2.17], // 0: tucked cleanly behind left pilaster below capital
    [1.01, 2.96, 2.56], // 1: emerges cleanly left of pilaster
    [0.39, 2.52, 3.14], // 2: rounded left outer curve
    [0.63, 1.82, 3.77], // 3: smooth lower-left curve turning forward
    [1.51, 1.48, 4.20], // 4: broad diagonal across lower-left pilaster
    [2.56, 1.02, 4.40], // 5: descending smoothly into foreground U-curve
    [3.59, 0.82, 4.46], // 6: U-bottom apex cleanly above plinth base
    [4.67, 1.22, 4.34], // 7: rising smoothly up-right clearing plinth & fern
    [5.77, 2.20, 4.08], // 8: broad sweeping climb across right pilaster
    [6.75, 3.28, 3.62], // 9: outer-right sweeping climb
    [7.15, 4.12, 3.12], // 10: tall right outer crest
    [6.93, 4.80, 2.66], // 11: graceful upper-right inward curl
    [6.31, 5.03, 2.32], // 12: passing cleanly behind upper-right arch & hanging vines
    [5.46, 4.96, 2.14], // 13: END of p = 0 wrap — tucked cleanly behind upper-right arch shoulder
    [4.55, 4.88, 1.88], // 14: sweeps behind upper vault edge into arch opening on scroll
    [3.76, 3.95, 1.98], // 15: enters the open barrel vault from above
    [3.61, 2.85, 1.75], // 16: dead-center clear glide through barrel vault
    [3.61, 1.85, 0.85], // 17: exits arch cleanly
    [3.55, 1.15, -2.2], // 18: emerging straight into Munnar hills
    [2.65, -0.25, -8.0], // 19
    [0.85, -1.95, -15.0], // 20
    [1.85, -3.3, -23.0], // 21
    [3.1, -3.65, -31.0], // 22
  ].map((v) => new Vector3(...v)),
  false,
  "centripetal",
);
// Exact normalized arc-length fraction where control point 13 sits tucked behind the right arch shoulder
export const RAIL_OPEN_END = (() => {
  const lens = railCurve.getLengths(220);
  return lens[130] / lens[220];
})();
const RAIL_EXIT_TAIL = 0.61; // keeps trailing end flowing smoothly into the arch opening at p = 0.19
const RAIL_FRAME_SAMPLES = 256;
const railFrames: Vector3[] = (() => {
  // Build a rotation-minimizing (Bishop) frame in world space so the ribbon orientation
  // glides physically along the rail with zero flips, pinches, or frame-dependent jumps.
  const tangents = Array.from({ length: RAIL_FRAME_SAMPLES + 1 }, (_, i) =>
    railCurve.getTangentAt(i / RAIL_FRAME_SAMPLES).normalize(),
  );
  const frames = Array.from({ length: RAIL_FRAME_SAMPLES + 1 }, () => new Vector3());
  // Anchor frame at the opening bottom U-dip (pt 6) facing +Z (broadside toward camera).
  const anchor = Math.round(RAIL_FRAME_SAMPLES * 0.12);
  frames[anchor].set(0, 1, 0).addScaledVector(tangents[anchor], -tangents[anchor].y).normalize();
  const q = new Quaternion();
  for (let i = anchor + 1; i <= RAIL_FRAME_SAMPLES; i++) {
    q.setFromUnitVectors(tangents[i - 1], tangents[i]);
    frames[i].copy(frames[i - 1]).applyQuaternion(q);
    frames[i].addScaledVector(tangents[i], -tangents[i].dot(frames[i])).normalize();
  }
  for (let i = anchor - 1; i >= 0; i--) {
    q.setFromUnitVectors(tangents[i + 1], tangents[i]);
    frames[i].copy(frames[i + 1]).applyQuaternion(q);
    frames[i].addScaledVector(tangents[i], -tangents[i].dot(frames[i])).normalize();
  }
  return frames;
})();
export function railRange(p: number) {
  const slide = ease(0.008, 0.185, p);
  return {
    tail: lerp(0, RAIL_EXIT_TAIL, slide),
    head: lerp(RAIL_OPEN_END, 1, slide),
  };
}
export function railFrame(s: number, target: Vector3) {
  const f = clamp(s) * RAIL_FRAME_SAMPLES;
  const i = Math.min(RAIL_FRAME_SAMPLES - 1, Math.floor(f));
  return target.copy(railFrames[i]).lerp(railFrames[i + 1], f - i).normalize();
}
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

  // Follow-the-leader sliding window along railCurve: leading end sweeps over the front of the arch and
  // enters straight through the opening while the trailing end follows the exact same path.
  const { tail, head } = railRange(p);
  railCurve.getPointAt(lerp(tail, head, u), target);

  target.x = lerp(target.x, lerp(x, 1.58 + 2.3 * Math.sin(u * 7), s.lift), s.hills);
  target.x -=
    (3.35 + 0.83 * Math.cos(u * 8)) * Math.sin(Math.PI * rising) +
    2.23 * ease(0.66, 0.7, p) * (1 - ease(0.709, 0.757, p));
  target.y = lerp(target.y, y, s.hills);
  target.z = lerp(target.z, -d, s.hills);
  return target;
}
