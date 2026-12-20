import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { useTexture } from "@react-three/drei/core/Texture";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
import { ground, laneWidth, roadCenter } from "./flight";
import { ease } from "./timeline";
import type { Control } from "./satin";

const { sin, cos, abs } = Math;
const ARCH_X = 3.61;
const ARCH_BASE_Y = -0.02;
const ARCH_FRONT_Z = 2.52;
const ARCH_RADIUS = 1.65;
const ARCH_SPRING_Y = 3.89;

const ARCH_PBR_SETS: Record<string, { prefix: string; normal: number; repeat?: boolean }> = {
  SandstoneBase: { prefix: "sandstone_base", normal: 0.42, repeat: true },
  PilasterScroll: { prefix: "pilaster_scroll", normal: 0.95 },
  RosettePanel: { prefix: "rosette_panel", normal: 1.0 },
  ArchivoltScroll: { prefix: "archivolt_scroll", normal: 0.95 },
  CapitalFrieze: { prefix: "capital_frieze", normal: 0.95 },
  KeystoneCrest: { prefix: "keystone_crest", normal: 1.2 },
};

const ARCH_FOLIAGE_TINTS: Record<string, { file: string; color: string; roughness: number }> = {
  VineLeafDark: { file: "vine_leaf", color: "#96bf5c", roughness: 0.42 },
  VineLeafMid: { file: "vine_leaf", color: "#c2df7e", roughness: 0.38 },
  VineLeafBright: { file: "vine_leaf", color: "#d8ea94", roughness: 0.36 },
  PalmFrond: { file: "palm_frond", color: "#b6da74", roughness: 0.45 },
};

const ARCH_TEX_URLS = [
  ...Object.values(ARCH_PBR_SETS).flatMap(({ prefix }) => [
    `/journey/arch/${prefix}_albedo.webp`,
    `/journey/arch/${prefix}_normal.webp`,
    `/journey/arch/${prefix}_rough.webp`,
  ]),
  "/journey/arch/vine_leaf.webp",
  "/journey/arch/palm_frond.webp",
];

function arcade() {
  const face = new T.Shape();
  face.moveTo(-28, -2.5);
  face.lineTo(28, -2.5);
  face.lineTo(28, 32);
  face.lineTo(-28, 32);
  face.closePath();

  const portalHole = new T.Path();
  portalHole.moveTo(ARCH_X - ARCH_RADIUS, -0.02);
  portalHole.lineTo(ARCH_X - ARCH_RADIUS, ARCH_SPRING_Y);
  portalHole.absarc(ARCH_X, ARCH_SPRING_Y, ARCH_RADIUS, Math.PI, 0, true);
  portalHole.lineTo(ARCH_X + ARCH_RADIUS, -0.02);
  portalHole.closePath();
  face.holes.push(portalHole);
  const geo = new T.ExtrudeGeometry(face, {
    depth: 0.40,
    bevelThickness: 0.015,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 48,
  });
  const { position: pos, uv } = geo.attributes;
  for (let i = 0; i < pos.count; i++)
    uv.setXY(
      i,
      T.MathUtils.clamp((pos.getX(i) + 12.5) / 26, 0.002, 0.998),
      T.MathUtils.clamp((pos.getY(i) + 1.5) / 15, 0.002, 0.998),
    );
  return geo;
}
export function Veranda({ rig }: Control) {
  const [plaster, backwaters] = useTexture(["/story/studio.webp", "/journey/arch-backwaters.webp"]);
  plaster.colorSpace = T.SRGBColorSpace;
  plaster.wrapS = plaster.wrapT = T.ClampToEdgeWrapping;
  plaster.needsUpdate = true;
  backwaters.colorSpace = T.SRGBColorSpace;
  backwaters.wrapS = backwaters.wrapT = T.ClampToEdgeWrapping;
  backwaters.needsUpdate = true;
  const portal = useRef<T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>>(null!);
  const archTexList = useTexture(ARCH_TEX_URLS);
  const archGltf = useLoader(GLTFLoader, "/journey/opening-arch.glb");
  const archModel = useMemo(() => {
    const texByUrl = new Map<string, T.Texture>();
    ARCH_TEX_URLS.forEach((url, i) => {
      const t = archTexList[i];
      t.flipY = false;
      t.anisotropy = 4;
      t.colorSpace = /_(normal|rough)\.webp$/.test(url) ? T.NoColorSpace : T.SRGBColorSpace;
      t.needsUpdate = true;
      texByUrl.set(url, t);
    });
    const model = archGltf.scene.clone(true);
    const created: T.Material[] = [];
    model.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const matName = srcMat?.name ?? "";
      const stoneCfg = ARCH_PBR_SETS[matName];
      const foliageCfg = ARCH_FOLIAGE_TINTS[matName];
      if (stoneCfg) {
        const map = texByUrl.get(`/journey/arch/${stoneCfg.prefix}_albedo.webp`)!;
        const normalMap = texByUrl.get(`/journey/arch/${stoneCfg.prefix}_normal.webp`)!;
        const roughnessMap = texByUrl.get(`/journey/arch/${stoneCfg.prefix}_rough.webp`)!;
        if (stoneCfg.repeat) {
          for (const tx of [map, normalMap, roughnessMap]) {
            tx.wrapS = tx.wrapT = T.RepeatWrapping;
            tx.needsUpdate = true;
          }
        } else {
          for (const tx of [map, normalMap, roughnessMap]) {
            tx.wrapS = tx.wrapT = T.ClampToEdgeWrapping;
            tx.needsUpdate = true;
          }
        }
        const m = new T.MeshStandardMaterial({
          name: matName,
          map,
          color: "#fff5e8",
          normalMap,
          normalScale: new T.Vector2(stoneCfg.normal, stoneCfg.normal),
          roughnessMap,
          roughness: 1,
          metalness: 0,
          envMapIntensity: 0.25,
        });
        obj.material = m;
        created.push(m);
      } else if (foliageCfg) {
        const map = texByUrl.get(`/journey/arch/${foliageCfg.file}.webp`)!;
        map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
        map.needsUpdate = true;
        const m = new T.MeshStandardMaterial({
          name: matName,
          map,
          color: foliageCfg.color,
          side: T.DoubleSide,
          alphaTest: 0.42,
          transparent: false,
          depthWrite: true,
          roughness: foliageCfg.roughness,
          metalness: 0,
          envMapIntensity: 0.46,
        });
        obj.material = m;
        created.push(m);
      }
    });
    model.userData.createdMaterials = created;
    return model;
  }, [archGltf, archTexList]);
  useEffect(
    () => () => {
      const created = archModel.userData.createdMaterials as T.Material[] | undefined;
      created?.forEach((m) => m.dispose());
    },
    [archModel],
  );
  const wall = useMemo(arcade, []);
  useFrame(() => {
    const p = rig.current.progress;
    const mesh = portal.current;
    if (!mesh) return;
    const vis = 1 - ease(0.08, 0.185, p);
    mesh.visible = vis > 0.005;
    mesh.material.opacity = vis;
    mesh.material.depthWrite = vis > 0.99;
  });
  return (
    <group>
      <mesh ref={portal} position={[ARCH_X, 2.90, 1.38]} renderOrder={1}>
        <planeGeometry args={[4.1, 5.76]} />
        <meshBasicMaterial map={backwaters} transparent fog={false} toneMapped={false} />
      </mesh>
      <mesh geometry={wall} position-z={1.44}>
        <meshBasicMaterial color="#fff4ea" map={plaster} toneMapped={false} />
      </mesh>
      <primitive object={archModel} position={[ARCH_X, ARCH_BASE_Y, ARCH_FRONT_Z]} />
      <pointLight color="#fff4e0" position={[ARCH_X - 1.2, 4.4, 5.8]} intensity={1.35} distance={15} decay={1.5} />
      <mesh rotation-x={-Math.PI / 2} position={[ARCH_X, -0.02, 5.44]}>
        <planeGeometry args={[8.5, 8]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 v;void main(){float fx=smoothstep(0.0,0.22,v.x)*(1.0-smoothstep(0.78,1.0,v.x));float fz=1.0-smoothstep(0.35,0.95,v.y);gl_FragColor=vec4(0.95,0.89,0.79,fx*fz*0.55);}`}
        />
      </mesh>
      <Shade x={ARCH_X} y={0.001} z={2.95} w={6.2} h={1.6} strength={0.32} />
      <Shade x={ARCH_X - 0.1} y={0.001} z={3.85} w={5.2} h={1.1} strength={0.14} />
    </group>
  );
}
export function Shade({
  x,
  y,
  z,
  w,
  h,
  strength,
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  strength: number;
}) {
  return (
    <mesh position={[x, y, z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[w, h]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={{ strength: { value: strength } }}
        vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 v;uniform float strength;void main(){gl_FragColor=vec4(.09,.049,.016,strength*(1.-smoothstep(.04,.5,length(v-.5))));}`}
      />
    </mesh>
  );
}

function slope(x: number, d: number) {
  const garden = ease(68, 81, d);
  const bank = Math.max(0, abs(x - roadCenter(d)) - laneWidth - 0.29);
  const rise = (0.32 + 0.14 * sin(d * 0.149 + x * 0.37) + 0.21 * cos(0.43 * x + 0.091 * d)) * Math.min(bank, 14);
  const field =
    0.23 * cos(4.46 * bank + 0.6 * sin(0.86 * d)) + 0.11 * sin(d * 4.25 + x) + 0.048 * sin(9 * d + x * 5);
  return ground - 0.12 + ease(0, 1.05, bank) * (rise + field + 0.32) * (1 - garden);
}
function terrain() {
  const g = new T.PlaneGeometry(1, 1, 148, 222);
  const { position: pos, uv } = g.attributes;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const d = uv.getY(i) * 125 - 4;
    const offset = (uv.getX(i) - 0.5) * 43;
    const x = roadCenter(d) + offset;
    const y = slope(x, d);
    pos.setXYZ(i, x, y, -d);
    uv.setXY(i, x * 0.34, d * 0.34);
    const a =
      (0.53 + 0.22 * sin(x * 1.4 + d * 0.82) + 0.13 * cos(x * 4.5 + d * 0.41)) * (1 - 0.69 * ease(67, 82, d));
    colors.push(a * 0.87, a * 0.81, a * 0.58);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
function pave() {
  const g = new T.PlaneGeometry(1, 1, 1, 110);
  const { position: pos, uv } = g.attributes;
  for (let i = 0; i < pos.count; i++) {
    const d = uv.getY(i) * 43 + 37;
    pos.setXYZ(i, roadCenter(d) + (uv.getX(i) * 2 - 1) * laneWidth, ground - 0.046 - 0.2 * ease(75, 80, d), -d);
  }
  g.computeVertexNormals();
  return g;
}

function Plantations({ rig }: Control) {
  const breeze = useMemo(() => ({ value: 0 }), []);
  useFrame((_, dt) => {
    if (!rig.current.paused) breeze.value += Math.min(0.06, dt);
  });
  const [foliage, tree] = useTexture(["/journey/tea.webp", "/journey/grove.webp"]);
  tree.colorSpace = foliage.colorSpace = T.SRGBColorSpace;
  foliage.wrapS = foliage.wrapT = T.RepeatWrapping;
  foliage.anisotropy = 4;
  const g = useMemo(terrain, []);
  const groves = useMemo(() => {
    const data = [
      [5.9, 7, 10],
      [-3, 7, 11],
      [10, 4, 9],
      [-7, 14, 9],
    ];
    for (let i = 0; i < 37; i++) {
      const d = 24 + 2.53 * i;
      data.push([
        roadCenter(d) + (i % 2 ? 1 : -1) * (8.4 + 3.5 * cos(i * 3.84) ** 2),
        d,
        (4.45 + 2.25 * sin(i * 1.43)) * (d > 75 ? 1.84 : 0.84),
      ]);
    }
    for (let i = -3; i <= 3; i++) data.push([i * 5.3, 108 + 3 * sin(i), 11 + 4 * cos(i)]);
    const geo = new T.PlaneGeometry(1, 1, 5, 6);
    const mesh = new T.InstancedMesh(
      geo,
      new T.MeshBasicMaterial({ map: tree, alphaTest: 0.48, side: T.DoubleSide, fog: false, toneMapped: false }),
      data.length,
    );
    mesh.renderOrder = 4;
    mesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = breeze;
      shader.vertexShader =
        "uniform float breeze;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
 transformed.x+=.013*pow(uv.y,2.)*sin(breeze*.8+instanceMatrix[3].z*2.+uv.x*3.5);`,
        );
    };
    const obj = new T.Object3D();
    data.forEach(([x, d, h], i) => {
      obj.position.set(x, slope(x, d) + h * 0.43, -d);
      obj.rotation.y = sin(i * 12.37) * 0.52;
      obj.scale.set(h * 0.77 * (i % 2 ? -1 : 1), h, 1);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, new T.Color().setScalar(0.34 + 0.41 * cos(i) ** 2));
    });
    return mesh;
  }, [tree, breeze]);
  useEffect(
    () => () => {
      groves.dispose();
      groves.geometry.dispose();
      groves.material.dispose();
    },
    [groves],
  );
  return (
    <>
      <mesh geometry={g} renderOrder={3}>
        <meshLambertMaterial map={foliage} vertexColors side={T.DoubleSide} />
      </mesh>
      <primitive object={groves} />
    </>
  );
}
export function Landscape({ rig }: Control) {
  const sky = useTexture("/journey/valley.webp");
  sky.colorSpace = T.SRGBColorSpace;
  const horizon = useRef<T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>>(null!);
  const road = useRef<T.Mesh>(null!);
  const asphalt = useMemo(pave, []);
  useFrame(({ camera, size, scene }) => {
    const p = rig.current.progress;
    const dusk = ease(0.605, 0.94, p);
    const photo = horizon.current;
    photo.position.set(0, camera.position.y - 16, -138 + camera.position.z * 0.85);
    const h = Math.max(140, (144 * size.width) / size.height / 1.97, size.width < size.height ? 216 : 0);
    photo.scale.set(h * 2.4, h * 2, 1);
    sky.repeat.y = 2 - (size.width < size.height ? 0.57 : 0) * ease(0.405, 0.49, p) * (1 - ease(0.695, 0.762, p));
    sky.offset.y = 0.5 - sky.repeat.y * 0.5;
    photo.material.color.setRGB(1 - 0.36 * dusk, 1 - 0.56 * dusk, 1 - 0.69 * dusk);
    road.current.visible = p > 0.55;
    if (scene.fog) scene.fog.color.setRGB(0.55 - 0.34 * dusk, 0.49 - 0.39 * dusk, 0.38 - 0.34 * dusk);
  });
  return (
    <>
      <fog attach="fog" args={["#ede1cc", 19, 129]} />
      <mesh ref={horizon} renderOrder={9}>
        <planeGeometry />
        <meshBasicMaterial map={sky} fog={false} toneMapped={false} />
      </mesh>
      <Plantations rig={rig} />
      <mesh ref={road} geometry={asphalt}>
        <meshStandardMaterial
          color="#474038"
          roughness={0.94}
          onBeforeCompile={(shader) => {
            shader.vertexShader =
              "varying vec2 pavement;\n" +
              shader.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\npavement=uv;");
            shader.fragmentShader =
              "varying vec2 pavement;\n" +
              shader.fragmentShader.replace(
                "#include <color_fragment>",
                `
   #include <color_fragment>
   diffuseColor.rgb+=vec3(.43,.31,.18)*(1.-smoothstep(.003,.007,abs(abs(pavement.x-.5)-.454)));
   diffuseColor.rgb*=.68+.4*fract(sin(dot(floor(pavement*vec2(900.,4500.)),vec2(15.258,65.94)))*43647.);
 `,
              );
          }}
          side={T.DoubleSide}
        />
      </mesh>
    </>
  );
}
