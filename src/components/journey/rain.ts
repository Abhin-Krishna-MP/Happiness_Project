import { RepeatWrapping, SRGBColorSpace, type Texture, type WebGLProgramParametersWithUniforms } from "three";
import { useTexture } from "@react-three/drei/core/Texture";

export function useRainMaps() {
  const maps = useTexture(["/journey/kerala/normal.webp", "/journey/grove.webp", "/journey/kerala/ranges.webp", "/journey/kerala/asphalt.webp"]);
  const [relief, palms, ranges, asphalt] = maps;
  if (asphalt.wrapS !== RepeatWrapping) {
    asphalt.wrapS = asphalt.wrapT = RepeatWrapping;
    asphalt.anisotropy = 4;
    asphalt.needsUpdate = true;
  }
  if (relief.wrapS !== RepeatWrapping) {
    relief.wrapS = relief.wrapT = RepeatWrapping;
    relief.needsUpdate = true;
  }
  for (const texture of [palms, ranges, asphalt]) {
    if (texture.colorSpace !== SRGBColorSpace) {
      texture.colorSpace = SRGBColorSpace;
      texture.needsUpdate = true;
    }
  }
  return maps;
}

// The fixed paving and moving textile share world coordinates, so the water
// stays in the road depressions when the silk slides through the shot.
export function wetPaving(
  shader: WebGLProgramParametersWithUniforms,
  maps: Texture[],
  amount: "paving" | "1.0",
) {
  const [relief, canopy, cloud, asphalt] = maps;
  Object.assign(shader.uniforms, {
    roadGravel: { value: asphalt }, waterNoise: { value: relief }, treeLine: { value: canopy }, ranges: { value: cloud },
  });
  shader.vertexShader = "varying vec3 roadSite;\n" + shader.vertexShader.replace(
    "#include <begin_vertex>",
    "#include <begin_vertex>\nroadSite = (modelMatrix * vec4(transformed, 1.)).xyz;",
  );
  shader.fragmentShader = `
    uniform sampler2D roadGravel;
    uniform sampler2D waterNoise;
    uniform sampler2D treeLine;
    uniform sampler2D ranges;
    varying vec3 roadSite;
    float rainHash(vec2 point) {
      vec3 h = fract(point.xyx * .1031);
      h += dot(h,h.yzx+33.33);
      return fract((h.x + h.y) * h.z);
    }
    float rainField(vec2 pos) {
      vec2 i=floor(pos), f=fract(pos);
      f=f*f*(3.-2.*f);
      return mix(mix(rainHash(i),rainHash(i+vec2(1.,0.)),f.x),
                 mix(rainHash(i+vec2(0.,1.)),rainHash(i+vec2(1.)),f.x),f.y);
    }
  ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
    float rain = ${amount};
    if (rain > .002) {
      vec2 p = roadSite.xz;
      vec2 ripple = texture2D(waterNoise, p * .26).rg - .5;
      vec3 gravel = texture2D(roadGravel,p*.214 + ripple*.004).rgb;
      vec3 fine = texture2D(roadGravel,p.yx*.46).rgb;
      float chips = clamp(dot(gravel,vec3(3.,6.,2.)) + fine.g*3., .24, 1.8);
      float cracks = rainField(p*9.7);
      float pool = .63*rainField(p*1.3) + .24*rainField(p*3.9) + .13*cracks;
      float film = smoothstep(.42, .615, pool + ripple.y*.15 - .11*(chips-.7));
      vec3 view = normalize(roadSite-cameraPosition);
      float fresnel = pow(1.-clamp(-view.y,0.,1.),3.);
      vec2 reflected = vec2(.5+view.x*.38, .53-view.y*.58) + ripple*.14;
      vec3 sky = texture2D(ranges, reflected).rgb;
      vec4 palm = texture2D(treeLine, vec2(fract(.46+view.x*1.4+ripple.x*.09), clamp(-view.y*1.95 + ripple.y*.16,0.,1.)));
      vec3 reflection = mix(sky, palm.rgb*.19, palm.a*.78);
      float shade = texture2D(treeLine,fract(p*vec2(.091,.13)+ripple*.061)).a;
      float sparkle = pow(max(0.,1.-abs(view.x-.22)*4.),5.);
      vec3 damp = min(outgoingLight,vec3(.55))*(1.-.48*shade)*(.97-.24*film)*(.81+.32*cracks);
      float lightPatch = rainField(p*.72+ripple*.23);
      damp *= mix(vec3(.33) + gravel*6.5 + fine*2., vec3(.82), .45*film);
      damp *= mix(.64,1.26,smoothstep(.3,.75,lightPatch));
      damp += (.034+.39*film)*(.28+.72*fresnel) * (reflection + vec3(1.,.91,.75)*sparkle*.16);
      // Wind-blown litter gathers just inside the edge paint.
      float bank = abs(p.x - (1.+2.65*sin((-p.y-54.)*.166)));
      vec2 cells = p * 3.2;
      float seed = rainHash(floor(cells));
      vec2 leaf = fract(cells) - .5;
      float angle = 31.*seed;
      leaf = mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*leaf;
      float blade = 1.-smoothstep(.07,.095,abs(leaf.y+.15*leaf.x*leaf.x)+.135*abs(leaf.x));
      float fallen = blade * step(abs(leaf.x),.27) * step(.99-.38*smoothstep(3.6,4.68,bank),seed);
      damp = mix(damp,vec3(.31,.138,.033)*(.46+seed*.47),fallen);
      outgoingLight = mix(outgoingLight,damp,rain);
    }
    #include <opaque_fragment>
  `);
}
