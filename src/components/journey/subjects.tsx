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

type ReceptionPlan = {
  placements: Record<string, [number, number, number, number, number][]>;
  lights: [number, number, number, number][];
};

// garden.py models everything in metres relative to the entrance. Apply the GLB
// decode matrix after each placement, including the quantized template offset.
function assembleGarden(source: T.Group, plan: ReceptionPlan, grass: T.Texture) {
  const group = new T.Group();
  const transform = new T.Matrix4();
  source.updateMatrixWorld(true);
  for (const [name, rows] of Object.entries(plan.placements)) {
    const part = source.getObjectByName(name)?.getObjectByProperty("isMesh", true) as T.Mesh;
    const shared = { vertexColors: true, side: T.DoubleSide, toneMapped: false };
    const material = name === "Lawn"
      ? new T.MeshBasicMaterial({ ...shared, map: grass, color: new T.Color(1.32, 1.45, 1.03) })
      : name === "Drapery" || name === "Firelight"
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

export function Reception({ rig }: Control) {
  const { scene } = useLoader(GLTFLoader, "/journey/kerala/reception.glb");
  const raw = useLoader(T.FileLoader, "/journey/kerala/reception.json") as string;
  const grass = useTexture("/journey/kerala/blades.webp");
  const plan = useMemo(() => JSON.parse(raw) as ReceptionPlan, [raw]);
  const pieces = useMemo(() => assembleGarden(scene, plan, grass), [scene, plan, grass]);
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
      }
    }
    bulbs.dispose();
  }, [pieces, bulbs]);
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
