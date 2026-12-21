import { Color, Group, LinearSRGBColorSpace, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import type { WorldName } from './starChart.ts';
import { battleStation } from './battleStation.ts';
import { createNoiseVolume, emissionGLSL, noiseGLSL } from './celestialTextures.ts';

// The palettes belong to the fictional chart alone. Sea level cuts into the
// procedural terrain, from dry rock (0) to an unbroken ocean (1).
const kinds = { TERRAIN: 0, CITY: 1, GAS: 2, LAVA: 3 };
type Palette = [low: number, high: number, air: number, sea: number, cloud: number, kind?: number];
const palettes: Record<WorldName, Palette> = {
  Coruscant: [0x272944, 0xb1a998, 0x76bcff, 0, 0, kinds.CITY],
  Tatooine: [0x964323, 0xffdc91, 0xffb762, 0, 0.08],
  Hoth: [0x77afd6, 0xfaffff, 0xb1ebff, 0, 0.48],
  Bespin: [0xb85239, 0xffdeb0, 0xffc8a2, 0, 0, kinds.GAS],
  Endor: [0x104837, 0x9cb960, 0x84d6ff, 0.43, 0.38],
  Mustafar: [0x190e14, 0x765046, 0xff5022, 0, 0, kinds.LAVA],
  Dagobah: [0x262d22, 0x91a257, 0xccdea2, 0.37, 0.64],
  Naboo: [0x588f47, 0xe7c776, 0x75bcff, 0.5, 0.43],
  Kamino: [0x10294b, 0x387896, 0x82bcff, 1, 0.81],
  Kashyyyk: [0x063f29, 0x90c85b, 0x74dfec, 0.49, 0.34],
  'Yavin 4': [0x294b20, 0xbac946, 0xa0f9ec, 0.39, 0.27],
  Mandalore: [0x584953, 0xe2d8ba, 0xb1cbee, 0, 0.13],
};

const vertexShader = /* glsl */ `
  #include <logdepthbuf_pars_vertex>
  varying vec3 point, surfaceNormal, eye;
  void main() {
    vec4 view = modelViewMatrix * vec4(position,1.);
    point = position;
    surfaceNormal = normalMatrix * normal;
    eye = isOrthographic ? vec3(0.,0.,1.) : -view.xyz;
    gl_Position = projectionMatrix * view;
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  ${noiseGLSL}
  ${emissionGLSL}
  uniform int kind;
  uniform vec3 low, high, air;
  uniform float sea, cloud, seed;
  varying vec3 point, surfaceNormal, eye;

  void main() {
    #include <logdepthbuf_fragment>
    vec3 p = normalize(point), n = normalize(surfaceNormal), v = normalize(eye);
    vec3 light = normalize(vec3(-.8, .54, .31));
    float incidence = dot(n,light);
    float day = smoothstep(-.1,.22,incidence);
    float edge = 1. - clamp(dot(n,v),0.,1.);
    vec3 q = p * 3.7 + seed;
    float wind = fbm(q) - .5;
    q += vec3(wind, fbm(q.yzx) - .5, fbm(q.zxy) - .5);
    float grit = fbm(q*8.) - .5;
    float grain = noise3(p*120.) - .5;
    float height = fbm(q) + .26*grit + .08*grain;
    vec3 color = mix(low,high,smoothstep(.25,.68,height));
    vec3 glow = vec3(0.);
    float water = 0.;
    if (kind == GAS) {
      float lat = p.y + .09*wind + .023*grit;
      float belts = fbm(vec3(2.,lat*15.,5.)) + .35*grit;
      float jets = noise3(vec3(q.x,lat*113.,q.z)) - .5;
      color = mix(low,high,smoothstep(.16,.75,belts + .24*jets));
    } else if (kind == CITY) {
      // Major avenues and concentric districts punctuate clusters of lights.
      vec3 block = abs(fract(p*10.) - .5);
      float road = 1. - smoothstep(.01,.07,min(block.x,min(block.y,block.z)));
      float hub = length(fract(p * 2.8) - .5);
      float rings = 1. - smoothstep(.008,.035,min(abs(hub-.24), abs(hub-.33)));
      float windows = smoothstep(.07,.37,grain + .8*grit);
      glow = vec3(1.,.65,.28) * (.47*road + .74*rings + 1.3*windows) *
             smoothstep(.29,.59,height) * (1. - .75*day);
      color *= .78 + grain + .25*road;
    } else {
      if (kind == LAVA) {
        float rift = abs(height - .45);
        float heat = exp(-rift*37.) * (1. + 1.6*grit) + .5*(1. - smoothstep(.23,.35,height));
        glow = vec3(2.5,.22,.02)*heat + vec3(.0,.55,.05)*heat*heat;
      } else {
        water = 1. - smoothstep(sea-.012,sea+.012,height);
        vec3 ocean = mix(vec3(.03,.12,.32),vec3(.06,.58,.7),smoothstep(sea-.24,sea,height));
        color = mix(color,ocean,water);
        vec3 jet = vec3(q.x, q.y*1.9, q.z) * 2. + 2.7*wind;
        float mist = smoothstep(.76-cloud*.46,.98-cloud*.46,fbm(jet) + .33*grit);
        color = mix(color,vec3(.94,.97,1.),mist);
        water *= 1. - mist;
      }
      // Use local slopes so the ridges pick up sunlight as the globe turns.
      vec3 dx = dFdx(n), dy = dFdy(n), tx = cross(dy,n), ty = cross(n,dx);
      vec3 slope = (dFdx(height)*tx + dFdy(height)*ty) / max(abs(dot(dx,tx)),1e-9);
      vec3 rock = normalize(n - .004*slope / (1. + .009*length(slope)));
      incidence = mix(incidence,dot(rock,light),day*(1.-water));
      color *= 1. + .44*grit + .15*grain;
    }
    color *= vec3(.065,.07,.105) + day*(.12 + .95*sqrt(max(0.,incidence)));
    color += .42*water*pow(max(dot(n,normalize(light+v)),0.),46.);
    color += air * (.15 + .85*day) * (.04 + .45*pow(edge,3.) + .65*pow(edge,14.));
    gl_FragColor = vec4(emission(color + glow),1.);
  }
`;

export function createFarWorld() {
  const group = new Group();
  const geometry = new SphereGeometry(1, 128, 80);
  const uniforms = {
    uNoise: { value: createNoiseVolume() },
    low: { value: new Color() },
    high: { value: new Color() },
    air: { value: new Color() },
    sea: { value: 0 },
    cloud: { value: 0 },
    kind: { value: 0 },
    seed: { value: 0 },
  };
  const material = new ShaderMaterial({ vertexShader, fragmentShader, defines: kinds, uniforms, toneMapped: false });
  const globe = new Mesh(geometry, material);
  group.add(globe);
  let station: ReturnType<typeof battleStation> | undefined;
  return {
    group,
    show(name: WorldName | 'Death Star') {
      globe.visible = name !== 'Death Star';
      if (name === 'Death Star') {
        if (!station) {
          station = battleStation();
          group.add(station);
        }
        station.visible = true;
        return;
      }
      if (station) station.visible = false;
      const [low, high, air, sea, cloud, kind = kinds.TERRAIN] = palettes[name];
      // Keep the palette in display RGB, like Orbitona's other art shaders.
      uniforms.low.value.setHex(low, LinearSRGBColorSpace);
      uniforms.high.value.setHex(high, LinearSRGBColorSpace);
      uniforms.air.value.setHex(air, LinearSRGBColorSpace);
      uniforms.sea.value = sea;
      uniforms.cloud.value = cloud;
      uniforms.kind.value = kind;
      uniforms.seed.value = (low % 997) / 16;
    },
    dispose() {
      group.removeFromParent();
      station?.geometry.dispose();
      station?.material.dispose();
      geometry.dispose();
      material.dispose();
      uniforms.uNoise.value.dispose();
    },
  };
}
