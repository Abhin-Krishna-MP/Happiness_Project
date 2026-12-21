import * as T from "three";
import { wetPaving } from "./rain";
import { ease } from "./timeline";
import { rows, cols, center, laneWidth, silkState, railRange, railFrame, RAIL_OPEN_END } from "./flight";

const { sin, cos } = Math;
const mix = T.MathUtils.lerp;
const smoothstep = (a: number, b: number, x: number) => {
  const t = T.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const gauss = (x: number, mu: number, sig: number) => Math.exp(-Math.pow((x - mu) / sig, 2));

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
    faceAcross = new T.Vector3(),
    camDir = new T.Vector3(0, 0, 1),
    point = new T.Vector3();
  function shape(p: number, time: number) {
    const state = silkState(p);
    const { hills, unroll, road, asphalt, lift, finish } = state;
    const { tail, head } = railRange(p);
    for (let i = 0; i <= rows; i++) center(i, p, state, path[i]);
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      const railS = mix(tail, head, u);
      const openU = T.MathUtils.clamp(railS / RAIL_OPEN_END, 0, 1);
      const phase = 11 * u - 19 * p + 0.115 * sin(time * 0.74 + u * 7);
      axis.subVectors(path[Math.min(i + 1, rows)], path[Math.max(i - 1, 0)]).normalize();
      // World-locked rotation-minimizing (Bishop) frame keeps ribbon orientation twist-free across bends.
      railFrame(railS, ptAxis);
      ptAxis.addScaledVector(axis, -axis.dot(ptAxis));
      if (ptAxis.lengthSq() < 1e-6) ptAxis.set(1, 0, 0).addScaledVector(axis, -axis.x);
      ptAxis.normalize();
      const yaw = 1 - ease(0.135, 0.22, p);
      const openBlend = (1 - ease(0.03, 0.15, p)) * (1 - hills);
      across.set(-axis.y * yaw + 1 - yaw, axis.x * yaw, 0);
      across.addScaledVector(axis, -axis.dot(across)).normalize();
      across.lerp(ptAxis, 1 - hills).normalize();
      // Blender-verified orbital satin frame: blend Bishop frame toward camera-broadside cross axis
      // and apply smooth sculpted twists (left fold, bottom U-cup, broad right sweep, upper-right curl)
      faceAcross.crossVectors(camDir, axis);
      if (faceAcross.length() < 0.15) faceAcross.set(0, 1, 0);
      faceAcross.normalize();
      if (faceAcross.dot(ptAxis) < 0) faceAcross.negate();
      normal.copy(ptAxis).lerp(faceAcross, 0.72).normalize();
      normal.addScaledVector(axis, -axis.dot(normal)).normalize();
      const breeze = 0.02 * sin(openU * 8.0 + time * 0.65);
      const silkAngle =
        0.26 * (1 - smoothstep(0.08, 0.28, openU)) +
        0.64 * gauss(openU, 0.43, 0.09) -
        0.06 * gauss(openU, 0.67, 0.11) -
        0.54 * smoothstep(0.76, 0.94, openU) +
        breeze;
      normal.applyAxisAngle(axis, silkAngle);
      across.lerp(normal, openBlend).normalize();
      across.addScaledVector(axis, -axis.dot(across)).normalize();
      const journeyBank = 0.28 * sin(phase * 0.66 + 0.8) + 0.08 * cos(phase * 1.1);
      const bank =
        mix(0, journeyBank, ease(0.08, 0.18, p)) * (1 - hills) +
        hills * (0.35 * sin(phase) + 0.09 * cos(phase * 1.82)) * (1 - asphalt) * (1 - lift) +
        lift * 0.08 * sin(phase);
      across.applyAxisAngle(axis, bank * (1 - ease(0.39, 0.46, p) + ease(0.689, 0.743, p)));
      normal.crossVectors(axis, across).normalize();
      // Blender-verified luxurious satin half-width (~10.5-12.5% of arch height)
      const openWidth =
        0.355 +
        0.015 * gauss(openU, 0.22, 0.11) -
        0.025 * gauss(openU, 0.43, 0.085) +
        0.055 * gauss(openU, 0.72, 0.14) -
        0.03 * smoothstep(0.89, 1.0, openU);
      const tipProgress = Math.max(0, (u - 0.92) / 0.08);
      const tipTaper = 1 - tipProgress * tipProgress * mix(0.0, 0.42, ease(0.01, 0.12, p)) * (1 - hills);
      const tipFlat = 1 - tipProgress * tipProgress * 0.45 * (1 - hills);
      const portalWidth = (0.31 + 0.05 * sin(u * Math.PI * 1.6)) * tipTaper;
      const hem = mix(openWidth, portalWidth, unroll);
      const span = mix(mix(hem, 1.02 + 0.24 * sin(phase), hills), laneWidth, road);
      const peel = ease(0.645, 0.692, p) * (1 - ease(0.711, 0.751, p));
      const half = mix(mix(span, 10 - 3.5 * finish, lift), 1.26 + u * 3.12, peel);
      for (let j = 0; j <= cols; j++) {
        // Softly rounded satin selvages with smooth longitudinal camber (no washboard ripples).
        const hemRow = j === 0 || j === cols;
        const v = T.MathUtils.clamp(((j - 1) / (cols - 2)) * 2 - 1, -1, 1);
        const edgeRoll = Math.max(0, (Math.abs(v) - 0.86) / 0.14);
        const openPleat =
          (0.022 * (1 - v * v) * sin(openU * 8.0 + 0.3) - 0.008 * edgeRoll * edgeRoll) * tipFlat;
        const journeyPleat =
          (sin(v * 6.4 + phase * 0.68) * 0.024 + sin(phase + v * 2.4) * 0.042 + 0.075 * v * v) * tipFlat;
        const pleat = mix(openPleat, journeyPleat, unroll);
        const drape =
          0.48 * cos(v * 13.2 + 0.48 * sin(phase)) + 0.155 * sin(v * 25 + phase * 0.62) + 0.31 * sin(phase);
        const fold = mix(pleat * (1 - asphalt), drape, ease(0.699, 0.768, p)) - (hemRow ? 0.007 : 0);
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
    feed = { value: 0 },
    liquid = { value: 1 };
  const mat = new T.MeshPhysicalMaterial({
    color: 0xc87408,
    side: T.DoubleSide,
    roughness: 0.24,
    metalness: 0.84,
    sheen: 0.22,
    sheenColor: 0xffd278,
    sheenRoughness: 0.32,
    anisotropy: 0.08,
    envMapIntensity: 0.96,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { paving, feed, liquid });
    shader.vertexShader =
      "varying vec2 weave;\n" +
      shader.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nweave=uv;");
    shader.fragmentShader =
      "varying vec2 weave;uniform float paving,feed,liquid;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    float grain=fract(sin(dot(floor(weave*vec2(670.,4300.)),vec2(12.9898,78.233)))*43758.54)-.5;
    float v=weave.x,u=weave.y+feed;
    float sideDistance=min(v,1.-v);
    float edge=1.-smoothstep(.002,.014,sideDistance);
    float stitch=1.-smoothstep(.0005,.0028,abs(sideDistance-.024));
    float glint=pow(max(0.,sin(u*11.+v*1.1)),4.);
    float fold=0.10*sin(v*4.2+u*2.6);
    vec3 baseGold=diffuseColor.rgb*(.62+.42*glint+.10*edge+.04*stitch+fold+.025*paving*grain);
    // Linear-space 24k metallic amber-gold to champagne highlights (rich warm contrast under ACES tone mapping)
    float acrossCurve=sin(v*3.14159265);
    float fineEdge=1.-smoothstep(.001,.030,sideDistance);
    float subtleFlow=.5+.5*sin(u*3.8+v*1.3);
    float crest=pow(max(0.,acrossCurve),1.7)*(.5+.5*cos(u*5.4-.5));
    vec3 deepAmber=vec3(.24,.075,.002);
    vec3 honeyGold=vec3(.64,.26,.009);
    vec3 brightGold=vec3(.92,.48,.038);
    vec3 champagneRim=vec3(1.,.74,.20);
    float tone=clamp(.14+.42*acrossCurve+.28*subtleFlow+.24*crest,0.,1.);
    vec3 satinGold=mix(deepAmber,honeyGold,smoothstep(0.,.44,tone));
    satinGold=mix(satinGold,brightGold,smoothstep(.42,.90,tone));
    satinGold=mix(satinGold,champagneRim,.28*fineEdge);
    diffuseColor.rgb=mix(baseGold,satinGold,liquid);
    vec3 tar=vec3(.012,.012,.014)+.012*grain;
    tar+=vec3(.77,.63,.36)*(1.-smoothstep(.004,.008,abs(sideDistance-.047)));
    tar+=vec3(.63,.54,.38)*(1.-smoothstep(.003,.006,abs(v-.5)))*step(.54,fract(weave.y*11.));
    diffuseColor.rgb=mix(diffuseColor.rgb,tar,paving*(1.-edge));
  `,
      );
    if (maps) wetPaving(shader, maps, "paving");
  };
  return { mat, paving, feed, liquid };
}
