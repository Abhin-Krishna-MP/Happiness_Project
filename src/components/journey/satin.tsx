"use client";
import { useMemo, useRef, type RefObject } from "react";
import { useRainMaps } from "./rain";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import { silkState, type Rig } from "./flight";
import { textile, clothMaterial } from "./ribbon";
const mix = MathUtils.lerp;
export type Control = { rig: RefObject<Rig> };
export function Satin({ rig }: Control) {
  const { geometry, shape } = useMemo(textile, []);
  const [normal, palms, ranges, asphalt] = useRainMaps();
  const { mat, paving, feed, liquid } = useMemo(() => clothMaterial([normal, palms, ranges, asphalt]), [normal, palms, ranges, asphalt]);
  const clock = useRef(0);
  useFrame((_, dt) => {
    const { progress: p, paused } = rig.current;
    if (!paused) clock.current += Math.min(dt, 0.06);
    shape(p, clock.current);
    const { unroll, hills, asphalt: road, lift } = silkState(p);
    paving.value = road;
    liquid.value = (1 - hills) * (1 - road);
    feed.value = p * 3 - clock.current * 0.012;
    mat.metalness = mix(mix(0.84, 0.62, unroll), 0.035, road);
    mat.roughness = mix(mix(0.24, 0.30, unroll), 0.79, road);
    mat.color.setRGB(
      mix(0.88, 0.78, unroll) - 0.18 * lift,
      mix(0.46, 0.34, unroll) - 0.119 * lift,
      mix(0.024, 0.06, unroll),
    );
    mat.sheen = mix(0.22, 0.28, unroll) * (1 - road);
    mat.clearcoat = mix(0.22, 0.0, unroll) * (1 - road);
    mat.clearcoatRoughness = 0.18;
    mat.envMapIntensity = mix(mix(0.96, 1.3, unroll), 0.22, road);
    mat.anisotropy = mix(0.08, 0.78, unroll) * (1 - road) + 0.001;
  });
  return <mesh name="Continuous gold satin" geometry={geometry} material={mat} frustumCulled={false} />;
}
