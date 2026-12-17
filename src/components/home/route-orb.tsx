"use client";
import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import type { Destination } from "@/lib/content/types";

/** Kerala outline (lat, lng), coast north → south, then the Ghats border south → north. */
const OUTLINE: [number, number][] = [
  [12.78, 74.95], [12.0, 75.2], [11.25, 75.78], [10.78, 75.9], [10.5, 76.15], [9.97, 76.24], [9.5, 76.32], [8.9, 76.55],
  [8.5, 76.93], [8.2, 77.3], [8.35, 77.25], [8.7, 77.2], [9.2, 77.2], [9.6, 77.25], [10.0, 77.2], [10.3, 77.0],
  [10.65, 76.85], [11.1, 76.5], [11.7, 76.4], [12.2, 75.9], [12.5, 75.4], [12.78, 75.2],
];
const S = 46, X0 = 34, Y0 = 14;
const pt = (lat: number, lng: number) => ({ x: X0 + (lng - 74.8) * S, y: Y0 + (12.9 - lat) * S });
const PATH = OUTLINE.map(([a, b], n) => { const p = pt(a, b); return `${n ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(" ") + "Z";

const PINS = [
  { slug: "munnar", label: "Munnar • Mist Retreats", pos: "right-[-2%] top-[26%]" },
  { slug: "alleppey", label: "Alleppey • Private Cruises", pos: "left-[-6%] top-[48%]" },
  { slug: "varkala", label: "Varkala • Coastal Galas", pos: "left-[4%] top-[72%]" },
];
const TURNS: Record<string, [number, number]> = {
  ArrowLeft: [-10, 0],
  ArrowRight: [10, 0],
  ArrowUp: [0, -5],
  ArrowDown: [0, 5],
};

/** Glass orbit ring around a drag-to-rotate Kerala map. Pure SVG + CSS 3D, no WebGL. */
export function RouteOrb({ destinations, reduce }: { destinations: Destination[]; reduce: boolean }) {
  const ry = useMotionValue(-14);
  const rx = useMotionValue(8);
  const sry = useSpring(ry, { stiffness: 90, damping: 16 });
  const srx = useSpring(rx, { stiffness: 90, damping: 16 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const counter = useTransform(sry, (v) => -v * 0.4);

  const rotate = (yaw: number, pitch: number) => {
    ry.set(Math.max(-70, Math.min(70, ry.get() + yaw)));
    rx.set(Math.max(-25, Math.min(25, rx.get() + pitch)));
  };
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || !e.isPrimary || e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current || reduce) return;
    rotate((e.clientX - drag.current.x) * 0.4, (drag.current.y - e.clientY) * 0.2);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const reset = () => { drag.current = null; ry.set(-14); rx.set(8); };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const turn = TURNS[e.key];
    if (reduce || !turn) return;
    e.preventDefault();
    rotate(...turn);
  };
  const pins = PINS.flatMap((pin) => {
    const destination = destinations.find((item) => item.slug === pin.slug);
    return destination ? [{ ...pin, point: pt(destination.geo.lat, destination.geo.lng) }] : [];
  });

  return (
    <div
      className="relative aspect-square w-full touch-pan-y select-none [perspective:1000px] motion-safe:cursor-grab motion-safe:active:cursor-grabbing"
      onPointerDown={down}
      onPointerMove={move}
      onLostPointerCapture={reset}
      onKeyDown={onKeyDown}
      onBlur={reset}
      tabIndex={reduce ? undefined : 0}
      role="group"
      aria-label={reduce ? "Map of Kerala" : "Interactive map of Kerala. Drag or use the arrow keys to rotate."}
    >
      <p className="absolute left-1/2 top-[2%] z-10 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[0.68rem] font-medium text-white shadow-soft backdrop-blur-md">{reduce ? "Map of Kerala" : "3D Interactive Kerala"}</p>
      <motion.div style={{ rotateY: sry, rotateX: srx }} className="relative h-full w-full [transform-style:preserve-3d]">
        <div className="absolute inset-[6%] rounded-full border border-white/40 shadow-[0_0_40px_rgba(255,255,255,.15),inset_0_0_40px_rgba(255,255,255,.08)] [transform:translateZ(-30px)]" />
        <div className="absolute inset-[6%] rounded-full border border-white/20 [transform:rotateX(74deg)_translateZ(0)]" />
        {/* stacked layers give the map real thickness */}
        <svg viewBox="0 0 200 260" className="absolute inset-[10%] h-[80%] w-[80%] [transform-style:preserve-3d]" aria-hidden>
          {[-18, -12, -6].map((z) => <path key={z} d={PATH} fill="rgba(5,48,43,.55)" transform={`translate(${-z / 6} ${-z / 6})`} style={{ transform: `translateZ(${z}px)` }} />)}
          <path d={PATH} fill="rgba(235,242,238,.85)" stroke="#fff" strokeWidth="1.2" style={{ filter: "drop-shadow(0 14px 14px rgba(5,30,24,.5))", transform: "translateZ(8px)" }} />
          {pins.map(({ slug, point: { x, y } }) => (
            <g key={slug}>
              <circle cx={x} cy={y} r="9" fill="rgba(231,125,104,.3)">
                {!reduce && <animate attributeName="r" values="4;11;4" dur="3s" repeatCount="indefinite" />}
              </circle>
              <circle cx={x} cy={y} r="3.4" fill="#E77D68" stroke="#fff" strokeWidth="1.2" />
            </g>
          ))}
        </svg>
        {pins.map((p) => (
          <motion.span key={p.slug} style={{ rotateY: counter, z: 50 }} className={`absolute ${p.pos} whitespace-nowrap rounded-full border border-white/30 bg-[rgba(30,50,44,.55)] px-3 py-1 text-[0.68rem] font-medium text-white shadow-soft backdrop-blur-md`}>{p.label}</motion.span>
        ))}
      </motion.div>
      {!reduce && <p className="absolute bottom-[4%] left-1/2 -translate-x-1/2 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-white/85">Drag to orbit ↻</p>}
    </div>
  );
}
