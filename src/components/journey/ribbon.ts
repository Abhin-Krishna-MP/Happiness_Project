import * as T from "three";
import { wetPaving } from "./rain";
import { ease } from "./timeline";
import { rows, cols, center, laneWidth, silkState } from "./flight";

const { sin, cos } = Math;
const mix = T.MathUtils.lerp;

export function textile() {
  const geometry = new T.PlaneGeometry(1, 1, cols, rows);
  const positions = geometry.getAttribute("position") as T.BufferAttribute;
  positions.setUsage(T.DynamicDrawUsage);
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, T.MathUtils.clamp(((i % (cols + 1)) - 1) / (cols - 2), 0.002, 0.998));
  }
  const path = Array.from({ length: rows + 1 }, () => new T.Vector3());
  const axis = new T.Vector3(),
    across = new T.Vector3(),
    ptAxis = new T.Vector3(),
    normal = new T.Vector3(),
    point = new T.Vector3();
  function shape(p: number, time: number) {
    const state = silkState(p);
    const { hills, unroll, road, asphalt, lift, finish } = state;
    for (let i = 0; i <= rows; i++) center(i, p, state, path[i]);
    ptAxis.set(0, 1, 0);
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      const phase = 11 * u - 19 * p + 0.115 * sin(time * 0.74 + u * 7);
      axis.subVectors(path[Math.min(i + 1, rows)], path[Math.max(i - 1, 0)]).normalize();
      // Parallel-transport the ribbon width vector along the helical rail (zero flips/pinches on loops).
      ptAxis.addScaledVector(axis, -axis.dot(ptAxis));
      if (ptAxis.lengthSq() < 1e-6) ptAxis.set(1, 0, 0).addScaledVector(axis, -axis.x);
      ptAxis.normalize();
      const yaw = 1 - ease(0.135, 0.22, p);
      across.set(-axis.y * yaw + 1 - yaw, axis.x * yaw, 0);
      across.addScaledVector(axis, -axis.dot(across)).normalize();
      across.lerp(ptAxis, 1 - hills).normalize();
      across.addScaledVector(axis, -axis.dot(across)).normalize();
      const openTwist =
        0.72 * sin(u * Math.PI * 2.5 - 0.35) + 0.22 * cos(u * Math.PI * 3.8 + 0.35);
      const bank =
        mix(openTwist, 0.48 * sin(phase * 0.72 + 0.85) + 0.14 * cos(phase * 1.2), unroll) * (1 - hills) +
        hills * (0.35 * sin(phase) + 0.09 * cos(phase * 1.82)) * (1 - asphalt) * (1 - lift) +
        lift * 0.08 * sin(phase);
      across.applyAxisAngle(axis, bank * (1 - ease(0.39, 0.46, p) + ease(0.689, 0.743, p)));
      normal.crossVectors(axis, across).normalize();
      // Sumptuous thick sculpted satin width tapering gracefully into the portal
      const openWidth =
        0.43 + 0.14 * sin(u * Math.PI * 1.85) ** 2 + 0.06 * sin(u * Math.PI * 3.1);
      const tipTaper = 1 - Math.max(0, (u - 0.90) / 0.10) ** 2 * ease(0.01, 0.08, p) * (1 - hills) * 0.88;
      const portalWidth = (0.32 + 0.08 * sin(u * Math.PI * 2.0)) * tipTaper;
      const hem = mix(openWidth, portalWidth, unroll);
      const span = mix(mix(hem, 1.02 + 0.24 * sin(phase), hills), laneWidth, road);
      const peel = ease(0.645, 0.692, p) * (1 - ease(0.711, 0.751, p));
      const half = mix(mix(span, 10 - 3.5 * finish, lift), 1.26 + u * 3.12, peel);
      for (let j = 0; j <= cols; j++) {
        // Roll both selvages back under the cloth using the outer two columns.
        const hemRow = j === 0 || j === cols;
        const v = T.MathUtils.clamp(((j - 1) / (cols - 2)) * 2 - 1, -1, 1);
        const openPleat =
          0.065 * sin(v * 6.8 + u * 4.5) + 0.035 * cos(v * 11.2 - u * 3.0) + 0.095 * v * v;
        const journeyPleat =
          sin(v * 7.4 + phase * 0.68) * 0.035 + sin(phase + v * 2.6) * 0.06 + 0.13 * v * v;
        const pleat = mix(openPleat, journeyPleat, unroll);
        const drape =
          0.48 * cos(v * 13.2 + 0.48 * sin(phase)) + 0.155 * sin(v * 25 + phase * 0.62) + 0.31 * sin(phase);
        const fold = mix(pleat * (1 - asphalt), drape, ease(0.699, 0.768, p)) - (hemRow ? 0.011 : 0);
        point
          .copy(path[i])
          .addScaledVector(across, v * (half - (hemRow ? 0.006 : 0)))
          .addScaledVector(normal, fold);
        positions.setXYZ(i * (cols + 1) + j, point.x, point.y, point.z);
      }
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return { geometry, shape };
}

export function clothMaterial(maps?: T.Texture[]) {
  const paving = { value: 0 },
    feed = { value: 0 };
  const mat = new T.MeshPhysicalMaterial({
    color: 0xd88e16,
    side: T.DoubleSide,
    roughness: 0.22,
    metalness: 0.84,
    sheen: 0.08,
    sheenColor: 0xffdfa1,
    sheenRoughness: 0.45,
    anisotropy: 0.72,
    envMapIntensity: 0.98,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { paving, feed });
    shader.vertexShader =
      "varying vec2 weave;\n" +
      shader.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nweave=uv;");
    shader.fragmentShader =
      "varying vec2 weave;uniform float paving,feed;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    float grain=fract(sin(dot(floor(weave*vec2(670.,4300.)),vec2(12.9898,78.233)))*43758.54)-.5;
    float v=weave.x,u=weave.y+feed;
    float sideDistance=min(v,1.-v);
    float edge=1.-smoothstep(.002,.012,sideDistance);
    float stitch=1.-smoothstep(.0005,.0025,abs(sideDistance-.024));
    float glint=pow(max(0.,sin(u*14.+v*.65)),5.);
    float fold=0.13*sin(v*16.+u*3.5);
    diffuseColor.rgb*=.64+.38*glint+.14*edge+.08*stitch+fold+.025*paving*grain;
    vec3 tar=vec3(.031,.028,.024)+.024*grain;
    tar+=vec3(.77,.63,.36)*(1.-smoothstep(.004,.008,abs(sideDistance-.047)));
    tar+=vec3(.63,.54,.38)*(1.-smoothstep(.003,.006,abs(v-.5)))*step(.54,fract(weave.y*11.));
    diffuseColor.rgb=mix(diffuseColor.rgb,tar,paving*(1.-edge));
  `,
      );
    if (maps) wetPaving(shader, maps, "paving");
  };
  return { mat, paving, feed };
}
