"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { useRainMaps } from "./rain";
import { cameraPose } from "./flight";
import { ease } from "./timeline";
import type { Control } from "./satin";

// The road, glass and polished stone share the same horizon. Build the reflection
// panorama once from the local sky and transparent palms already used by the road.
function daylight(gl: T.WebGLRenderer, palms: T.Texture, hills: T.Texture) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, "#86b9e2");
  sky.addColorStop(0.41, "#fff6df");
  sky.addColorStop(0.52, "#787e6a");
  sky.addColorStop(0.61, "#41443c");
  sky.addColorStop(1, "#272624");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 2; i++) {
    ctx.drawImage(hills.image as HTMLImageElement, i * 512, 164, 512, 117);
  }
  for (let i = -1; i <= 8; i++) {
    const height = 142 + 48 * Math.cos(i * Math.PI * .75);
    ctx.drawImage(palms.image as HTMLImageElement, i * 128 - 20, 282 - height, 164, height);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const generator = new T.PMREMGenerator(gl);
  const map = generator.fromEquirectangular(texture);
  generator.dispose();
  texture.dispose();
  return map;
}

export function CameraRig({ rig }: Control) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const light = useRef<T.DirectionalLight>(null!);
  const drift = useRef(0);
  const [, palms, hills] = useRainMaps();
  const shadowRegion = useRef("");
  useEffect(() => {
    const map = daylight(gl, palms, hills);
    scene.environment = map.texture;
    invalidate();
    rig.current.invalidate = invalidate;
    return () => {
      scene.environment = null;
      map.dispose();
      delete rig.current.invalidate;
    };
  }, [gl, scene, rig, invalidate, palms, hills]);
  useFrame((_, dt) => {
    const { progress: p, x, y, paused } = rig.current;
    if (!paused) drift.current += Math.min(dt, 0.06);
    const pose = cameraPose(p, size.width / size.height);
    const sway = ease(0.008, 0.08, p);
    const c = camera as T.PerspectiveCamera;
    const dx = (x * 0.36 + Math.sin(drift.current * 0.46) * 0.035) * sway;
    const dy = (-y * 0.19 + 0.021 * Math.cos(drift.current * 0.6)) * sway;
    c.position.set(pose.x + dx, pose.y + dy, pose.z);
    c.lookAt(pose.x + pose.pan * 10, pose.y + pose.tilt * 10, pose.z - 10);
    c.fov = pose.fov;
    c.updateProjectionMatrix();
    const reception = ease(.64, .78, p);
    gl.toneMappingExposure = 1 - .16 * reception;
    scene.environmentIntensity = .6 - .18 * reception;
    const sun = light.current;
    sun.color.setRGB(1, .89 - .12 * reception, .73 - .21 * reception);
    sun.intensity = 2.25 - 1.23 * reception;

    // Cache the static architecture and furniture separately. Wait until the
    // venue has risen into place, and refresh on reverse scroll as well.
    const region = p >= .712 ? "garden" : "entrance";
    if (shadowRegion.current !== region) {
      shadowRegion.current = region;
      const garden = region === "garden";
      const radius = garden ? 13 : 6;
      const ortho = sun.shadow.camera;
      ortho.left = ortho.bottom = -radius;
      ortho.right = ortho.top = radius;
      ortho.updateProjectionMatrix();
      sun.target.position.set(garden ? 2 : 3.61, garden ? -3 : 3, garden ? -91 : 2);
      sun.target.updateMatrixWorld();
      sun.position.set(10, 14, 12).add(sun.target.position);
      sun.shadow.needsUpdate = true;
    }
    sun.shadow.intensity = region === "garden" ? .82 * ease(.712, .755, p) : .94;
  }, -1);
  return (
    <>
      <hemisphereLight args={[0xe0efff, 0xc69d78, 1.08]} />
      <directionalLight
        ref={light}
        castShadow
        shadow-autoUpdate={false}
        shadow-mapSize={[1536, 1536]}
        shadow-bias={-.00015}
        shadow-normalBias={.012}
        shadow-radius={2.5}
        shadow-camera-far={42}
      />
    </>
  );
}
