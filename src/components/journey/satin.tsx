"use client";
import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import { silkState, type Rig } from "./flight";
import { textile, clothMaterial } from "./ribbon";
const mix = MathUtils.lerp;
export type Control = { rig: RefObject<Rig> };
export function Satin({ rig }: Control) {
  const { geometry, shape } = useMemo(textile, []);
  const { mat, paving, feed } = useMemo(clothMaterial, []);
  const clock = useRef(0);
  useFrame((_, dt) => {
    const { progress: p, paused } = rig.current;
    if (!paused) clock.current += Math.min(dt, 0.06);
    shape(p, clock.current);
    const { asphalt: road, lift } = silkState(p);
    paving.value = road;
    feed.value = p * 3 - clock.current * 0.012;
    mat.metalness = mix(0.58, 0.035, road);
    mat.roughness = mix(0.34, 0.89, road);
    mat.color.setRGB(0.78 - 0.18 * lift, 0.34 - 0.119 * lift, 0.064);
    mat.sheen = 0.28 * (1 - road);
    mat.anisotropy = 0.65 * (1 - road) + 0.001;
  });
  return <mesh name="Continuous gold satin" geometry={geometry} material={mat} frustumCulled={false} />;
}
