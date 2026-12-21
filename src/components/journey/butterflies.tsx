import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { useTexture } from "@react-three/drei/core/Texture";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
import { ease } from "./timeline";
import type { Control } from "./satin";

const root = "/journey/kerala/";
const { sin, cos, PI } = Math;
const visitors = [
  { pot: 1, morpho: true, span: .19, period: 6.4, offset: .26 },
  { pot: 2, morpho: false, span: .17, period: 7.2, offset: .68 },
  { pot: 7, morpho: false, span: .165, period: 5.7, offset: .49 },
  { pot: 10, morpho: true, span: .185, period: 7.7, offset: .12 },
];
// Thorax-relative angles sampled every five frames from the supplied
// Butterfly_Idle_1 FBX in Blender. Interpolate the 90-frame loop while perched.
const restingAngles = [
  .91, .87, .865, .995, .87, .84, .88, .82, .91,
  1.18, 1.075, .995, 1.13, 1.04, .92, .93, .82, .875,
];

type Flower = [number, number, number, number, number];

// Map each supplied wing from tip to thorax, with a slight camber at the leading edge.
function wingGeometry(morpho: boolean) {
  const geometry = new T.PlaneGeometry(1, 1, 8, 6);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const reach = 1 - uv.getX(i);
    const chord = uv.getY(i);
    const bend = reach * (.035 * sin(PI * chord) - .028 * reach);
    position.setXYZ(i, -.49 * reach, bend, morpho ? .32 - .68 * chord : .10 - .475 * chord);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function Butterfly({ rig, flower, visitor, body, texture }: Control & {
  flower: Flower;
  visitor: typeof visitors[number];
  body: T.BufferGeometry;
  texture: T.Texture;
}) {
  const { morpho, span, period, offset } = visitor;
  const [x, depth, height, angle, scale] = flower;
  const side = x > 2 ? 1 : -1;
  // Highest petal in flower_pot.glb, transformed exactly like its instanced pot.
  const perchX = x + scale * (.0872 * cos(angle) + .129 * sin(angle));
  const perchY = height + .7806 * scale + .105 * span;
  const perchZ = -depth + scale * (.129 * cos(angle) - .0872 * sin(angle));
  const wing = useMemo(() => wingGeometry(morpho), [morpho]);
  useEffect(() => () => wing.dispose(), [wing]);
  const insect = useRef<T.Group>(null!);
  const left = useRef<T.Mesh>(null!);
  const right = useRef<T.Mesh>(null!);
  const time = useRef(0);

  useFrame((_, dt) => {
    const { progress, paused } = rig.current;
    insect.current.visible = progress >= .7;
    if (!insect.current.visible) return;
    if (!paused) time.current += Math.min(dt, .06);
    const t = time.current;
    const cycle = (t / period + offset) % 1;
    // Ease off the flower, circle it twice and slow down for the final approach.
    const lift = ease(.03, .22, cycle) * (1 - ease(.65, .84, cycle));
    const turn = 4 * PI * ease(.02, .86, cycle) + offset * PI;
    const beat = 2 * PI * ((4.7 + offset) * t + offset) + .62 * sin(5 * t);
    const flutter = sin(beat) + .13 * sin(2 * beat);
    const sample = (t * 6 + offset * restingAngles.length) % restingAngles.length;
    const i = Math.floor(sample);
    const rest = T.MathUtils.lerp(restingAngles[i], restingAngles[(i + 1) % restingAngles.length], sample - i);
    const stroke = T.MathUtils.lerp(rest, .38 + .83 * flutter, lift);
    left.current.rotation.z = -stroke;
    right.current.rotation.z = stroke;

    insect.current.position.set(
      perchX + side * lift * (.19 * cos(turn) - .1),
      perchY + lift * (.31 + .13 * sin(turn * 1.5) - .018 * flutter),
      perchZ + lift * .28 * sin(turn),
    );
    insect.current.rotation.set(
      .18 + lift * (.2 + .13 * cos(1.5 * turn)),
      -side * (turn + PI),
      side * lift * (.24 + .14 * sin(turn)),
      "YXZ",
    );
  });

  return (
    <group ref={insect} scale={span}>
      <mesh geometry={body}>
        <meshStandardMaterial color="#2b1c16" roughness={.68} />
      </mesh>
      {[-1, 1].map((sign) => (
        <mesh key={sign} ref={sign < 0 ? left : right} geometry={wing}
          scale-x={-sign} position-x={sign * .01}>
          <meshStandardMaterial map={texture} alphaTest={.42} side={T.DoubleSide}
            emissiveMap={texture} emissive="#ffffff" emissiveIntensity={.42} roughness={.88} color="#cacaca" />
        </mesh>
      ))}
    </group>
  );
}

export function AisleButterflies({ rig, flowers }: Control & { flowers: Flower[] }) {
  const { scene } = useLoader(GLTFLoader, root + "butterfly.glb");
  const [monarch, morpho] = useTexture([root + "monarch.webp", root + "morpho.webp"]);
  monarch.colorSpace = morpho.colorSpace = T.SRGBColorSpace;
  const body = scene.getObjectByProperty("isMesh", true) as T.Mesh;
  return visitors.map((visitor) => {
    const flower = flowers[visitor.pot];
    return flower && <Butterfly key={visitor.pot} rig={rig} flower={flower} visitor={visitor}
      body={body.geometry} texture={visitor.morpho ? morpho : monarch} />;
  });
}
