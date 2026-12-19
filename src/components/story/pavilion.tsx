import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { Direction, smooth } from "./choreography";

export function decoration(direction: Direction) {
  const p = direction.progress;
  const reveal = 1 - smooth((p - 2.05) / 0.55) + smooth((p - 2.66) / 0.34);
  return direction.decorated ? reveal : smooth(Math.abs(p - 3));
}

// A tensioned canopy, with a lifted right corner and a row of draped lights
// at each truss. The projection and the canvas share a curved eave.
function roofHeight(t: number) {
  return 17 - 15 * Math.sin(t * Math.PI) + 97 * Math.pow(t, 4);
}
function buildCanopy() {
  const geo = new T.PlaneGeometry(1, 1, 64, 16);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const t = uv.getX(i),
      s = uv.getY(i);
    const x = -278 + 557 * t;
    const peak = roofHeight(t);
    const y = peak - 13 - 16 * Math.sin(s * Math.PI) + 5 * Math.cos(t * 12) * s;
    position.setXYZ(i, x, y, 106 - s * 155);
  }
  geo.computeVertexNormals();
  const bulbs = [];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const y = roofHeight(t) - 18 - row * 5 - (19 + row * 3) * Math.abs(Math.sin(Math.PI * t * 3));
      bulbs.push(-265 + t * 515, y, 155 - row * 32);
    }
  }
  return { geo, bulbs: new T.Float32BufferAttribute(bulbs, 3) };
}

export function Pavilion({ direction }: { direction: MutableRefObject<Direction> }) {
  const { geo, bulbs } = useMemo(buildCanopy, []);
  const lights = useRef<T.ShaderMaterial>(null!);
  useFrame(({ clock, camera }, dt) => {
    const u = lights.current.uniforms,
      d = direction.current;
    const level = decoration(d);
    u.light.value = d.reduced ? level : T.MathUtils.damp(u.light.value, level, 8, dt);
    u.time.value = d.reduced ? 0 : clock.elapsedTime;
    u.zoom.value = camera.zoom;
  });
  return (
    <>
      <mesh geometry={geo} renderOrder={3}>
        <meshStandardMaterial color="#f8d095" side={T.DoubleSide} transparent opacity={0.14} depthWrite={false} />
      </mesh>
      <points renderOrder={4}>
        <bufferGeometry>
          <primitive attach="attributes-position" object={bulbs} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          ref={lights}
          uniforms={{ light: { value: 0 }, time: { value: 0 }, zoom: { value: 1 } }}
          vertexShader={`
          uniform float time,light,zoom;
          varying float intensity;
          void main(){
            intensity=.8+.2*sin(time+position.x*1.75);
            gl_PointSize=zoom*(7.+intensity*4.)*length(modelMatrix[0].xyz);
            intensity*=smoothstep(.0,.46,light-.5*(position.x/530.+.5));
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`}
          fragmentShader={`
          varying float intensity;
          void main(){
            float d=length(gl_PointCoord-.5);
            gl_FragColor=vec4(1.,.7,.31,intensity*(exp(-d*10.)+1.-smoothstep(.03,.135,d)));
          }`}
        />
      </points>
    </>
  );
}
