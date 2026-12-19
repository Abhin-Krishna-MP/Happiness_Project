import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { Direction, framing, ribbonSpan, smooth } from "./choreography";

type Knot = [number, number, number, number, number]; // x, y, depth, width, twist
// A continuous strip from the opening calligraphic loop to the miniature world.
// Keep the screen edges outside the crop even at ultrawide aspect ratios.
function course(w: number, h: number) {
  const narrow = w / h <= 1.04;
  const unit = Math.min(w / 1500, h / 900);
  const track: Knot[] = [];
  const boundaries=[0];
  const opening: Knot[] = narrow
    ? [
        [-0.2, 0.63, 105, 140, 0.3],
        [0.15, 0.748, 165, 103, 0.65],
        [0.49, 0.736, 95, 71, 1.25],
        [1.014, 0.655, -5, 68, 0.23],
        [1.09, 0.39, -80, 52, 0.96],
        [0.84, 0.216, -185, 39, 0.14],
        [0.58, 0.19, -240, 34, 0.42],
        [0.19, 0.285, -245, 66, 1.14],
        [-0.05, 0.505, -202, 90, 0.18],
        [-0.06, 0.65, -116, 65, 0.74],
        [0.51, 0.795, -52, 44, 1.3],
        [0.93, 0.79, 0, 96, 0.36],
        [1.18, 0.64, 136, 111, 0.18],
      ]
    : [
        [-0.13, 0.465, 240, 189, -0.27],
        [0.053, 0.678, 220, 102, 0.4],
        [0.208, 0.83, 171, 84, 1.11],
        [0.425, 0.791, 130, 60, 0.61],
        [0.742, 0.688, 90, 71, -0.25],
        [0.856, 0.375, 12, 73, -1.05],
        [0.784, 0.218, -120, 52, -0.08],
        [0.621, 0.197, -192, 39, 0.53],
        [0.365, 0.275, -247, 50, 1.214],
        [0.156, 0.484, -180, 73, 0.17],
        [0.241, 0.68, -120, 46, 0.86],
        [0.487, 0.792, -90, 48, 1.3],
        [0.792, 0.828, 30, 106, 0.2],
        [1.12, 0.52, 215, 142, -0.93],
      ];
  for (const [x, y, z, width, bank] of opening) track.push([x * w, y * h, z * unit, width * unit, bank]);
  track.push(
    [w * 1.17, h * 0.88, 140 * unit, 130 * unit, 0.25],
    [w * (narrow ? 1.11 : 0.68), h * 1.065, 240 * unit, 98 * unit, 0.92],
  );
  boundaries.push(track.length-2);
  // Long, open sweeps leave room for the silk to billow free of the islands.
  for (let i = 1; i <= 5; i++) {
    const { centerX, centerY, scale } = framing(w, h, i);
    const sign = i % 2 ? 1 : -1;
    const points: Knot[] =
      i === 4
        ? [
            [620, -473, -210, 75, 0.48],
            [458, -280, 78, 34, 0.13],
            [363, 19, 125, 17, 0.62],
            [250, 59, 310, 9, 0.21],
            [89, 36, 330, 8, 0.54],
            [-19, 29, 329, 8, 0.65],
            [-166, -52, 291, 9, 0.54],
            [-260, -24, 238, 9, 0.11],
            [-338, 69, 248, 13, 0.42],
            [-412, 183, 195, 27, 1.02],
            [-650, 376, 140, 68, 0.36],
          ]
        : i === 3
          ? [
            [596,-427,-105,95,.49],[377,-294,-196,78,1.07],
            [132,-252,-220,65,.51],[-210,-322,-308,55,-.35],
            [-391,-240,-273,54,-1.16],[-315,-112,-240,53,-.3],
            [32,6,-220,49,.38],[268,158,108,50,1.19],
            [251,268,240,61,.76],[-28,285,271,81,-.14],
            [-390,168,184,74,-1.12],[-575,313,98,105,-.52],
          ]
          : i === 5
            ? [
                [605, -524, -410, 78, 0.83],
                [312, -240, -364, 36, 0.22],
                [44, -215, -112, 32, 0.38],
                [-260, -179, -198, 29, 0.86],
                [-310, -90, -422, 38, 0.42],
                [215, -137, -437, 35, 1.03],
                [370, -76, 0, 31, 0.75],
                [184, -46, 180, 17, 1.3],
                [-120, -6, 210, 33, 0.15],
                [-381, 56, 45, 51, 0.34],
                [-284, 131, -372, 43, 0.15],
                [246, 96, -429, 27, 0.92],
                [402, 163, -33, 32, 0.4],
                [204, 268, 85, 35, 1.18],
                [-108, 329, 104, 28, 0.13],
                [-473, 301, 225, 66, 0.87],
                [-925, 630, 286, 132, 0.28],
              ]
            : [
                [550,-406,-40,81,.6],
                [226,-278,-208,77,1.11],
                [-116,-334,-216,66,.38],
                [-341,-240,-201,55,-.52],
                [-287,-90,-235,52,-1.09],
                [-44,12,-258,55,.09],
                [244,102,-110,58,.84],
                [313,214,136,54,1.27],
                [131,288,263,76,.43],
                [-189,221,188,68,-.58],
                [-523,306,103,105,-.17],
              ];
    for (const [x, y, z, width, bank] of points) {
      const extra = i === 2 ? 1.22 : 1;
      track.push([
        centerX + sign * x * scale,
        i * h + centerY + y * scale,
        z * scale,
        width * scale * extra,
        bank,
      ]);
    }
    if (i < 5) {
      const side = i % 2 ? -0.08 : 1.08;
      track.push([side * w, (i + 1) * h, 40 * unit, 100 * unit, 0.29]);
    }
    boundaries.push(track.length-1);
  }
  return {track,boundaries};
}

const cross = [
  [-1, -1],
  [-1, 0],
  [-0.965, 1],
  [-0.86, 1],
  [-0.5, 1],
  [0, 1],
  [0.5, 1],
  [0.86, 1],
  [0.965, 1],
  [1, 0],
  [1, -1],
  [-1, -1],
];
function sweep(w: number, h: number) {
  const {track:points,boundaries} = course(w, h);
  const stops:number[]=[];
  const center = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x - w / 2, h / 2 - y, z)),
    false,
    "centripetal",
  );
  const count = cross.length,
    segments = 20 * (points.length - 1);
  const geom = new T.BufferGeometry();
  const index = [],
    uv = [],
    positions = [],
    axes = [],
    across = [],
    phase = [];
  const tangent = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3(),
    temp = new T.Vector3();
  let length = 0;
  const prev = center.getPoint(0);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      k = Math.min(Math.floor(i / 20), points.length - 2),
      mix = smooth(i / 20 - k);
    const point = center.getPoint(t);
    length += prev.distanceTo(point);
    prev.copy(point);
    if(i===boundaries[stops.length]*20)stops.push(length/h);
    center.getTangent(t, tangent);
    side.set(-tangent.y, tangent.x, 0).normalize();
    const bank = T.MathUtils.lerp(points[k][4], points[k + 1][4], mix);
    side.applyAxisAngle(tangent, bank);
    up.crossVectors(tangent, side).normalize();
    const width = T.MathUtils.lerp(points[k][3], points[k + 1][3], mix);
    for (let j = 0; j < count; j++) {
      const [u, v] = cross[j];
      const round = (1 - u * u) * 0.041;
      temp
        .copy(point)
        .addScaledVector(side, u * width * 0.5)
        .addScaledVector(up, width * (0.019 * v + round));
      positions.push(temp.x, temp.y, temp.z);
      axes.push(up.x, up.y, up.z);
      across.push(side.x*width*.5,side.y*width*.5,side.z*width*.5);
      phase.push(0.5 - point.y / h);
      uv.push(length / h, u * 0.5 + 0.5);
      const n = i * count + j;
      if (i && j) index.push(n - count - 1, n - 1, n, n - count - 1, n, n - count);
    }
  }
  geom.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geom.setAttribute("axis", new T.Float32BufferAttribute(axes, 3));
  geom.setAttribute("across", new T.Float32BufferAttribute(across, 3));
  geom.setAttribute("arc", new T.Float32BufferAttribute(phase, 1));
  geom.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geom.setIndex(index);
  geom.computeVertexNormals();
  return {geometry:geom,stops};
}

export function Ribbon({ direction }: { direction: MutableRefObject<Direction> }) {
  const { width, height } = useThree((s) => s.size);
  const {geometry,stops} = useMemo(() => sweep(width, height), [width, height]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useRef<T.ShaderMaterial>(null!);
  const uniforms = useMemo(() => ({
    span:{value:new T.Vector2()}, feed:{value:0}, lift:{value:0}, unit:{value:1}
  }), []);
  const follow=useRef<number|null>(null);
  useFrame((_,dt) => {
    const u=material.current.uniforms;
    const {progress,reduced}=direction.current;
    // A short, bounded delay gives the fabric weight without replaying skipped chapters.
    const previous=follow.current??progress;
    const lag=T.MathUtils.clamp(previous-progress,-.075,.075)*Math.exp(-15*dt);
    const p=follow.current=reduced?progress:progress+lag;
    const {tail,tip}=ribbonSpan(stops,p);
    u.span.value.set(reduced?-1:tail,reduced?stops[stops.length-1]+1:tip);
    u.feed.value=reduced?0:(tail+tip-stops[1])*.5;
    u.lift.value=reduced?0:Math.min(1,Math.abs(lag)*12+.75*Math.abs(Math.sin(p*Math.PI)));
    u.unit.value=Math.min(height/900,width/1200);
  });
  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        side={T.DoubleSide}
        uniforms={uniforms}
        vertexShader={`
   attribute vec3 axis;
   attribute float arc;
   attribute vec3 across;
   uniform float feed,lift,unit;
   uniform vec2 span;
   varying vec2 st;
   varying float route;
   varying vec3 N;
   void main(){
     st=uv; route=arc; N=normalMatrix*normal;
     // Rotate each cross section around its centerline. The traveling fold,
     // weave and specular highlights share the same material coordinate.
     float s=uv.x-feed;
     float a=3.7*s+.52*sin(1.6*s);
     float twist=lift*(.62*sin(a)+.19*sin(2.1*a));
     vec3 normalSide=axis*length(across);
     vec3 turned=across*cos(twist)+normalSide*sin(twist);
     float edge=min(uv.x-span.x,span.y-uv.x);
     float taper=mix(.42,1.,smoothstep(0.,.19,edge));
     vec3 p=position+(turned*taper-across)*(2.*uv.y-1.);
     float freedom=smoothstep(6.,27.,length(across)/unit);
     p+=unit*lift*freedom*(axis*(52.*sin(a)+16.*sin(1.9*a))
         +normalize(across)*37.*sin(a*.71));
     p.y+=unit*lift*freedom*37.*sin(s*2.56);
     N=normalMatrix*(normal+axis*(cos(twist)-1.)-normalize(across)*sin(twist));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`}
        fragmentShader={`
   varying vec2 st;
   varying float route;
   varying vec3 N;
   uniform float feed;
   uniform vec2 span;
   void main(){
     vec3 n=normalize(N);
     float u=st.x-feed,v=st.y;
     if(st.x<span.x+.04*v || st.x>span.y-.04*(1.-v))discard;
     float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.54);
     float light=.45+.22*sin(6.8*u+v*.48)+.31*n.y-.14*n.x+.08*cos(19.*u);
     float spec=pow(max(0.,cos(u*7.7+v*.49+n.x*1.9)),9.);
     float rim=pow(abs(v*2.-1.),25.);
     float thread=sin(460.*v+u*.25)*.015+sin(v*151.)*.011;
     vec3 gold=mix(vec3(.38,.19,.03),vec3(1.,.79,.36),smoothstep(-.06,.96,light));
     gold+=vec3(.38,.36,.31)*spec+rim*vec3(.29,.215,.105)+thread+(grain-.5)*.05;
     gold+=vec3(.10,.08,.06)*(1.-smoothstep(.02,.06,abs(v-.93)));
     float road=1.-smoothstep(.24,.51,abs(route-2.5));
     vec3 paving=vec3(.16,.17,.15)+light*.14+grain*.036;
     paving+=vec3(.7,.60,.39)*(1.-smoothstep(.008,.03,abs(v-.5)))*step(.46,fract(st.x*29.));
     gold=mix(gold,paving,road*(1.-smoothstep(.422,.456,abs(v-.5))));
     gl_FragColor=vec4(gold,1.);
   }`}
      />
    </mesh>
  );
}
