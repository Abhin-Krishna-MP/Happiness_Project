"use client";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei/core/Texture";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as T from "three";
import { Direction, framing, bend, places, smooth } from "./choreography";
import { decoration, Pavilion } from "./pavilion";
import { Ribbon } from "./ribbon";

type Controls = { direction: MutableRefObject<Direction> };
const asset = (name: string) => "/story/" + name + ".webp";
const layers = [
  { name: "resort", width: 536, height: 210, base: 0.39, y: 282, z: -310 },
  { name: "drive", width: 732, height: 226, base: 0.25, y: 99, z: 0 },
  { name: "venue", width: 742, height: 248, base: 0.18, y: -63, z: -163 },
  { name: "water", width: 788, height: 276, base: 0.29, y: -243, z: -305 },
  { name: "map", width: 796, height: 553, base: 0.26, y: 0, z: 0 },
];

// Sculpt depth along the ridge, deck, shoreline and cliff face in projection space.
// This keeps the detailed baked lighting aligned as the camera orbits the relief.
function terrain(index: number) {
  const { width, height, base } = layers[index];
  const geo = new T.PlaneGeometry(width, height, 116, 56);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = uv.getX(i) * 2 - 1,
      y = uv.getY(i),
      cliff = y < base;
    const radius = Math.sqrt(Math.max(0.02, 1 - x * x));
    const strata = Math.sin(73 * x + 4 * y) * 4 + Math.sin(33 * x + 8 * y) * 6 + Math.cos(110 * x) * 2;
    const heightField = cliff
      ? 1 - 0.56 * Math.pow(1 - y / base, 1.7)
      : 1 - smooth((y - base) / (index === 4 ? 0.74 : 0.24));
    const outcrop = index === 4 ? Math.cos(8 * x + 3 * y) * 20 : Math.cos(x * 5) * 7;
    const canopy = index === 2 && y > base ? 46 * Math.sin((y - base) * 4.4) * (1 - 0.58 * x * x) : 0;
    const depth =
      canopy + radius * (heightField * (index === 4 ? 270 : 117) + 30) + outcrop + (cliff ? strata : 0);
    position.setZ(i, depth);
  }
  geo.computeVertexNormals();
  return geo;
}

function Island({ index, direction, empty = false }: Controls & { index: number; empty?: boolean }) {
  const layer = layers[index];
  const tex = useTexture(asset(empty ? "empty" : layer.name));
  tex.colorSpace = T.SRGBColorSpace;
  const geo = useMemo(() => terrain(index), [index]);
  const material = useRef<T.ShaderMaterial>(null!);
  const uniforms = useMemo(
    () => ({
      picture: { value: tex },
      time: { value: 0 },
      alpha: { value: 1 },
      water: { value: index === 3 ? 1 : index === 4 ? 2 : 0 },
      waterfall: { value: index === 0 ? 1 : 0 },
      deck: { value: layer.base },
    }),
    [tex, index, layer],
  );
  useFrame(({ clock }, dt) => {
    const d = direction.current;
    material.current.uniforms.time.value = d.reduced ? 0 : clock.elapsedTime;
    const light = decoration(d);
    const target = index === 2 ? (empty ? 1 - smooth((light - 0.55) / 0.45) : smooth(light / 0.7)) : 1;
    material.current.uniforms.alpha.value = d.reduced
      ? target
      : T.MathUtils.damp(material.current.uniforms.alpha.value, target, 10, dt);
  });
  return (
    <mesh geometry={geo} position-z={empty ? -2 : 0} renderOrder={empty ? 1 : 2}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        transparent
        side={T.DoubleSide}
        vertexShader={`varying vec2 v;
        void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`
        uniform sampler2D picture;
        uniform float time,alpha,water,waterfall,deck;
        varying vec2 v;
        void main(){
          vec2 p=v;
          float wave=sin(390.*v.y+24.*v.x+time*1.3)*sin(675.*v.y-26.*v.x+time);
          float lake=smoothstep(deck,deck+.04,p.y)*(1.-smoothstep(deck+.1,deck+.16,p.y));
          lake*=smoothstep(.09,.2,p.x)*(1.-smoothstep(.8,.9,p.x));
          if(water>1.) lake*=smoothstep(.3,.48,p.x)*(1.-smoothstep(.55,.69,p.x))*(1.-smoothstep(.34,.38,p.y));
          if(water>0.) p.y+=wave*.003*lake;
          if(waterfall>0. && p.y<.39 && abs(p.x-.51)<.033) p.y+=.005*sin(p.y*105.+time*5.);
          vec4 c=texture2D(picture,p);
          if(c.a*alpha<.07) discard;
          if(water>0.) c.rgb+=max(0.,wave)*lake*.07;
          if(water==1. && v.y>.86 && v.x>.16 && v.x<.84) discard;
          float haze=(1.-smoothstep(.0,deck*.87,v.y))*.24;
          c.rgb=mix(c.rgb,vec3(.78,.52,.33),haze);
          gl_FragColor=vec4(c.rgb,c.a*alpha);
          #include <colorspace_fragment>
        }`}
      />
    </mesh>
  );
}

function Vehicle({ direction }: Controls) {
  const { scene } = useLoader(GLTFLoader, "/story/coach.glb");
  const texture = useTexture(asset("coach"));
  texture.colorSpace = T.SRGBColorSpace;
  const model = useMemo(() => {
    const coach = scene.clone(true);
    coach.traverse((obj) => {
      if (obj instanceof T.Mesh && (obj.name === "Coachwork" || obj.name.startsWith("Alloy"))) {
        obj.material = new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide, alphaTest: 0.24 });
      }
    });
    return coach;
  }, [scene, texture]);
  const van = useRef<T.Group>(null!);
  useFrame((_, dt) => {
    const d = direction.current,
      p = d.progress;
    const focus = 1 - smooth(Math.abs(p - 2));
    const angle = 0.88 + focus * (d.rotation - 0.28 + 1.48 * (2 - p)) - 0.09 * d.x;
    van.current.rotation.y = d.reduced ? angle : T.MathUtils.damp(van.current.rotation.y, angle, 9, dt);
    van.current.scale.setScalar(31 + focus * 20);
    van.current.position.x = (1 - focus) * 64;
  });
  const contact = useRef<T.Mesh>(null!);
  useFrame(() => {
    const car = van.current;
    contact.current.position.set(car.position.x, -42, 159);
    contact.current.scale.x = car.scale.x * (5 + 9 * Math.abs(Math.cos(car.rotation.y)));
    contact.current.scale.y = car.scale.x * 1.13;
    contact.current.rotation.z = 0.039 * Math.sin(2 * car.rotation.y);
  });
  return (
    <>
      <mesh ref={contact} renderOrder={3}>
        <planeGeometry />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 v; void main(){gl_FragColor=vec4(.046,.021,.012,.87*(1.-smoothstep(.13,.5,length(v-.5))));}`}
        />
      </mesh>
      <group ref={van} position={[64, -40, 178]} rotation={[0.065, 0.88, 0]} scale={29}>
        <mesh renderOrder={4} position={[0, 0.025, 0]} rotation-x={-Math.PI / 2 - 0.05}>
          <planeGeometry args={[13, 7]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            vertexShader={`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
            fragmentShader={`varying vec2 v; void main(){gl_FragColor=vec4(.055,.028,.015,.9*(1.-smoothstep(.18,.5,length(v-.5))));}`}
          />
        </mesh>
        <primitive object={model} />
      </group>
    </>
  );
}

function Stage({ direction, ready }: Controls & { ready: () => void }) {
  const { camera, size } = useThree();
  const islands = useRef<T.Group[]>([]);

  useEffect(() => {
    ready();
  }, [ready]);
  useFrame((_, dt) => {
    const d = direction.current,
      p = d.progress;
    const damp = (a: number, b: number) => (d.reduced ? b : T.MathUtils.damp(a, b, 9, Math.min(dt, 0.1)));
    const { width: w, height: h } = size;
    const pan = d.reduced ? 0 : bend(p);
    const zoom = 1 + 0.18 * Math.abs(pan);
    camera.zoom = zoom;
    camera.position.set(pan * w * 0.365, -h * p, Math.max(w, h) * 3);
    camera.far = Math.max(w, h) * 6;
    camera.updateProjectionMatrix();
    const assemble = smooth((p - 4.13) / 0.74);
    const stack = framing(w, h, 5);
    islands.current.forEach((obj, i) => {
      const layer = layers[i];
      const step = i === 4 ? 4 : i + 1;
      const { scale, centerX, centerY } = framing(w, h, step);
      const featured = i === d.service;
      const zoomIn = 1 - smooth(Math.abs(p - step));
      const comesForward = i === 0 ? 1.44 : i === 1 ? 1.09 : i === 2 ? 1.06 : 1;
      const map = i === 4;
      const focus = places[d.place];
      const single = scale * comesForward * (map && d.place !== 1 ? 1.04 : 1);
      // Reposition the islands below the viewport once the old scene has left the camera.
      const stacked = !map && (i === 3 || p > 3.85);
      const change = map ? 1 - assemble : 1;
      const size = (stacked ? stack.scale * (featured ? 1.065 : 0.94) : single) * change;
      const x = (stacked ? stack.centerX : centerX) - w * 0.5 - (map ? focus.x * 80 * scale : 0);
      const offset = (1 - assemble) * (350 + 55 * i);
      const y = stacked ? -4.5 * h - stack.centerY + (layer.y - offset) * stack.scale : (0.5 - step) * h - centerY;
      const z = stacked ? layer.z + (featured ? 300 : 0) : map ? -165 : 0;
      obj.scale.setScalar(damp(obj.scale.x, size));
      obj.position.set(x + d.x * layer.z * 0.025 * scale, y + (map ? focus.y * 35 * scale : 0), z * scale);
      obj.rotation.set(d.y * 0.035, d.x * 0.07 + (p - step) * zoomIn * 0.18, [0.04, 0.014, 0.013, -0.024, 0][i]);
      obj.visible = size > 0.0001 && Math.abs(obj.position.y + h * p) < h;
    });
  });
  return (
    <group>
      {layers.map((l, i) => (
        <group
          key={l.name}
          ref={(node) => {
            if (node) islands.current[i] = node;
          }}
          scale={0.001}
          position={[0, l.y, l.z]}
        >
          <Island index={i} direction={direction} />
          {i === 1 && <Vehicle direction={direction} />}
          {i === 2 && (
            <>
              <Island index={2} empty direction={direction} />
              <Pavilion direction={direction} />
            </>
          )}
        </group>
      ))}
      <Ribbon direction={direction} />
    </group>
  );
}

export default function World({
  direction,
  ready,
  failed,
  active,
}: Controls & { ready: () => void; failed: () => void; active: boolean }) {
  return (
    <Canvas
      orthographic
      camera={{ near: 1, far: 4000, position: [0, 0, 1900] }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
      flat
      frameloop={active ? "always" : "never"}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", failed, { once: true })}
    >
      <ambientLight intensity={1.55} />
      <directionalLight position={[-400, 700, 300]} intensity={2} />
      <Suspense fallback={null}>
        <Stage direction={direction} ready={ready} />
      </Suspense>
    </Canvas>
  );
}
