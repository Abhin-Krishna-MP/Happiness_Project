import { useMemo, useRef, useEffect } from "react";
import { useLoader, useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei/core/Texture";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
import { ground, roadCenter } from "./flight";
import { ease } from "./timeline";
import type { Control } from "./satin";
import { Shade } from "./landscape";

export function Coach({ rig }: Control) {
  const { scene } = useLoader(GLTFLoader, "/story/coach.glb");
  const tex = useTexture("/story/coach.webp");
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const pivot = useRef<T.Group>(null!);
  const heading = useRef<T.Group>(null!);
  const { model, paint } = useMemo(() => {
    const model = scene.clone(true);
    const paint = new T.MeshStandardMaterial({
      map: tex,
      side: T.DoubleSide,
      alphaTest: 0.39,
      metalness: 0.09,
      roughness: 0.5,
      color: "#fffbf5",
      emissiveMap: tex,
      emissive: 0x999999,
      emissiveIntensity: 0.61,
    });
    model.traverse((obj) => {
      if (obj instanceof T.Mesh && /^(Coachwork|Alloy)/.test(obj.name)) obj.material = paint;
    });
    return { model, paint };
  }, [scene, tex]);
  useEffect(() => () => paint.dispose(), [paint]);
  useFrame(({ size }) => {
    const { progress: p, turn, x } = rig.current;
    const compact = 1 - ease(0.54, 1.25, size.width / size.height);
    const d = 77 - 21 * ease(0.385, 0.56, p) - 2 * ease(0.56, 0.633, p) - 13 * ease(0.636, 0.698, p);
    const vehicle = pivot.current;
    vehicle.visible = p > 0.367 && p < 0.711;
    vehicle.position.set(roadCenter(d) + 0.12 - compact * 0.68 + ease(0.63, 0.68, p) * 2.1, ground + 0.05, -d);
    vehicle.scale.setScalar(0.71 - compact * 0.095);
    heading.current.rotation.y = 1.31 - 0.43 * Math.cos((d - 54) * 0.166) + turn - 0.09 * x;
  });
  return (
    <group ref={pivot}>
      <group ref={heading}>
        <Shade x={0} y={0.026} z={0} w={13} h={5.8} strength={0.95} />
        <Shade x={0} y={0.029} z={0} w={11} h={4} strength={1} />
        <primitive object={model} />
      </group>
    </group>
  );
}

function Lanterns() {
  const row = useMemo(() => {
    const group = new T.Group();
    const stem = new T.CylinderGeometry(0.047, 0.048, 0.29, 12);
    const light = new T.SphereGeometry(0.023, 8, 6);
    const wax = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff961c, emissiveIntensity: 0.65 });
    const glow = new T.MeshBasicMaterial({ color: 0xfff3ce });
    for (const [geo, mat] of [
      [stem, wax],
      [light, glow],
    ] as const) {
      const set = new T.InstancedMesh(geo, mat, 40);
      for (let i = 0; i < 40; i++) {
        const flame = geo === light;
        const m = new T.Matrix4().makeScale(1, flame ? 2.6 : 1, 1);
        m.setPosition(i % 2 ? 3.33 : -1.58, flame ? 0.34 : 0.145, -i * 0.48 - 2);
        set.setMatrixAt(i, m);
      }
      group.add(set);
    }
    return group;
  }, []);
  useEffect(
    () => () =>
      row.traverse((o) => {
        if (o instanceof T.InstancedMesh) {
          o.dispose();
          o.geometry.dispose();
          o.material.dispose();
        }
      }),
    [row],
  );
  return <primitive object={row} />;
}
function lights() {
  const coords: number[] = [];
  for (let i = 0; i < 40; i++) coords.push(i % 2 ? 3.33 : -1.58, 0.34, -i * 0.48 - 2);
  for (let j = 0; j < 11; j++) {
    for (let i = 0; i < 75; i++) {
      const t = i / 74;
      coords.push(-9 + 20 * t, 4.22 - 0.78 * Math.sin(t * 3 * Math.PI) ** 2 + 0.175 * Math.cos(j), -j * 2.75);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  return g;
}

export function Reception({ rig }: Control) {
  const [table, arch] = useLoader(GLTFLoader, ["/journey/supper.glb", "/journey/trellis.glb"]);
  const garden = useRef<T.Group>(null!);
  const lamps = useRef<T.ShaderMaterial>(null!);
  const glow = useRef<T.PointLight>(null!);
  const bulb = useMemo(lights, []);
  const tables = useMemo(() => {
    const instances: T.InstancedMesh[] = [];
    table.scene.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      const flame = obj.material.name === "Flame";
      const group = new T.InstancedMesh(
        obj.geometry,
        flame ? new T.MeshBasicMaterial({ color: 0xffdf83 }) : obj.material,
        10,
      );
      const transform = new T.Matrix4();
      for (let i = 0; i < 10; i++) {
        transform.makeRotationY(0.5 * i);
        transform.setPosition(i % 2 === 0 ? -3.5 : 5.2, 0, -6 - 4 * Math.floor(i / 2));
        group.setMatrixAt(i, transform);
      }
      instances.push(group);
    });
    return instances;
  }, [table]);
  useEffect(
    () => () =>
      tables.forEach((obj) => {
        obj.dispose();
        if (obj.material instanceof T.MeshBasicMaterial) obj.material.dispose();
      }),
    [tables],
  );
  useFrame((_, dt) => {
    const p = rig.current.progress;
    const show = ease(0.62, 0.712, p);
    garden.current.visible = show > 0;
    garden.current.position.y = ground - 0.09 - (1 - show) * 5.1;
    const u = lamps.current.uniforms;
    if (!rig.current.paused) u.time.value += Math.min(dt, 0.06);
    u.on.value = ease(0.66, 0.754, p);
    glow.current.intensity = show * 23;
  });
  return (
    <group ref={garden} position={[0, ground, -77]}>
      <Lanterns />
      <group position={[3.5, 0, -17]} rotation-y={-0.17}>
        <primitive object={arch.scene} />
        <pointLight color="#ffb863" position={[0, 2.4, 1.28]} intensity={12} distance={6} />
      </group>
      {tables.map((o) => (
        <primitive key={o.uuid} object={o} />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <Shade
          key={i}
          x={i % 2 === 0 ? -3.5 : 5.2}
          y={0.02}
          z={-6 - 4 * Math.floor(i / 2)}
          w={4.8}
          h={4.8}
          strength={0.89}
        />
      ))}
      <pointLight ref={glow} position={[4.5, 2.54, -7.1]} color="#ffb04c" distance={12} />
      <points geometry={bulb}>
        <shaderMaterial
          ref={lamps}
          transparent
          blending={T.AdditiveBlending}
          depthWrite={false}
          uniforms={{ time: { value: 0 }, on: { value: 0 } }}
          vertexShader={`uniform float time,on;varying float amount;
     void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      amount=on*(.82+.18*sin(time*1.6+position.x*4.+position.z));
      gl_PointSize=clamp((position.y<1.?435.:215.)/(-mv.z),3.,104.);
     }`}
          fragmentShader={`varying float amount;
    void main(){float d=length(gl_PointCoord-.5);
     gl_FragColor=vec4(1.,.45,.08,amount*(exp(-d*10.)+.85*(1.-smoothstep(.018,.073,d))));}`}
        />
      </points>
    </group>
  );
}
