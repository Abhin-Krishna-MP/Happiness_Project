"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls, OrthographicCamera, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from "react";
import { EllipseCurve, Path, Shape, Vector3, type Group } from "three";
import { boundaries, districts, MAP_DEPTH, MAP_HEIGHT, MAP_TILT, type MapPin, type MapSlug, type OrbitKey } from "./kerala-map-data";
import styles from "./route-orb.module.css";

const CAMERA: [number, number, number] = [0.85, 0.58, 7.1];
const BEVEL = 0.01;
const FACE_Z = MAP_DEPTH / 2 + BEVEL + 0.004;

const GLASS_OPTIONS = {
  curveSegments: 1,
  steps: 1,
  depth: MAP_DEPTH,
  bevelEnabled: true,
  bevelThickness: BEVEL,
  bevelSize: 0.006,
  bevelOffset: 0,
  bevelSegments: 2,
};

const land = districts.map(({ name, polygons }) => ({
  name,
  shapes: polygons.map(([outer, ...holes]) => {
    const shape = new Shape();
    for (const [index, [x, y]] of outer.slice(0, -1).entries()) {
      if (index === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.holes = holes.map((ring) => {
      const path = new Path();
      for (const [index, [x, y]] of ring.slice(0, -1).entries()) {
        if (index === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      return path;
    });
    return shape;
  }),
}));

const edgePositions = {
  districts: new Float32Array(boundaries.filter(({ count }) => count > 1).flatMap(({ start, end }) => [...start, 0, ...end, 0])),
  coast: new Float32Array(boundaries.filter(({ count }) => count === 1).flatMap(({ start, end }) => [...start, 0, ...end, 0])),
};

const WIDE_RING = new EllipseCurve(0, 0, 2.18, 1.92);
const TILTED_RING = new EllipseCurve(0, 0, 2.38, 0.85);
const orbitPoints = [WIDE_RING, TILTED_RING].map(
  (ellipse) => new Float32Array(ellipse.getPoints(96).flatMap(({ x, y }) => [x, y, 0])),
);
const orbitTilts: [number, number, number][] = [
  [0.14, 0.27, -0.28],
  [-0.36, 0.2, 0.44],
];

interface SceneProps {
  pins: MapPin[];
  activeSlug: string;
  hoveredDistrict: string | null;
  onHoverDistrict: (name: string | null) => void;
  onReady: () => void;
  onFailure: () => void;
  lines: RefObject<Partial<Record<MapSlug, SVGLineElement>>>;
  labels: RefObject<Partial<Record<MapSlug, HTMLButtonElement>>>;
  hotspots: RefObject<Partial<Record<MapSlug, HTMLButtonElement>>>;
  keyboardOrbit: RefObject<((key: OrbitKey) => void) | null>;
  visible: boolean;
  paused: boolean;
  reduced: boolean;
  fullscreen?: boolean;
}

export function WebGLMap(props: SceneProps) {
  const [dpr, setDpr] = useState(1.55);
  const moving = props.visible && !props.paused && !props.reduced;

  return (
    <Canvas
      className={styles.webgl}
      dpr={[1, dpr]}
      frameloop={moving ? "always" : "demand"}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      {moving && (
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => setDpr(1.1)}
          onIncline={() => setDpr(1.65)}
          onFallback={() => setDpr(1)}
        />
      )}
      <MapScene {...props} moving={moving} />
    </Canvas>
  );
}

function MapScene({
  pins,
  activeSlug,
  hoveredDistrict,
  onHoverDistrict,
  onReady,
  onFailure,
  lines,
  labels,
  hotspots,
  keyboardOrbit,
  reduced,
  moving,
  fullscreen = false,
}: SceneProps & { moving: boolean }) {
  const { size, gl, invalidate } = useThree();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const floating = useRef<Group>(null);
  const wideRing = useRef<Group>(null);
  const tiltRing = useRef<Group>(null);
  const firstGlint = useRef<Group>(null);
  const secondGlint = useRef<Group>(null);
  const elapsed = useRef(0);
  const projected = useRef(new Vector3());
  const selected = pins.find(({ slug }) => slug === activeSlug);
  const screenPins = useMemo(() => pins.map((pin) => ({ pin, x: 0, y: 0 })), [pins]);

  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    canvas.addEventListener("webglcontextlost", lost);
    onReady();
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onFailure, onReady]);

  useEffect(() => {
    keyboardOrbit.current = (key) => {
      const orbit = controls.current;
      if (!orbit) return;
      const damping = orbit.enableDamping;
      orbit.enableDamping = false;
      orbit.update();
      if (key === "Home") {
        orbit.target.set(0, 0, 0);
        orbit.object.position.set(...CAMERA);
        orbit.update();
      } else if (key === "ArrowLeft" || key === "ArrowRight") {
        orbit.setAzimuthalAngle(orbit.getAzimuthalAngle() + (key === "ArrowLeft" ? -0.22 : 0.22));
      } else {
        orbit.setPolarAngle(orbit.getPolarAngle() + (key === "ArrowUp" ? -0.12 : 0.12));
      }
      orbit.enableDamping = damping;
      invalidate();
    };
    return () => {
      keyboardOrbit.current = null;
    };
  }, [invalidate, keyboardOrbit]);

  useFrame(({ camera }, delta) => {
    const map = floating.current;
    if (!map) return;
    if (moving) elapsed.current += Math.min(delta, 0.05);
    const time = elapsed.current;
    map.position.y = reduced ? 0 : Math.sin(time * 0.86) * 0.075;
    map.updateWorldMatrix(true, false);

    if (wideRing.current) wideRing.current.rotation.z = orbitTilts[0][2] + Math.sin(time * 0.28) * 0.08;
    if (tiltRing.current) tiltRing.current.rotation.z = orbitTilts[1][2] + Math.sin(time * 0.22) * 0.1;
    if (firstGlint.current) {
      const point = WIDE_RING.getPoint((0.15 + time * 0.05) % 1);
      firstGlint.current.position.set(point.x, point.y, 0);
    }
    if (secondGlint.current) {
      const point = TILTED_RING.getPoint((0.7 + time * 0.065) % 1);
      secondGlint.current.position.set(point.x, point.y, 0);
    }

    for (const point of screenPins) {
      const [x, y] = point.pin.point;
      const screen = map.localToWorld(projected.current.set(x, y, FACE_Z + 0.025)).project(camera);
      point.x = (screen.x + 1) * 50;
      point.y = (1 - screen.y) * 50;
    }

    for (const { pin, x, y } of screenPins) {
      const line = lines.current[pin.slug];
      if (line) {
        let anchorX: number = pin.anchor[0];
        for (const other of screenPins) {
          if (Math.abs(other.y - pin.anchor[1]) > 7) continue;
          anchorX = pin.side === "left" ? Math.min(anchorX, other.x - 4) : Math.max(anchorX, other.x + 4);
        }
        const anchor = anchorX.toFixed(2);
        if (line.getAttribute("x1") !== anchor) {
          line.setAttribute("x1", anchor);
          labels.current[pin.slug]?.style.setProperty("--pin-x", `${anchor}%`);
        }
        const endX = x.toFixed(2);
        const endY = y.toFixed(2);
        line.setAttribute("x2", endX);
        line.setAttribute("y2", endY);
      }
      hotspots.current[pin.slug]?.style.setProperty("--pin-x", `${x.toFixed(2)}%`);
      hotspots.current[pin.slug]?.style.setProperty("--pin-y", `${y.toFixed(2)}%`);
    }
  });

  const baseZoom = Math.max(1, size.height / (fullscreen ? MAP_HEIGHT * 1.1 : MAP_HEIGHT));

  return (
    <>
      <OrthographicCamera makeDefault position={CAMERA} near={0.1} far={40} zoom={baseZoom} />
      <OrbitControls
        ref={controls}
        makeDefault
        enableZoom={false}
        enablePan={false}
        enableDamping={!reduced}
        dampingFactor={0.11}
        minPolarAngle={0.55}
        maxPolarAngle={2.55}
        rotateSpeed={0.76}
        autoRotate={moving}
        autoRotateSpeed={0.28}
      />

      <ambientLight intensity={0.65} />
      <directionalLight position={[-2, 4, 3]} color="#fff5e4" intensity={1.75} />
      <directionalLight position={[3, -2, -3]} color="#8de4d4" intensity={0.95} />
      <pointLight position={[0.76, -1.68, 0.65]} color="#FF7155" intensity={0.8} distance={2.9} decay={2} />
      {selected && <pointLight position={[...selected.point, 0.56]} color="#FF7155" intensity={0.9} distance={2.1} decay={2} />}

      <Environment resolution={64} frames={1} environmentIntensity={1.15}>
        <Lightformer position={[0, 4, 3]} scale={[5, 2]} intensity={3.4} color="#fff4e1" />
        <Lightformer position={[-4, 0, 1]} rotation={[0, Math.PI / 2, 0]} scale={[2.5, 6]} intensity={2.4} color="#9fe9dc" />
        <Lightformer position={[4, -1, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[1.8, 3.4]} intensity={1.6} color="#ffaa96" />
      </Environment>

      {/* Thin champagne-gold orbital rings */}
      {[wideRing, tiltRing].map((ref, index) => (
        <group key={index} ref={ref} rotation={orbitTilts[index]}>
          <lineLoop>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[orbitPoints[index], 3]} />
            </bufferGeometry>
            <lineBasicMaterial color="#D6B77A" transparent opacity={index === 0 ? 0.52 : 0.36} depthWrite={false} />
          </lineLoop>
          <group ref={index === 0 ? firstGlint : secondGlint}>
            <mesh>
              <sphereGeometry args={[0.025, 8, 6]} />
              <meshBasicMaterial color="#FFF4DC" transparent opacity={0.9} depthWrite={false} />
            </mesh>
          </group>
        </group>
      ))}

      <group ref={floating} rotation={[0, 0, MAP_TILT]}>
        {land.map(({ name, shapes }) => {
          const isSelectedDistrict = selected?.district === name;
          const isHovered = hoveredDistrict === name;
          return (
            <mesh
              key={name}
              position={[0, 0, -MAP_DEPTH / 2]}
              onPointerOver={(e) => {
                e.stopPropagation();
                onHoverDistrict(name);
                invalidate();
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                onHoverDistrict(null);
                invalidate();
              }}
            >
              <extrudeGeometry args={[shapes, GLASS_OPTIONS]} />
              <meshPhysicalMaterial
                color={isSelectedDistrict ? "#f1cabf" : isHovered ? "#d9f3eb" : "#c4e4dc"}
                roughness={0.22}
                metalness={0.08}
                clearcoat={0.92}
                clearcoatRoughness={0.16}
                ior={1.45}
                specularIntensity={1}
                emissive={isSelectedDistrict ? "#FF7155" : isHovered ? "#167C75" : "#2f6b62"}
                emissiveIntensity={isSelectedDistrict ? 0.32 : isHovered ? 0.35 : 0.14}
                envMapIntensity={1.32}
                transparent
                opacity={isHovered ? 0.68 : 0.5}
                depthWrite={false}
              />
            </mesh>
          );
        })}

        {[-FACE_Z, FACE_Z].flatMap((z) =>
          Object.entries(edgePositions).map(([kind, positions]) => (
            <lineSegments key={`${z}-${kind}`} position={[0, 0, z]} renderOrder={1}>
              <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
              </bufferGeometry>
              <lineBasicMaterial
                color={kind === "coast" ? "#fffaf0" : "#D6B77A"}
                transparent
                opacity={kind === "coast" ? 0.88 : 0.52}
                depthWrite={false}
              />
            </lineSegments>
          )),
        )}

        {pins.map(({ slug, point: [x, y] }) => {
          const active = slug === activeSlug;
          return (
            <group key={slug} position={[x, y, FACE_Z + 0.025]} renderOrder={2}>
              <mesh renderOrder={2}>
                <sphereGeometry args={[active ? 0.115 : 0.08, 12, 8]} />
                <meshBasicMaterial color="#FF7155" transparent opacity={active ? 0.42 : 0.2} depthTest={false} depthWrite={false} />
              </mesh>
              <mesh renderOrder={3}>
                <sphereGeometry args={[active ? 0.044 : 0.028, 10, 8]} />
                <meshBasicMaterial color={active ? "#FFF4DC" : "#FF9F89"} depthTest={false} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}
