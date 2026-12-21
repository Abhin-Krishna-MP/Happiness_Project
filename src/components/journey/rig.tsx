"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { cameraPose } from "./flight";
import { ease } from "./timeline";
import type { Control } from "./satin";

export function CameraRig({ rig }: Control) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const light = useRef<T.DirectionalLight>(null!);
  const drift = useRef(0);
  useEffect(() => {
    const generator = new T.PMREMGenerator(gl);
    const studio = new RoomEnvironment();
    const map = generator.fromScene(studio, 0.035);
    scene.environment = map.texture;
    scene.environmentIntensity = 0.29;
    studio.dispose();
    generator.dispose();
    rig.current.invalidate = invalidate;
    return () => {
      scene.environment = null;
      map.dispose();
      delete rig.current.invalidate;
    };
  }, [gl, scene, rig, invalidate]);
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
    const night = ease(0.62, 0.9, p);
    scene.environmentIntensity = 0.36 - 0.21 * ease(0.25, 0.42, p) + 0.16 * ease(0.65, 0.75, p);
    light.current.color.setRGB(1, 0.85 - 0.33 * night, 0.65 - 0.43 * night);
    light.current.intensity = 1.75 - night * 0.92;
    light.current.position.set(pose.x + 7 - night * 13, 9, pose.z - 9);
    light.current.target.position.set(0, -2, pose.z - 6);
    light.current.target.updateMatrixWorld();
  }, -1);
  return (
    <>
      <hemisphereLight args={[0xffefdd, 0x78563d, 0.78]} />
      <directionalLight ref={light} />
    </>
  );
}
