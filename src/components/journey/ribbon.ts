import * as T from "three";
import { wetPaving } from "./rain";
import { ease } from "./timeline";
import { rows, cols, center, laneWidth, silkState, railRange, railFrame } from "./flight";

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
    const { tail, head } = railRange(p);
    for (let i = 0; i <= rows; i++) center(i, p, state, path[i]);
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      const railS = mix(tail, head, u);
      const phase = 11 * u - 19 * p + 0.115 * sin(time * 0.74 + u * 7);
      axis.subVectors(path[Math.min(i + 1, rows)], path[Math.max(i - 1, 0)]).normalize();
      // World-locked rotation-minimizing (Bishop) frame keeps ribbon orientation twist-free across bends.
      railFrame(railS, ptAxis);
      ptAxis.addScaledVector(axis, -axis.dot(ptAxis));
      if (ptAxis.lengthSq() < 1e-6) ptAxis.set(1, 0, 0).addScaledVector(axis, -axis.x);
      ptAxis.normalize();
      // True 3D folded silk ribbon orientation: blend smoothly toward a world-vertical ribbon axis
      // (with deliberate sculptural twists at the left loop, bottom U-dip, right broadside sweep, and
      // upper-right flip) so bends genuinely fold & foreshorten like real satin instead of a flat tube.
      const yaw = 1 - ease(0.135, 0.22, p);
      const openBlend = (1 - ease(0.03, 0.14, p)) * (1 - hills);
      across.set(-axis.y * yaw + 1 - yaw, axis.x * yaw, 0);
      across.addScaledVector(axis, -axis.dot(across)).normalize();
      across.lerp(ptAxis, 1 - hills).normalize();
      // Compute crisp vertical-reference ribbon cross-axis for the opening silk wrap
      const vRef = normal.set(0, 1, 0);
      vRef.addScaledVector(axis, -axis.dot(vRef));
      if (vRef.lengthSq() < 1e-4) vRef.set(0, 0, 1).addScaledVector(axis, -axis.z);
      vRef.normalize();
      // Subtle sculpted roll angles (in radians) around the tangent matching the reference folds:
      //   left emerging loop tilts ~28° forward -> lower-left twists smoothly -> bottom U cups broadside
      //   -> right ascending sweep fans wide broadside -> far-right curls back smoothly showing underside
      const tLeftFold = -0.58 * (1 - ease(0.0, 0.065, railS));
      const tLeftTwist = 0.72 * Math.exp(-Math.pow((railS - 0.072) / 0.028, 2));
      const tBottomCup = -0.18 * Math.exp(-Math.pow((railS - 0.125) / 0.035, 2));
      const tRightFan = -0.16 * Math.exp(-Math.pow((railS - 0.185) / 0.045, 2));
      const tRightFlip = 0.42 * ease(0.205, 0.258, railS) * (1 - ease(0.276, 0.35, railS));
      const breeze = 0.03 * sin(railS * 12.0 + time * 0.72);
      const silkAngle = tLeftFold + tLeftTwist + tBottomCup + tRightFan + tRightFlip + breeze;
      vRef.applyAxisAngle(axis, silkAngle);
      across.lerp(vRef, openBlend).normalize();
      across.addScaledVector(axis, -axis.dot(across)).normalize();
      const journeyBank = 0.28 * sin(phase * 0.66 + 0.8) + 0.08 * cos(phase * 1.1);
      const bank =
        mix(0, journeyBank, ease(0.08, 0.18, p)) * (1 - hills) +
        hills * (0.35 * sin(phase) + 0.09 * cos(phase * 1.82)) * (1 - asphalt) * (1 - lift) +
        lift * 0.08 * sin(phase);
      across.applyAxisAngle(axis, bank * (1 - ease(0.39, 0.46, p) + ease(0.689, 0.743, p)));
      normal.crossVectors(axis, across).normalize();
      // Exact reference width profile: generous flat satin, sleek twisted waist over left pillar,
      // crisp U-cup, lush wide diagonal right sweep, graceful taper behind upper shoulder.
      const wLeft = 0.09 * Math.exp(-Math.pow((u - 0.18) / 0.12, 2));
      const wPinch = -0.04 * Math.exp(-Math.pow((u - 0.42) / 0.075, 2));
      const wRight = 0.17 * Math.exp(-Math.pow((u - 0.72) / 0.16, 2));
      const openWidth = 0.30 + wLeft + wPinch + wRight;
      const tipProgress = Math.max(0, (u - 0.92) / 0.08);
      const tipTaper = 1 - tipProgress * tipProgress * mix(0.06, 0.42, ease(0.01, 0.10, p)) * (1 - hills);
      const tipFlat = 1 - tipProgress * tipProgress * 0.45 * (1 - hills);
      const portalWidth = (0.28 + 0.06 * sin(u * Math.PI * 1.8)) * tipTaper;
      const hem = mix(openWidth * tipTaper, portalWidth, unroll);
      const span = mix(mix(hem, 1.02 + 0.24 * sin(phase), hills), laneWidth, road);
      const peel = ease(0.645, 0.692, p) * (1 - ease(0.711, 0.751, p));
      const half = mix(mix(span, 10 - 3.5 * finish, lift), 1.26 + u * 3.12, peel);
      for (let j = 0; j <= cols; j++) {
        // Crisp thin silk selvages (no puffy tube edge).
        const hemRow = j === 0 || j === cols;
        const v = T.MathUtils.clamp(((j - 1) / (cols - 2)) * 2 - 1, -1, 1);
        // Flat crisp silk sheet with two subtle longitudinal satin ripples catching sharp specular streaks.
        const openPleat =
          (0.016 * sin(v * Math.PI * 1.5 + railS * 5.0) +
            0.009 * cos(v * Math.PI * 3.0 - railS * 3.5) +
            0.010 * v * v) *
          tipFlat;
        const journeyPleat =
          (sin(v * 6.4 + phase * 0.68) * 0.024 + sin(phase + v * 2.4) * 0.042 + 0.075 * v * v) * tipFlat;
        const pleat = mix(openPleat, journeyPleat, unroll);
        const drape =
          0.48 * cos(v * 13.2 + 0.48 * sin(phase)) + 0.155 * sin(v * 25 + phase * 0.62) + 0.31 * sin(phase);
        const fold = mix(pleat * (1 - asphalt), drape, ease(0.699, 0.768, p)) - (hemRow ? 0.008 : 0);
        point
          .copy(path[i])
          .addScaledVector(across, v * (half - (hemRow ? 0.005 : 0)))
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
    color: 0xd88e16,
    side: T.DoubleSide,
    roughness: 0.19,
    metalness: 0.78,
    sheen: 0.22,
    sheenColor: 0xffe6a6,
    sheenRoughness: 0.35,
    anisotropy: 0.8,
    envMapIntensity: 1.42,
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
    // Rich molten 24k metallic gold silk with crisp edge rims & sharp flowing sheen streaks
    float streak1=pow(.5+.5*sin(v*5.2+u*9.5-.4),5.5);
    float streak2=pow(.5+.5*cos(v*7.6-u*5.2+.7),6.5);
    float gradAcross=.5+.5*sin(v*2.8+u*2.4);
    float fineEdge=1.-smoothstep(.001,.020,sideDistance);
    float darkBevel=smoothstep(.006,.028,sideDistance);
    vec3 deepBronze=vec3(.18,.060,.001);
    vec3 richAmber=vec3(.58,.22,.006);
    vec3 pureGold=vec3(.92,.50,.032);
    vec3 hotSpec=vec3(1.,.84,.42);
    float tone=clamp((.14+.42*gradAcross+.46*streak1+.32*streak2)*(.78+.22*darkBevel)+.34*fineEdge,0.,1.28);
    vec3 satinGold=mix(deepBronze,richAmber,smoothstep(.0,.34,tone));
    satinGold=mix(satinGold,pureGold,smoothstep(.32,.74,tone));
    satinGold=mix(satinGold,hotSpec,smoothstep(.82,1.18,tone));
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
