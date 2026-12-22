"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { useTexture } from "@react-three/drei/core/Texture";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { roadCenter, laneWidth } from "./flight";
import type { Control } from "./satin";

const root = "/journey/kerala/";
type RecordRow = [number, number, number, number, number, number, number];
// Maximum draw distance and optional transition to the low-detail prototype, in metres.
const ranges: Record<string, [number, number?]> = {
  Coconut: [92, 33], Areca: [86, 30], Canopy: [95, 29],
  Shrub: [42], Banana: [39], Fern: [19], Vine: [22], Boulder: [31], Litter: [14],
};

function prototypeMesh(scene: T.Group, name: string) {
  const group = scene.getObjectByName(name);
  const mesh = group?.getObjectByProperty("isMesh", true) as T.Mesh;
  mesh.updateWorldMatrix(true, false);
  return mesh;
}

// Reception venue clear zone (drapery poles x in [-8, 9], tables, stage x in [-3.8, 8.6], d up to stage back wall).
function inVenue(x: number, z: number) {
  return x > -11.5 && x < 15.8 && z > -104.8 && z < -74.5;
}

// Each plant is a connected grid in the merged mesh. Exclude the whole
// grid if it enters the venue, so isolated leaves cannot float over the tent.
function stripVenueCutouts(source: T.Mesh) {
  const src = source.geometry;
  const idx = src.getIndex();
  const pos = src.getAttribute("position");
  if (!idx || !pos) return src;
  const neighbors: number[][] = Array.from({ length: pos.count }, () => []);
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
    neighbors[a].push(b, c);
    neighbors[b].push(a);
    neighbors[c].push(a);
  }
  const point = new T.Vector3();
  const excluded = new Set<number>();
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).applyMatrix4(source.matrixWorld);
    if (inVenue(point.x, point.z)) excluded.add(i);
  }
  // Set iteration also visits newly added vertices, filling each connected grid.
  for (const i of excluded) {
    for (const neighbor of neighbors[i]) excluded.add(neighbor);
  }
  const kept: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    if (!excluded.has(idx.getX(i))) kept.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
  }
  const geo = src.clone();
  geo.setIndex(kept);
  return geo;
}

function forest(near: T.Group, low: T.Group, layout: string, atlas: T.Texture, cliff: T.Texture, software: boolean) {
  const breeze = { value: 0 };
  const material = new T.MeshBasicMaterial({
    map: atlas, alphaTest: 0.32, side: T.DoubleSide, vertexColors: true,
    toneMapped: false,
  });
  // The quantized GLB is decoded once per prototype. The shader works in local metres.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader = "uniform float breeze;\nattribute float flex;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       vec3 site = (instanceMatrix * vec4(transformed, 1.)).xyz;
       float canopy = smoothstep(-3., 6., site.y);
       float gaps = sin(site.x * 1.7 + site.z) * sin(site.z * 2.1 - site.y);
       vColor.rgb *= mix(vec3(.66,.77,.84),vec3(1.32,1.18,.95),clamp(canopy + gaps * .29,0.,1.));
       float phase = dot(instanceMatrix[3].xz,vec2(.63,.48)) + position.z*.61;
       transformed.xz += flex * vec2(sin(phase+breeze*1.13)+.28*sin(phase*2.2+breeze*2.73),
                                     .38*cos(phase+breeze*1.47));`,
    );
  };
  const rockMaterial = new T.MeshLambertMaterial({
    map: cliff, vertexColors: true, side: T.DoubleSide,
  });
  const group = new T.Group();
  const placements: Record<string, RecordRow[]> = JSON.parse(layout);
  const dummy = new T.Object3D();
  const batches = Object.entries(placements).map(([name, rows]) => {
    const [maxDistance, transition] = ranges[name];
    const limit = software && name === "Canopy" ? 48 : maxDistance;
    function batch(scene: T.Group, id: string) {
      const model = prototypeMesh(scene, id);
      const geometry = model.geometry.clone();
      const points = geometry.getAttribute("position");
      const positions = new T.Float32BufferAttribute(new Float32Array(points.count * 3), 3);
      const weights = new Float32Array(points.count);
      const v = new T.Vector3();
      const palm = name === "Areca" || name === "Coconut";
      for (let i = 0; i < points.count; i++) {
        v.fromBufferAttribute(points, i).applyMatrix4(model.matrixWorld);
        positions.setXYZ(i, v.x, v.y, v.z);
        if (name === "Boulder" || name === "Litter") continue;
        const reach = palm ? T.MathUtils.smoothstep(Math.hypot(v.x, v.z), 1.4, 3) : 1;
        weights[i] = reach * Math.min(.145, Math.max(v.y, 0) * .032);
      }
      geometry.setAttribute("position", positions);
      geometry.setAttribute("flex", new T.BufferAttribute(weights, 1));
      geometry.computeBoundingSphere();
      const mesh = new T.InstancedMesh(geometry, name === "Boulder" ? rockMaterial : material, rows.length);
      mesh.name = id;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false; // Each instance is tested against the current frustum below.
      group.add(mesh);
      return mesh;
    }
    const high = batch(near, name);
    const far = transition ? batch(low, name + "Low") : null;
    const items = rows.filter((r, i) => r[2] <= -3.5 && !(
      // Keep the entire reception venue (tent, tables, lawn, and stage) clear of trees, palms, bananas, and bushes.
      name !== "Boulder" && name !== "Litter" && inVenue(r[0], r[2])
    ) && !(
      // Keep the wedding stage arch, sofa, and wing walls clear of intruding rear trunks/foliage.
      (name === "Canopy" || name === "Shrub") && r[0] > -4.8 && r[0] < 9.6 && r[2] > -107.0 && r[2] < -98.0
    ) && (!software || (
      name === "Canopy" ? i % 5 === 0 : name === "Shrub" ? i % 3 === 0 : name === "Vine" || name === "Fern" ? i % 2 === 0 : true
    ))).map(([x, y, z, rotation, scale, stretch, value]) => {
      dummy.position.set(x, y, z);
      dummy.rotation.y = rotation;
      dummy.scale.set(scale, scale * stretch, scale);
      dummy.updateMatrix();
      const matrix = dummy.matrix.clone();
      const bounds = high.geometry.boundingSphere!.clone();
      if (far) bounds.union(far.geometry.boundingSphere!);
      bounds.radius += .2;
      bounds.applyMatrix4(matrix);
      return { matrix, bounds, tint: new T.Color(value * .74, value * .8, .69 * value) };
    });
    return { items, high, far, limit, transition };
  });
  const frustum = new T.Frustum();
  const projection = new T.Matrix4();
  function update(camera: T.Camera, dt: number, dusk: number) {
    material.color.setRGB(1 - dusk * .43, 1 - dusk * .53, 1 - dusk * .58);
    breeze.value += Math.min(dt, .06);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const { items, high, far, limit, transition } of batches) {
      high.count = 0;
      if (far) far.count = 0;
      for (const { matrix, bounds, tint } of items) {
        const distance = bounds.center.distanceToSquared(camera.position);
        if (distance > limit * limit || !frustum.intersectsSphere(bounds)) continue;
        const mesh = far && transition && distance > transition * transition * (software ? .4 : 1) ? far : high;
        mesh.setMatrixAt(mesh.count, matrix);
        mesh.setColorAt(mesh.count++, tint);
      }
      for (const mesh of [high, far]) {
        if (!mesh) continue;
        mesh.visible = !!mesh.count;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
  }
  function dispose() {
    for (const mesh of group.children as T.InstancedMesh[]) {
      mesh.dispose();
      mesh.geometry.dispose();
    }
    material.dispose();
    rockMaterial.dispose();
  }
  return { group, update, dispose };
}

export function Kerala({ rig, software }: Control & { software: boolean }) {
  const [near, far, terrain] = useLoader(GLTFLoader, ["nursery", "distant", "banks"].map(n => root + n + ".glb"));
  const layout = useLoader(T.FileLoader, root + "groves.json") as string;
  const [atlas, earth, grass, normal, rough] = useTexture(
    ["leaves", "laterite", "meadow", "normal", "rough"].map(n => root + n + ".webp"),
  );
  const palms = useTexture("/journey/grove.webp");
  const ginger = useTexture(root + "understory.webp");
  const [blades, cliff] = useTexture(["blades", "cliff"].map(n => root + n + ".webp"));
  const [cocos, musa] = useTexture([root + "cocos.webp", root + "musa.webp"]);
  const accents = useMemo(() => {
    return ([["Malabar", cocos], ["Musa", musa]] as const).map(([id, image]) => {
      const map = image;
      map.flipY = false;
      map.colorSpace = T.SRGBColorSpace;
      map.needsUpdate = true;
      const mesh = prototypeMesh(terrain.scene, id);
      return { mesh, geometry: stripVenueCutouts(mesh), map };
    });
  }, [cocos, musa, terrain]);
  useEffect(() => () => {
    for (const { mesh, geometry } of accents) {
      if (geometry !== mesh.geometry) geometry.dispose();
    }
  }, [accents]);
  const grove = useMemo(() => {
    for (const map of [atlas, earth, grass, normal, rough, blades, cliff]) {
      map.flipY = false;
      map.anisotropy = software ? 1 : map === atlas ? 2 : 4;
      if (map !== atlas) map.wrapS = map.wrapT = T.RepeatWrapping;
      if (map !== normal && map !== rough) map.colorSpace = T.SRGBColorSpace;
      map.needsUpdate = true;
    }
    return forest(near.scene, far.scene, layout, atlas, cliff, software);
  }, [near, far, layout, atlas, earth, grass, normal, rough, blades, cliff, software]);
  const backdrop = useMemo(() => {
    palms.colorSpace = T.SRGBColorSpace;
    // Photographic groups break up the far canopy and hide the outer edge of the terrain.
    const map = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
      map: palms, alphaTest: .39, toneMapped: false, side: T.DoubleSide,
    }), 55);
    const place = new T.Object3D();
    for (let i = 0; i < map.count; i++) {
      const d = i >= 48 ? 74 + (i - 48) * 3 : i < 38 ? 6 + i * 2.47 : 109 + 2 * Math.sin(i);
      const side = i % 2 ? 1 : -1;

      const h = 10.5 + 3.7 * Math.sin(i * 1.83);
      // Leave clearance for the width of each cutout, including turns in the road.
      const x = i >= 48 ? 14 + (i - 48) * 2.7 : i < 38
        ? roadCenter(d) + side * (laneWidth + .48 * h + 1.7 + 1.35 * Math.cos(3.76 * i))
        : (i - 43) * 5.2;
      const openSide = i < 38 && side > 0 && d > 42 && d < 77;
      // Keep the road-side backdrop palm cutouts outside the reception venue canopy and stage.
      const venueClear = i < 38 && d > 74 ? side * 9.5 : 0;
      place.position.set(x + (openSide ? 7 : 0) + venueClear, -4.38 + h * .46 - (openSide ? 6.8 : 0), -d);
      place.rotation.y = -.46 * side;
      place.scale.set(side * h * .84, h, 1);
      place.updateMatrix();
      map.setMatrixAt(i, place.matrix);
      map.setColorAt(i, new T.Color().setScalar(.36 + .28 * Math.cos(i) ** 2));
    }
    return map;
  }, [palms]);
  useEffect(() => () => {
    backdrop.dispose();
    backdrop.geometry.dispose();
    backdrop.material.dispose();
  }, [backdrop]);
  const verge = useMemo(() => ({value: 0}), []);
  const forestGroup = useMemo(() => new T.Group(), []);
  useFrame(() => {
    forestGroup.visible = true;
    verge.value = T.MathUtils.smoothstep(rig.current.progress, .37, .49);
    const dusk = T.MathUtils.smoothstep(rig.current.progress, .62, .94);
    backdrop.material.color.setRGB(1-.31*dusk, 1-.48*dusk, 1-.49*dusk);
  });
  ginger.colorSpace = T.SRGBColorSpace;
  ginger.flipY = false;
  const guard = useMemo(() => prototypeMesh(terrain.scene, "Guard"), [terrain]);
  const wild = useMemo(() => prototypeMesh(terrain.scene, "WildGinger"), [terrain]);
  const bank = useMemo(() => prototypeMesh(terrain.scene, "Bank"), [terrain]);
  useEffect(() => grove.dispose, [grove]);
  useFrame(({ camera }, dt) => grove.update(camera, rig.current.paused ? 0 : dt, T.MathUtils.smoothstep(rig.current.progress, .62, .94)));
  return (
    <primitive object={forestGroup}>
      <primitive object={grove.group} />
      <primitive object={backdrop} />
      {accents.map(({ mesh, geometry, map }) => (
        <mesh key={mesh.uuid} geometry={geometry} matrix={mesh.matrixWorld} matrixAutoUpdate={false}>
          <meshBasicMaterial map={map} alphaTest={.32} color="#e2e3d2" toneMapped={false} side={T.DoubleSide} />
        </mesh>
      ))}
      <mesh geometry={guard.geometry} matrix={guard.matrixWorld} matrixAutoUpdate={false}>
        <meshStandardMaterial vertexColors map={atlas} color="#e8e6dc" roughness={.81} side={T.DoubleSide} />
      </mesh>
      <mesh geometry={wild.geometry} matrix={wild.matrixWorld} matrixAutoUpdate={false}>
        <meshBasicMaterial map={ginger} alphaTest={.4} color="#cbd3b5" toneMapped={false} side={T.DoubleSide} />
      </mesh>
      <mesh geometry={bank.geometry} matrix={bank.matrixWorld} matrixAutoUpdate={false}>
        <meshStandardMaterial map={earth} roughnessMap={rough} normalMap={normal} normalScale={[.56, .56]}
          vertexColors side={T.DoubleSide}
          onBeforeCompile={(shader) => {
            shader.uniforms.verge = verge;
            shader.uniforms.crown = { value: palms };
            shader.uniforms.meadow = { value: grass };
            shader.uniforms.blades = { value: blades };
            shader.uniforms.cliff = { value: cliff };
            // Use the dequantized site position. Project up the steep face so
            // horizontal soil coordinates cannot stretch into vertical streaks.
            shader.vertexShader = "varying vec3 siteMeters;\n" + shader.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\nsiteMeters = (modelMatrix * vec4(transformed,1.)).xyz;",
            );
            shader.fragmentShader = `
              uniform float verge;
              uniform sampler2D meadow, blades, cliff, crown;
              varying vec3 siteMeters;
            ` + shader.fragmentShader.replace(
              "#include <color_fragment>",
              `vec2 groundUV = vMapUv;
               vec3 variation = texture2D(meadow,groundUV*.31 + vec2(.41,.15)).rgb;
               vec2 hillside = vec2(-siteMeters.z,siteMeters.y-.48*siteMeters.x);
               hillside *= vec2(.246,.291);
               vec3 ledge = texture2D(cliff,hillside + .14*variation.rg).rgb;
               vec3 tips = texture2D(blades,groundUV*1.19 + .12*variation.gb).rgb;
               vec3 coarse = texture2D(blades,groundUV.yx*.43).rgb;
               float cover = smoothstep(.23,.76,vColor.r + (variation.g-.17)*.7);
               cover = mix(.97,cover,verge);
               // A pair of uneven wheel tracks following the same bend as the road.
               float bend = 1. + 2.65 * sin((-siteMeters.z - 54.) * .166);
               float offset = abs(siteMeters.x - bend + .54 * (variation.r - .15) + .08 * sin(siteMeters.z * 1.1));
               float track = 1. - smoothstep(.05, .55, abs(offset - .88) + tips.g * .85);
               track *= 1. - smoothstep(.04,.21,coarse.g + .025 * sin(siteMeters.z));
               cover *= 1. - (1. - verge) * (.5 * track + .15 * (1. - smoothstep(1., 2., offset)));
               vec3 soil = diffuseColor.rgb * vec3(.46,.39,.35);
               vec3 greens = mix(tips,coarse,.35) * vec3(.86,.92,.85);
               float slope = smoothstep(.16,.88,vColor.b + (variation.r-.15)*.51);
               vec3 surface = mix(mix(soil,greens,cover),ledge*1.16,slope);
               // Project soft palm silhouettes in metres, so the patches of sunlight
               // stay on the ground when the camera travels through the canopy.
               vec2 spot = siteMeters.xz - siteMeters.y * vec2(.71, .86);
               vec2 shadeUV = mat2(.76,.65,-.65,.76) * spot / vec2(11.,16.);
               shadeUV = fract(shadeUV + variation.rg * .035);
               vec2 border = min(shadeUV, 1. - shadeUV);
               float shade = texture2D(crown,shadeUV,2.1).a * smoothstep(.0,.12,min(border.x,border.y));
               vec3 light = mix(vec3(1.13,1.04,.9),vec3(.43,.53,.64),shade);
               diffuseColor.rgb = surface * light * (.24+.76*vColor.g) * (.82+1.19*variation.g);`,
            );
          }}
        />
      </mesh>
    </primitive>
  );
}
