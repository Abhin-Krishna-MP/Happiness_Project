"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CameraRig } from "./rig";
import { Satin, type Control } from "./satin";
import { Landscape, Veranda } from "./landscape";
import { Coach, Reception } from "./subjects";

type WorldProps = Control & { loaded: () => void; failed: () => void; still: boolean };
function Stage({ rig, loaded, failed, software }: WorldProps & { software: boolean }) {
  const { gl, setDpr } = useThree();
  const sent = useRef(false);
  const samples = useRef({ count: 0, total: 0, last: -1, movingUntil: 0, slow: false });
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", failed);
    return () => canvas.removeEventListener("webglcontextlost", failed);
  }, [gl, failed]);
  useFrame((_, dt) => {
    if (!sent.current) {
      sent.current = true;
      requestAnimationFrame(loaded);
    }
    const s = samples.current;
    if (!rig.current.paused && s.count < 42) {
      s.total += Math.min(0.2, dt);
      if (++s.count === 42) s.slow = s.total > 1.65;
    }
    if (!software && !s.slow) return;
    // Keep the HTML sharp. Temporarily lower the framebuffer budget during motion.
    const now = performance.now();
    if (s.last !== rig.current.progress) {
      if (s.last >= 0) s.movingUntil = now + 300;
      s.last = rig.current.progress;
    }
    const moving = !rig.current.paused && now < s.movingUntil;
    const pixels = gl.domElement.clientWidth * gl.domElement.clientHeight;
    const budget = software ? (moving ? 125000 : 610000) : moving ? 670000 : 1250000;
    const dpr = Math.min(software ? 1 : 1.15, window.devicePixelRatio, Math.sqrt(budget / Math.max(1, pixels)));
    if (Math.abs(gl.getPixelRatio() - dpr) > 0.015) setDpr(dpr);
  });
  return (
    <>
      <CameraRig rig={rig} />
      <Landscape rig={rig} software={software} />
      <Veranda rig={rig} />
      <Satin rig={rig} />
      <Coach rig={rig} />
      <Reception rig={rig} />
    </>
  );
}
export default function World(props: WorldProps) {
  const [hidden, setHidden] = useState(false);
  const [software, setSoftware] = useState<boolean | null>(null);
  const { failed } = props;
  useEffect(() => {
    // A renderer creation failure happens asynchronously, outside React's boundary.
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) {
      failed();
      return;
    }
    const ext = probe.getExtension("WEBGL_debug_renderer_info");
    setSoftware(!!ext && /swiftshader|llvmpipe/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
    probe.getExtension("WEBGL_lose_context")?.loseContext();
  }, [failed]);
  useEffect(() => {
    const changed = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", changed);
    return () => document.removeEventListener("visibilitychange", changed);
  }, []);
  if (software === null) return null;
  return (
    <Canvas
      gl={{ antialias: !software, alpha: false }}
      camera={{ near: 0.065, far: 330, fov: 44 }}
      dpr={[1, 1.35]}
      frameloop={hidden ? "never" : props.still ? "demand" : "always"}
    >
      <color attach="background" args={["#ead9be"]} />
      <Suspense fallback={null}>
        <Stage {...props} software={software} />
      </Suspense>
    </Canvas>
  );
}
