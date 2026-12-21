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
  const { scene } = useLoader(GLTFLoader, "/journey/zedone.glb");
  const pivot = useRef<T.Group>(null!);
  const heading = useRef<T.Group>(null!);
  const ledMats = useRef<T.MeshStandardMaterial[]>([]);
  const strobeMats = useRef<T.MeshStandardMaterial[]>([]);
  const beamLight = useRef<T.SpotLight | null>(null);
  const beamTarget = useMemo(() => {
    const o = new T.Object3D();
    o.position.set(-14, 0.15, 0);
    return o;
  }, []);
  const flashClock = useRef(0);
  const flareMats = useRef<(T.SpriteMaterial | null)[]>([]);

  const { model, disposables, flareTex } = useMemo(() => {
    // Clean radial flare sprite texture for realistic pulsing LED headlight flash
    const flareCanvas = document.createElement("canvas");
    flareCanvas.width = 128;
    flareCanvas.height = 128;
    const fctx = flareCanvas.getContext("2d")!;
    const grad = fctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0.0, "rgba(255,255,255,1)");
    grad.addColorStop(0.18, "rgba(255,248,220,0.92)");
    grad.addColorStop(0.45, "rgba(255,232,175,0.34)");
    grad.addColorStop(1.0, "rgba(255,220,140,0)");
    fctx.fillStyle = grad;
    fctx.fillRect(0, 0, 128, 128);
    const flareTex = new T.CanvasTexture(flareCanvas);
    flareTex.colorSpace = T.SRGBColorSpace;

    // Reflective laminated glass gradient (deep blue-slate bottom -> crisp sky-teal horizon -> bright sky top)
    const glassCanvas = document.createElement("canvas");
    glassCanvas.width = 128;
    glassCanvas.height = 256;
    const gctx = glassCanvas.getContext("2d")!;
    const gGrad = gctx.createLinearGradient(0, 0, 0, 256);
    gGrad.addColorStop(0.0, "#8bc5de");
    gGrad.addColorStop(0.28, "#467d99");
    gGrad.addColorStop(0.52, "#1f4254");
    gGrad.addColorStop(0.62, "#35667e");
    gGrad.addColorStop(0.84, "#183342");
    gGrad.addColorStop(1.0, "#10232e");
    gctx.fillStyle = gGrad;
    gctx.fillRect(0, 0, 128, 256);
    const glassTex = new T.CanvasTexture(glassCanvas);
    glassTex.colorSpace = T.SRGBColorSpace;

    const paintWhite = new T.MeshPhysicalMaterial({
      color: "#ffffff",
      metalness: 0.04,
      roughness: 0.16,
      clearcoat: 0.85,
      clearcoatRoughness: 0.03,
      emissive: "#f7f8fa",
      emissiveIntensity: 0.24,
      envMapIntensity: 1.8,
      side: T.DoubleSide,
    });
    const realGlass = new T.MeshPhysicalMaterial({
      color: "#b8d6e6",
      map: glassTex,
      emissive: "#487f9a",
      emissiveMap: glassTex,
      emissiveIntensity: 0.58,
      metalness: 0.60,
      roughness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.0,
      transparent: true,
      opacity: 0.82,
      ior: 1.52,
      reflectivity: 1.0,
      envMapIntensity: 3.4,
      side: T.DoubleSide,
    });
    const chrome = new T.MeshStandardMaterial({
      color: "#f2f5f9",
      metalness: 0.98,
      roughness: 0.08,
      envMapIntensity: 1.6,
    });
    const rubber = new T.MeshStandardMaterial({
      color: "#16181b",
      metalness: 0.02,
      roughness: 0.86,
    });
    const tailRed = new T.MeshStandardMaterial({
      color: "#d41418",
      emissive: "#ff2020",
      emissiveIntensity: 1.8,
      roughness: 0.16,
      toneMapped: false,
    });
    const amber = new T.MeshStandardMaterial({
      color: "#f88a12",
      emissive: "#ff8800",
      emissiveIntensity: 1.6,
      roughness: 0.18,
    });
    const headWhite = new T.MeshStandardMaterial({
      color: "#ffffff",
      emissive: "#fff9e8",
      emissiveIntensity: 4.0,
      roughness: 0.05,
      toneMapped: false,
    });
    const headAmber = new T.MeshStandardMaterial({
      color: "#ffd38a",
      emissive: "#ffb338",
      emissiveIntensity: 2.6,
      roughness: 0.10,
      toneMapped: false,
    });
    const strobeWhite = new T.MeshStandardMaterial({
      color: "#ffffff",
      emissive: "#fff6d8",
      emissiveIntensity: 2.2,
      roughness: 0.08,
      toneMapped: false,
    });
    const glossBlack = new T.MeshPhysicalMaterial({
      color: "#0b0e11",
      metalness: 0.18,
      roughness: 0.06,
      clearcoat: 0.92,
      clearcoatRoughness: 0.02,
      side: T.DoubleSide,
    });

    ledMats.current = [headWhite, headAmber];
    strobeMats.current = [strobeWhite];

    const whiteNames = new Set(["zedone color", "roof.001", "Material.007", "Material.009", "Material.014"]);
    const glassNames = new Set(["fake glass", "door window"]);
    const rubberNames = new Set(["tyre", "tyre.001", "glass rubber", "black glass rubber", "black glass rubber.001"]);
    const blackNames = new Set(["hex grill", "hex grill.001", "dooor black.001", "SIDE FRAME.001", "mirroe", "layer"]);
    const amberNames = new Set(["side light e", "side light e.001", "side lights.001"]);
    const headWhiteNames = new Set(["light", "fl.001", "lf", "top light"]);
    const headAmberNames = new Set(["lfy.001", "lfyy.001", "blinker"]);

    const box = new T.Box3();
    const model = scene.clone(true);
    model.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      const src = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const matName = src?.name ?? "";

      if (whiteNames.has(matName)) obj.material = paintWhite;
      else if (glassNames.has(matName)) {
        const geo = obj.geometry;
        geo.computeBoundingBox();
        if (geo.boundingBox) {
          box.copy(geo.boundingBox);
          const pos = geo.attributes.position;
          const spanY = Math.max(0.1, box.max.y - box.min.y);
          const uvs = new Float32Array(pos.count * 2);
          for (let i = 0; i < pos.count; i++) {
            uvs[i * 2] = 0.5;
            uvs[i * 2 + 1] = Math.max(0, Math.min(1, (pos.getY(i) - box.min.y) / spanY));
          }
          geo.setAttribute("uv", new T.BufferAttribute(uvs, 2));
        }
        obj.material = realGlass;
      } else if (matName === "wheel cap" || matName === "wheel cap.001" || matName === "Ametal1" || matName === "Ametal1.002") {
        obj.material = chrome;
      } else if (rubberNames.has(matName)) obj.material = rubber;
      else if (blackNames.has(matName)) obj.material = glossBlack;
      else if (matName === "rear tail light") obj.material = tailRed;
      else if (amberNames.has(matName)) obj.material = amber;
      else if (headWhiteNames.has(matName)) obj.material = headWhite;
      else if (headAmberNames.has(matName)) obj.material = headAmber;
      else if (matName === "strobe light") obj.material = strobeWhite;

      obj.castShadow = false;
      obj.receiveShadow = true;
    });

    // Mirror the single-sided Sphere.001 headlight cluster cleanly across the bus centerline
    // (local z = -0.089, which maps to heading z = 0 after the +0.09 model offset)
    // so both left and right headlight recesses carry matching twin projector lamps.
    const hlNode = model.getObjectByName("Sphere.001");
    if (hlNode) {
      const mirrorGroup = new T.Group();
      mirrorGroup.position.set(0, 0, -0.089);
      const clone = hlNode.clone(true);
      clone.traverse((child) => {
        if (child instanceof T.Mesh) {
          child.material = Array.isArray(child.material) ? child.material.map((m) => m) : child.material;
          if (child.material instanceof T.Material) child.material.side = T.DoubleSide;
        }
      });
      clone.position.z = hlNode.position.z + 0.089;
      mirrorGroup.scale.z = -1;
      mirrorGroup.add(clone);
      // Convert clone back into model's local space parent
      model.add(mirrorGroup);
    }

    const disposables: (T.Material | T.Texture)[] = [
      paintWhite, realGlass, chrome, rubber, tailRed, amber, headWhite, headAmber, strobeWhite, glossBlack, flareTex, glassTex,
    ];
    return { model, disposables, flareTex };
  }, [scene]);

  useEffect(() => () => disposables.forEach((d) => d.dispose()), [disposables]);

  useFrame(({ size }, dt) => {
    const { progress: p, turn, x, paused } = rig.current;
    const compact = 1 - ease(0.54, 1.25, size.width / size.height);
    const d = 77 - 21 * ease(0.385, 0.56, p) - 2 * ease(0.56, 0.633, p) - 13 * ease(0.636, 0.698, p);
    const vehicle = pivot.current;
    vehicle.visible = p > 0.367 && p < 0.711;
    vehicle.position.set(roadCenter(d) + 0.12 - compact * 0.68 + ease(0.63, 0.68, p) * 2.1, ground - 0.046, -d);
    const s = 0.76 - compact * 0.10;
    vehicle.scale.setScalar(s);
    heading.current.rotation.y = 1.31 - 0.43 * Math.cos((d - 54) * 0.166) + turn - 0.09 * x;

    // Realistic double-flash LED headlight + roof strobe pulse (pauses cleanly when paused/reduced)
    if (!paused) flashClock.current += Math.min(0.12, dt);
    const phase = flashClock.current % 2.4;
    const flashA = Math.exp(-(((phase - 0.30) / 0.14) ** 2));
    const flashB = Math.exp(-(((phase - 0.72) / 0.14) ** 2));
    const pulse = paused ? 0.3 : Math.max(flashA, flashB);

    if (ledMats.current[0]) ledMats.current[0].emissiveIntensity = 3.2 + pulse * 7.0;
    if (ledMats.current[1]) ledMats.current[1].emissiveIntensity = 2.0 + pulse * 4.2;
    if (strobeMats.current[0]) strobeMats.current[0].emissiveIntensity = 1.6 + flashA * 6.0;
    if (beamLight.current) {
      beamLight.current.intensity = 12 + pulse * 58;
      if (beamLight.current.target !== beamTarget) beamLight.current.target = beamTarget;
    }
    const flareOpacity = 0.38 + pulse * 0.62;
    const flareScale = 0.62 + pulse * 0.34;
    for (const fm of flareMats.current) {
      if (fm) fm.opacity = flareOpacity;
    }
    flareScaleRef.current = flareScale;
  });

  const flareScaleRef = useRef(0.75);
  // Exact vertex-measured projector bulb centers in heading space (incl. +0.09 model Z offset):
  //   Outer upper projector, Mid projector, Inner lower projector on BOTH +Z and mirrored -Z sides
  const headlightFlares: [number, number, number, number][] = [
    [-5.88, 1.034, 1.126, 0.78],
    [-5.93, 0.960, 0.906, 0.88],
    [-5.95, 0.760, 0.787, 0.66],
    [-5.88, 1.034, -1.126, 0.78],
    [-5.93, 0.960, -0.906, 0.88],
    [-5.95, 0.760, -0.787, 0.66],
  ];

  return (
    <group ref={pivot}>
      <group ref={heading}>
        <Shade x={0} y={0.026} z={0} w={14.2} h={4.8} strength={0.96} />
        <Shade x={0} y={0.03} z={0} w={12.4} h={3.2} strength={1} />
        <primitive object={model} position={[0, 0, 0.09]} />
        {/* Pulsing radial lens flares locked strictly onto each Zedone projector bulb */}
        {headlightFlares.map(([fx, fy, fz, fs], idx) => (
          <sprite key={idx} position={[fx, fy, fz]} scale={[fs, fs, 1]}>
            <spriteMaterial
              ref={(el) => {
                flareMats.current[idx] = el;
              }}
              map={flareTex}
              color="#fff9e6"
              transparent
              opacity={0.72}
              blending={T.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        ))}
        {/* Flashing forward LED headlamp road wash */}
        <primitive object={beamTarget} />
        <spotLight
          ref={beamLight}
          position={[-5.95, 0.92, 0]}
          target={beamTarget}
          angle={0.48}
          penumbra={0.65}
          distance={18}
          intensity={18}
          color="#fff9e8"
        />
      </group>
    </group>
  );
}

type PlacementRow = [number, number, number, number, number];
type ReceptionPlan = {
  placements: Record<string, PlacementRow[]>;
  centerpieces?: PlacementRow[];
  chairs?: PlacementRow[];
  stage?: PlacementRow;
  lights: [number, number, number, number][];
};

// garden.py models everything in metres relative to the entrance. Apply the GLB
// decode matrix after each placement, including the quantized template offset.
function assembleGarden(source: T.Group, plan: ReceptionPlan, grass: T.Texture) {
  const group = new T.Group();
  const transform = new T.Matrix4();
  source.updateMatrixWorld(true);
  // Ensure the lawn turf repeats seamlessly across the full event floor (fixes ClampToEdge vertical stripe stretching).
  grass.wrapS = grass.wrapT = T.RepeatWrapping;
  grass.flipY = false;
  grass.colorSpace = T.SRGBColorSpace;
  grass.anisotropy = 4;
  grass.needsUpdate = true;
  for (const [name, rows] of Object.entries(plan.placements)) {
    if (name === "Lawn") {
      // Unified seamless turf floor covering the entire event venue from tree line to tree line
      // (x in [-15, 21], d in [-2.5, 31.0]) with exact garden.py table shadows & warm lantern spill.
      const material = new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        toneMapped: false,
        map: grass,
        color: new T.Color(0.86, 0.94, 0.72),
      });
      const nx = 144;
      const ny = 134;
      const pos: number[] = [];
      const uvs: number[] = [];
      const cols: number[] = [];
      const idx: number[] = [];
      const c = new T.Color();
      for (let j = 0; j <= ny; j++) {
        const d = -2.5 + (33.5 * j) / ny;
        for (let i = 0; i <= nx; i++) {
          const x = -15 + (36 * i) / nx;
          const light = 0.71 + 0.12 * Math.sin(d * 3.8 + x) + 0.18 * Math.sin(x * 3.2 + d * 1.7) + 0.23 * Math.sin(0.56 * x + 0.4 * d);
          let shadow = light;
          for (const [u, v] of plan.placements.Banquet) {
            shadow *= 1 - 0.92 * Math.exp(-((x - u) ** 2 + (d - v) ** 2) * 0.58);
          }
          let warm = 0;
          for (const [u, v] of plan.placements.Lantern) {
            warm += Math.exp(-((x - u) ** 2 + (d - v) ** 2) * 8);
          }
          const edge = Math.min(
            1,
            1 - 0.34 * Math.max(0, (Math.abs(x - 2.5) - 10.5) / 8),
            1 - 0.30 * Math.max(0, (d - 24.5) / 6.5),
          );
          shadow *= Math.max(0.55, edge);
          c.setRGB(
            Math.min(1, 0.66 * shadow + warm),
            Math.min(1, shadow + 0.59 * warm),
            Math.max(0, 0.31 * shadow + warm * 0.16),
            T.SRGBColorSpace,
          );
          pos.push(x, 0, -d);
          uvs.push(x * 0.245, 1 - d * 0.245);
          cols.push(c.r, c.g, c.b);
        }
      }
      const stride = nx + 1;
      for (let j = 0; j < ny; j++) {
        const dMid = -2.5 + (33.5 * (j + 0.5)) / ny;
        const aisleX = 0.83 + 0.07 * dMid;
        for (let i = 0; i < nx; i++) {
          const xMid = -15 + (36 * (i + 0.5)) / nx;
          // Skip turf triangles strictly inside the red carpet footprint (from where lanterns start at d=6.26 to stage step).
          if (dMid > 6.32 && dMid < 20.55 && Math.abs(xMid - aisleX) < 1.66) continue;
          const a = j * stride + i;
          idx.push(a, a + 1, a + stride + 1, a, a + stride + 1, a + stride);
        }
      }
      const lawnGeo = new T.BufferGeometry();
      lawnGeo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      lawnGeo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      lawnGeo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
      lawnGeo.setIndex(idx);
      const lawnMesh = new T.Mesh(lawnGeo, material);
      lawnMesh.name = "Lawn";
      group.add(lawnMesh);
      continue;
    }
    const part = source.getObjectByName(name)?.getObjectByProperty("isMesh", true) as T.Mesh;
    const shared = { vertexColors: true, side: T.DoubleSide, toneMapped: false };
    const material = name === "Drapery" || name === "Firelight"
      ? new T.MeshBasicMaterial({ ...shared, color: name === "Firelight" ? new T.Color(2, 1.7, 1.7) : 0xffffff })
      : new T.MeshStandardMaterial({
        ...shared, roughness: name === "Lantern" ? .28 : .64, metalness: name === "Lantern" ? .42 : .06,
        color: new T.Color(1.13, 1.1, 1.03),
      });
    const batch = new T.InstancedMesh(part.geometry, material, rows.length);
    batch.name = name;
    rows.forEach(([x, depth, height, angle, scale], i) => {
      transform.makeRotationY(angle).scale(new T.Vector3(scale, scale, scale));
      transform.setPosition(x, height, -depth);
      batch.setMatrixAt(i, transform.multiply(part.matrixWorld));
    });
    group.add(batch);
  }
  return group;
}

// Instanced banquet centerpieces (decorative_set3.FBX optimized in centerpiece.py).
function assembleCenterpieces(source: T.Group, rows: PlacementRow[]) {
  const group = new T.Group();
  const transform = new T.Matrix4();
  source.updateMatrixWorld(true);
  const specs: Record<string, () => T.Material> = {
    Holder: () => new T.MeshStandardMaterial({
      color: "#e6b868",
      emissive: "#6e4b16",
      emissiveIntensity: 0.28,
      metalness: 0.86,
      roughness: 0.24,
      envMapIntensity: 1.6,
      side: T.DoubleSide,
    }),
    Wax: () => new T.MeshStandardMaterial({
      color: "#fbf5ea",
      emissive: "#ffdca6",
      emissiveIntensity: 0.34,
      roughness: 0.44,
      metalness: 0.0,
    }),
    Wick: () => new T.MeshStandardMaterial({
      color: "#1c1612",
      roughness: 0.92,
    }),
    Flame: () => new T.MeshBasicMaterial({
      color: new T.Color(3.0, 1.95, 0.82),
      toneMapped: false,
    }),
    Petals: () => new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.56,
      metalness: 0.02,
      emissive: "#ffe4c4",
      emissiveIntensity: 0.24,
      color: new T.Color(1.26, 1.22, 1.14),
      side: T.DoubleSide,
    }),
    Foliage: () => new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.58,
      metalness: 0.02,
      emissive: "#354b32",
      emissiveIntensity: 0.30,
      color: new T.Color(1.56, 1.66, 1.50),
      side: T.DoubleSide,
    }),
    Stems: () => new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.64,
      metalness: 0.02,
      emissive: "#283a1d",
      emissiveIntensity: 0.24,
      color: new T.Color(1.36, 1.44, 1.28),
      side: T.DoubleSide,
    }),
    Water: () => new T.MeshPhysicalMaterial({
      color: "#cfe6ee",
      metalness: 0.0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    Glass: () => new T.MeshPhysicalMaterial({
      color: "#f8fcff",
      metalness: 0.02,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  };
  for (const [name, createMaterial] of Object.entries(specs)) {
    const node = source.getObjectByName(name);
    const part = (node instanceof T.Mesh ? node : node?.getObjectByProperty("isMesh", true)) as T.Mesh | undefined;
    if (!part) continue;
    const batch = new T.InstancedMesh(part.geometry, createMaterial(), rows.length);
    batch.name = `Centerpiece_${name}`;
    rows.forEach(([x, depth, height, angle, scale], i) => {
      transform.makeRotationY(angle).scale(new T.Vector3(scale, scale, scale));
      transform.setPosition(x, height, -depth);
      batch.setMatrixAt(i, transform.multiply(part.matrixWorld));
    });
    group.add(batch);
  }
  return group;
}

// Instanced white draped banquet chairs (chair.FBX optimized in chair.py).
function assembleChairs(source: T.Group, rows: PlacementRow[]) {
  const transform = new T.Matrix4();
  source.updateMatrixWorld(true);
  const node = source.getObjectByName("Chair") ?? source;
  const part = (node instanceof T.Mesh ? node : node.getObjectByProperty("isMesh", true)) as T.Mesh;
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.0,
    emissive: "#ffefd6",
    emissiveIntensity: 0.24,
    color: new T.Color(1.15, 1.09, 1.00),
    side: T.DoubleSide,
  });
  const batch = new T.InstancedMesh(part.geometry, material, rows.length);
  batch.name = "Chairs";
  rows.forEach(([x, depth, height, angle, scale], i) => {
    transform.makeRotationY(angle).scale(new T.Vector3(scale, scale, scale));
    transform.setPosition(x, height, -depth);
    batch.setMatrixAt(i, transform.multiply(part.matrixWorld));
  });
  return batch;
}

type StageFlowerPlan = {
  parts: Record<string, { role: string; matrices: number[][] }>;
};

type StageTextures = {
  centerNormal: T.Texture;
  centerRough: T.Texture;
  wingNormal: T.Texture;
  wingRough: T.Texture;
  marbleNormal: T.Texture;
  marbleRough: T.Texture;
  flowerWhite: T.Texture;
  flowerRose: T.Texture;
  flowerLeaf: T.Texture;
  flowerLeafSpec: T.Texture;
  flowerStem: T.Texture;
};

// White-and-burgundy wedding stage + matching instanced floral garlands (127 instances from 4 deduplicated prototypes)
// wired with the packed PBR Normal/Roughness maps and flower diffuse/specular WebP textures.
function assembleStage(
  source: T.Group,
  row: PlacementRow,
  tex: StageTextures,
  flowerSource?: T.Group,
  flowerPlan?: StageFlowerPlan,
) {
  const [x, depth, height, angle, scale] = row;
  const group = new T.Group();
  group.name = "WeddingStage";
  group.position.set(x, height, -depth);
  group.rotation.y = angle;
  group.scale.setScalar(scale);

  for (const map of [tex.centerNormal, tex.centerRough, tex.wingNormal, tex.wingRough, tex.marbleNormal, tex.marbleRough, tex.flowerLeafSpec]) {
    map.flipY = false;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.colorSpace = T.NoColorSpace;
    map.needsUpdate = true;
  }
  for (const map of [tex.flowerWhite, tex.flowerRose, tex.flowerLeaf, tex.flowerStem]) {
    map.flipY = false;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
  }

  const specs: Record<string, () => T.Material> = {
    Deck: () => new T.MeshStandardMaterial({
      vertexColors: true,
      normalMap: tex.marbleNormal,
      normalScale: new T.Vector2(0.45, 0.45),
      roughnessMap: tex.marbleRough,
      roughness: 0.65,
      metalness: 0.04,
      emissive: "#ffe9cc",
      emissiveIntensity: 0.16,
      color: new T.Color(1.06, 1.02, 0.96),
      side: T.DoubleSide,
    }),
    Walls: () => new T.MeshStandardMaterial({
      vertexColors: true,
      normalMap: tex.wingNormal,
      normalScale: new T.Vector2(0.65, 0.65),
      roughnessMap: tex.wingRough,
      roughness: 0.95,
      metalness: 0.0,
      emissive: "#dce8d6",
      emissiveIntensity: 0.22,
      color: new T.Color(1.08, 1.12, 1.06),
      side: T.DoubleSide,
    }),
    Curtains: () => new T.MeshStandardMaterial({
      vertexColors: true,
      normalMap: tex.centerNormal,
      normalScale: new T.Vector2(0.65, 0.65),
      roughnessMap: tex.centerRough,
      roughness: 0.95,
      metalness: 0.0,
      emissive: "#f5ead6",
      emissiveIntensity: 0.24,
      color: new T.Color(1.12, 1.09, 1.04),
      side: T.DoubleSide,
    }),
    // Pleated stage curtains in all 5 arches (#601b25 deep burgundy velvet).
    Sage: () => new T.MeshStandardMaterial({
      vertexColors: false,
      color: "#601b25",
      emissive: "#380d14",
      emissiveIntensity: 0.36,
      roughness: 0.62,
      metalness: 0.04,
      side: T.DoubleSide,
    }),
    Gold: () => new T.MeshStandardMaterial({
      color: "#d4b77b",
      emissive: "#785820",
      emissiveIntensity: 0.34,
      metalness: 0.72,
      roughness: 0.22,
      envMapIntensity: 1.6,
      side: T.DoubleSide,
    }),
    Sofa: () => new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.02,
      emissive: "#fff0d6",
      emissiveIntensity: 0.28,
      color: new T.Color(1.16, 1.12, 1.06),
      side: T.DoubleSide,
    }),
    // Exact Maya aiStandardSurface8: [0.933, 0.778, 0.414], metalness 0.90, roughness 0.155
    HeroArch: () => new T.MeshPhysicalMaterial({
      color: "#eec66a",
      emissive: "#9c6d1b",
      emissiveIntensity: 0.38,
      metalness: 0.90,
      roughness: 0.16,
      clearcoat: 0.65,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.9,
      side: T.DoubleSide,
    }),
  };

  source.updateMatrixWorld(true);
  for (const [name, createMaterial] of Object.entries(specs)) {
    const node = source.getObjectByName(name);
    const part = (node instanceof T.Mesh ? node : node?.getObjectByProperty("isMesh", true)) as T.Mesh | undefined;
    if (!part) continue;
    const mesh = new T.Mesh(part.geometry, createMaterial());
    mesh.name = `Stage_${name}`;
    mesh.applyMatrix4(part.matrixWorld);
    group.add(mesh);
  }

  if (flowerSource && flowerPlan) {
    flowerSource.updateMatrixWorld(true);
    const flowerSpecs: Record<string, () => T.Material> = {
      White: () => new T.MeshStandardMaterial({
        map: tex.flowerWhite,
        color: new T.Color(1.12, 1.10, 1.06),
        emissive: "#fff0d6",
        emissiveIntensity: 0.26,
        roughness: 0.56,
        metalness: 0.0,
        side: T.DoubleSide,
      }),
      Blush: () => new T.MeshStandardMaterial({
        map: tex.flowerRose,
        color: new T.Color(1.08, 1.02, 1.04),
        emissive: "#c86c7a",
        emissiveIntensity: 0.16,
        roughness: 0.54,
        metalness: 0.0,
        side: T.DoubleSide,
      }),
      Leaf: () => new T.MeshStandardMaterial({
        map: tex.flowerLeaf,
        roughnessMap: tex.flowerLeafSpec,
        color: new T.Color(1.22, 1.28, 1.16),
        emissive: "#283c20",
        emissiveIntensity: 0.22,
        roughness: 0.72,
        metalness: 0.0,
        side: T.DoubleSide,
      }),
      Stem: () => new T.MeshStandardMaterial({
        map: tex.flowerStem,
        color: new T.Color(1.10, 1.08, 1.04),
        emissive: "#26211a",
        emissiveIntensity: 0.14,
        roughness: 0.76,
        metalness: 0.0,
        side: T.DoubleSide,
      }),
      Urn: () => new T.MeshStandardMaterial({
        color: "#f4efe6",
        emissive: "#ffe9cb",
        emissiveIntensity: 0.18,
        roughness: 0.42,
        metalness: 0.04,
        side: T.DoubleSide,
      }),
    };
    const mat4 = new T.Matrix4();
    for (const [partName, { role, matrices }] of Object.entries(flowerPlan.parts)) {
      const node = flowerSource.getObjectByName(partName);
      const part = (node instanceof T.Mesh ? node : node?.getObjectByProperty("isMesh", true)) as T.Mesh | undefined;
      if (!part || !matrices.length) continue;
      const createMat = flowerSpecs[role] ?? flowerSpecs.White;
      const batch = new T.InstancedMesh(part.geometry, createMat(), matrices.length);
      batch.name = `StageFlower_${partName}`;
      matrices.forEach((arr, i) => {
        mat4.fromArray(arr);
        batch.setMatrixAt(i, mat4.multiply(part.matrixWorld));
      });
      group.add(batch);
    }
  }

  return group;
}

// Plush textured velvet red carpet runner (from red-carpet.zip: alfombra_terciopelo.fbx) spanning the
// inner aisle from where the brass lanterns start (d = 6.26) to the curved marble stage step (d = 20.68).
function assembleRedCarpet(albedo: T.Texture, normal: T.Texture, rough: T.Texture, lanterns: PlacementRow[]) {
  for (const map of [albedo, normal, rough]) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    map.repeat.set(2.8, 11.5);
    map.colorSpace = map === albedo ? T.SRGBColorSpace : T.NoColorSpace;
    map.needsUpdate = true;
  }
  const width = 3.52;
  const dStart = 6.26;
  const dEnd = 20.68;
  const length = dEnd - dStart;
  const height = 0.026;
  const dMid = (dStart + dEnd) * 0.5;
  const xMid = 0.83 + 0.07 * dMid;
  const angle = -Math.atan(0.07);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const geo = new T.BoxGeometry(width, height, length, 24, 1, 72);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const wx = xMid + lx * cos + lz * sin;
    const wz = -dMid - lx * sin + lz * cos;
    const wd = -wz;
    const sideDist = width * 0.5 - Math.abs(lx);
    const endDist = Math.min(wd - dStart, dEnd - wd);
    const edgeAO = 0.72 + 0.28 * Math.min(1, sideDist / 0.22) * Math.min(1, endDist / 0.18);
    const centerWear = 0.90 + 0.10 * Math.min(1, Math.abs(lx) / 1.1);
    let spill = 0;
    for (const [lu, ld] of lanterns) {
      const dist2 = (wx - lu) ** 2 + (wd - ld) ** 2;
      spill += Math.exp(-dist2 * 1.45);
    }
    spill = Math.min(0.65, spill);
    const shade = edgeAO * centerWear;
    tmp.setRGB(
      Math.min(1, shade * 0.98 + spill * 0.48),
      Math.min(1, shade * 0.94 + spill * 0.30),
      Math.min(1, shade * 0.92 + spill * 0.10),
    );
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  const mat = new T.MeshPhysicalMaterial({
    map: albedo,
    normalMap: normal,
    normalScale: new T.Vector2(2.2, 2.2),
    roughnessMap: rough,
    roughness: 1.0,
    metalness: 0.0,
    sheen: 0.22,
    sheenColor: new T.Color("#7d1822"),
    sheenRoughness: 0.90,
    vertexColors: true,
    color: new T.Color(0.58, 0.16, 0.18),
    emissive: new T.Color("#220305"),
    emissiveIntensity: 0.04,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = "RedCarpet";
  mesh.position.set(xMid, height * 0.5 + 0.002, -dMid);
  mesh.rotation.y = angle;
  mesh.receiveShadow = true;
  return mesh;
}

// Luxury multi-layer 3D wedding reception canopy (from build_reception_canopy.py / reception_canopy.blend).
function assembleCanopy(source: T.Group) {
  const group = new T.Group();
  group.name = "ReceptionCanopy";
  group.position.set(1.75, 0.0, -13.0);
  group.rotation.y = -Math.atan(0.07);
  group.scale.set(0.94, 1.06, 0.94);

  const specs: Record<string, () => T.Material> = {
    Fabric_OuterDrape: () => new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.0,
      sheen: 0.45,
      sheenColor: new T.Color("#ffe5bd"),
      sheenRoughness: 0.68,
      emissive: new T.Color("#ffcf91"),
      emissiveIntensity: 0.42,
      color: new T.Color(1.06, 1.00, 0.90),
      side: T.DoubleSide,
    }),
    Fabric_InnerSwags: () => new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.54,
      metalness: 0.0,
      sheen: 0.52,
      sheenColor: new T.Color("#ffdca6"),
      sheenRoughness: 0.60,
      emissive: new T.Color("#ffbe73"),
      emissiveIntensity: 0.44,
      color: new T.Color(1.08, 0.98, 0.85),
      side: T.DoubleSide,
    }),
    Metal_Frame: () => new T.MeshStandardMaterial({
      color: "#d4a64a",
      emissive: "#6b4714",
      emissiveIntensity: 0.24,
      metalness: 0.86,
      roughness: 0.26,
      envMapIntensity: 1.5,
      side: T.DoubleSide,
    }),
    Poles_Support: () => new T.MeshStandardMaterial({
      vertexColors: true,
      color: new T.Color(1.12, 1.02, 0.84),
      emissive: "#5e3e12",
      emissiveIntensity: 0.24,
      metalness: 0.78,
      roughness: 0.28,
      envMapIntensity: 1.5,
    }),
    Lights_LEDStrip: () => new T.MeshBasicMaterial({
      color: new T.Color(2.4, 1.55, 0.56),
      toneMapped: false,
    }),
    Lights_StringBulbs: () => new T.MeshBasicMaterial({
      color: new T.Color(2.8, 2.05, 0.98),
      toneMapped: false,
    }),
    Chandelier_Rings: () => new T.MeshBasicMaterial({
      color: new T.Color(2.6, 1.75, 0.62),
      toneMapped: false,
    }),
    Chandelier_Greenery: () => new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.0,
      emissive: "#1f3213",
      emissiveIntensity: 0.26,
      color: new T.Color(1.18, 1.24, 1.08),
      side: T.DoubleSide,
    }),
    Chandelier_Flowers: () => new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.0,
      emissive: "#fff0d6",
      emissiveIntensity: 0.34,
      color: new T.Color(1.12, 1.08, 1.00),
      side: T.DoubleSide,
    }),
    Chandelier_Crystals: () => new T.MeshPhysicalMaterial({
      color: "#fff7e8",
      emissive: new T.Color("#ffcf75"),
      emissiveIntensity: 0.95,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
      toneMapped: false,
    }),
  };

  source.updateMatrixWorld(true);
  for (const [name, createMat] of Object.entries(specs)) {
    const node = source.getObjectByName(name);
    const part = (node instanceof T.Mesh ? node : node?.getObjectByProperty("isMesh", true)) as T.Mesh | undefined;
    if (!part) continue;
    const mesh = new T.Mesh(part.geometry, createMat());
    mesh.name = name;
    mesh.applyMatrix4(part.matrixWorld);
    group.add(mesh);
  }
  return group;
}

// Instanced 3D manicured grass tufts built from 24-grass.rar (Grass.blend: grass1..grass4).
function assembleGrassLawn(source: T.Group, rows: [number, number, number, number][], bladeTex: T.Texture) {
  bladeTex.flipY = false;
  bladeTex.colorSpace = T.SRGBColorSpace;
  bladeTex.needsUpdate = true;
  source.updateMatrixWorld(true);
  const node = source.getObjectByName("GrassClump") ?? source;
  const part = (node instanceof T.Mesh ? node : node.getObjectByProperty("isMesh", true)) as T.Mesh;
  const material = new T.MeshStandardMaterial({
    map: bladeTex,
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.0,
    emissive: "#233614",
    emissiveIntensity: 0.24,
    color: new T.Color(1.08, 1.14, 0.88),
    side: T.DoubleSide,
  });
  const batch = new T.InstancedMesh(part.geometry, material, rows.length);
  batch.name = "GrassLawnClumps";
  const transform = new T.Matrix4();
  const tint = new T.Color();
  rows.forEach(([x, depth, angle, scale], i) => {
    transform.makeRotationY(angle).scale(new T.Vector3(scale, scale, scale));
    transform.setPosition(x, 0.0, -depth);
    batch.setMatrixAt(i, transform.multiply(part.matrixWorld));
    const v = 0.84 + 0.30 * ((Math.sin(x * 1.9 + depth * 1.3) + 1) * 0.5);
    tint.setRGB(v * 0.96, v, v * 0.82);
    batch.setColorAt(i, tint);
  });
  batch.instanceMatrix.needsUpdate = true;
  if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  return batch;
}

export function Reception({ rig }: Control) {
  const { scene } = useLoader(GLTFLoader, "/journey/kerala/reception.glb");
  const { scene: centerpieceScene } = useLoader(GLTFLoader, "/journey/kerala/centerpiece.glb");
  const { scene: chairScene } = useLoader(GLTFLoader, "/journey/kerala/chair.glb");
  const { scene: stageScene } = useLoader(GLTFLoader, "/journey/kerala/stage.glb");
  const { scene: stageFlowerScene } = useLoader(GLTFLoader, "/journey/kerala/stage_flowers.glb");
  const { scene: grassClumpScene } = useLoader(GLTFLoader, "/journey/kerala/grass_clump.glb");
  const { scene: canopyScene } = useLoader(GLTFLoader, "/journey/kerala/canopy.glb");
  const raw = useLoader(T.FileLoader, "/journey/kerala/reception.json") as string;
  const rawFlowers = useLoader(T.FileLoader, "/journey/kerala/stage_flowers.json") as string;
  const rawGrass = useLoader(T.FileLoader, "/journey/kerala/grass_lawn.json") as string;
  const grass = useTexture("/journey/kerala/blades.webp");
  const grassBlade = useTexture("/journey/kerala/grass_blade_1.webp");
  const [carpetAlbedo, carpetNormal, carpetRough] = useTexture([
    "/journey/kerala/carpet/albedo.webp",
    "/journey/kerala/carpet/normal.webp",
    "/journey/kerala/carpet/rough.webp",
  ]);
  const [
    centerNormal,
    centerRough,
    wingNormal,
    wingRough,
    marbleNormal,
    marbleRough,
    flowerWhite,
    flowerRose,
    flowerLeaf,
    flowerLeafSpec,
    flowerStem,
  ] = useTexture([
    "/journey/kerala/stage/center_normal.webp",
    "/journey/kerala/stage/center_rough.webp",
    "/journey/kerala/stage/wing_normal.webp",
    "/journey/kerala/stage/wing_rough.webp",
    "/journey/kerala/stage/marble_normal.webp",
    "/journey/kerala/stage/marble_rough.webp",
    "/journey/kerala/stage/flower_white.webp",
    "/journey/kerala/stage/flower_rose.webp",
    "/journey/kerala/stage/flower_leaf.webp",
    "/journey/kerala/stage/flower_leaf_spec.webp",
    "/journey/kerala/stage/flower_stem.webp",
  ]);
  const stageTextures = useMemo<StageTextures>(() => ({
    centerNormal,
    centerRough,
    wingNormal,
    wingRough,
    marbleNormal,
    marbleRough,
    flowerWhite,
    flowerRose,
    flowerLeaf,
    flowerLeafSpec,
    flowerStem,
  }), [centerNormal, centerRough, wingNormal, wingRough, marbleNormal, marbleRough, flowerWhite, flowerRose, flowerLeaf, flowerLeafSpec, flowerStem]);
  const plan = useMemo(() => JSON.parse(raw) as ReceptionPlan, [raw]);
  const flowerPlan = useMemo(() => JSON.parse(rawFlowers) as StageFlowerPlan, [rawFlowers]);
  const grassRows = useMemo(() => JSON.parse(rawGrass) as [number, number, number, number][], [rawGrass]);
  const pieces = useMemo(() => assembleGarden(scene, plan, grass), [scene, plan, grass]);
  const grassLawn = useMemo(() => assembleGrassLawn(grassClumpScene, grassRows, grassBlade), [grassClumpScene, grassRows, grassBlade]);
  const redCarpet = useMemo(
    () => assembleRedCarpet(carpetAlbedo, carpetNormal, carpetRough, plan.placements.Lantern ?? []),
    [carpetAlbedo, carpetNormal, carpetRough, plan],
  );
  const canopy = useMemo(() => assembleCanopy(canopyScene), [canopyScene]);
  const centerpieces = useMemo(
    () => (plan.centerpieces?.length ? assembleCenterpieces(centerpieceScene, plan.centerpieces) : null),
    [centerpieceScene, plan],
  );
  const chairs = useMemo(
    () => (plan.chairs?.length ? assembleChairs(chairScene, plan.chairs) : null),
    [chairScene, plan],
  );
  const stage = useMemo(
    () => (plan.stage ? assembleStage(stageScene, plan.stage, stageTextures, stageFlowerScene, flowerPlan) : null),
    [stageScene, plan, stageTextures, stageFlowerScene, flowerPlan],
  );
  const garden = useRef<T.Group>(null!);
  const lamps = useRef<T.ShaderMaterial>(null!);
  const bulbs = useMemo(() => {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(plan.lights.flatMap(([x, d, h]) => [x, h, -d]), 3));
    geometry.setAttribute("radius", new T.Float32BufferAttribute(plan.lights.map(row => row[3]), 1));
    return geometry;
  }, [plan]);
  useEffect(() => () => {
    for (const batch of pieces.children) {
      if (batch instanceof T.InstancedMesh) {
        batch.dispose();
        batch.material.dispose();
      } else if (batch instanceof T.Mesh) {
        batch.geometry.dispose();
        (batch.material as T.Material).dispose();
      }
    }
    if (centerpieces) {
      for (const batch of centerpieces.children) {
        if (batch instanceof T.InstancedMesh) {
          batch.dispose();
          batch.material.dispose();
        }
      }
    }
    if (chairs) {
      chairs.dispose();
      (chairs.material as T.Material).dispose();
    }
    if (stage) {
      for (const child of stage.children) {
        if (child instanceof T.InstancedMesh) {
          child.dispose();
          (child.material as T.Material).dispose();
        } else if (child instanceof T.Mesh) {
          (child.material as T.Material).dispose();
        }
      }
    }
    grassLawn.dispose();
    (grassLawn.material as T.Material).dispose();
    redCarpet.geometry.dispose();
    (redCarpet.material as T.Material).dispose();
    for (const child of canopy.children) {
      if (child instanceof T.Mesh) {
        (child.material as T.Material).dispose();
      }
    }
    bulbs.dispose();
  }, [pieces, centerpieces, chairs, stage, grassLawn, redCarpet, canopy, bulbs]);
  useFrame(({ gl }, dt) => {
    const p = rig.current.progress;
    const show = ease(.62, .712, p);
    garden.current.visible = show > 0;
    garden.current.position.y = ground - .087 - (1 - show) * 9;
    const u = lamps.current.uniforms;
    if (!rig.current.paused) u.time.value += Math.min(dt, .06);
    u.on.value = ease(.66, .754, p);
    u.height.value = gl.domElement.height;
  });
  return (
    <group ref={garden} position={[0, ground, -77]}>
      <primitive object={pieces} />
      <primitive object={grassLawn} />
      <primitive object={redCarpet} />
      <primitive object={canopy} />
      {centerpieces && <primitive object={centerpieces} />}
      {chairs && <primitive object={chairs} />}
      {stage && <primitive object={stage} />}
      <pointLight position={[1.75, 2.8, -13.0]} intensity={42} color="#ffd794" distance={22} />
      <pointLight position={[2.4, 3.6, -21.2]} intensity={38} color="#ffe4bc" distance={16} />
      <pointLight position={[2.87, 2.1, -15.7]} intensity={29} color="#ffcf85" distance={8} />
      <pointLight position={[3.91, 2.6, -7.56]} intensity={26} color="#ffdaab" distance={14} />
      <pointLight position={[-2.3, 2.6, -10.5]} intensity={18} color="#ffce93" distance={12} />
      <points geometry={bulbs}>
        <shaderMaterial
          ref={lamps}
          transparent
          blending={T.AdditiveBlending}
          depthWrite={false}
          uniforms={{ time: { value: 0 }, on: { value: 0 }, height: { value: 1 } }}
          vertexShader={`uniform float time,on,height;attribute float radius;varying float amount;
            void main(){
              vec4 mv=modelViewMatrix*vec4(position,1.);
              gl_Position=projectionMatrix*mv;
              amount=on*(.88+.12*sin(time*1.9+position.x*4.+position.z));
              gl_PointSize=clamp(radius*height*19./max(.15,-mv.z),3.,180.);
            }`}
          fragmentShader={`varying float amount;
            void main(){
              float d=length(gl_PointCoord-.5);
              float flare=exp(-d*10.)+.54*exp(-d*d*112.);
              gl_FragColor=vec4(1.,.48,.098,amount*flare);
            }`}
        />
      </points>
    </group>
  );
}
