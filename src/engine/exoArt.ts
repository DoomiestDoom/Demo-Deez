import {
  AdditiveBlending,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
} from 'three';
import { createNoiseVolume, emissionGLSL, noiseGLSL } from './celestialTextures.ts';
import type { Host, Planet } from './exoplanets.ts';
import type { Component } from './multipleTypes.ts';

export type StarLight = { position: Vector3; luminosity: number };
export type ExoArt = {
  group: Group;
  update: (timeSeconds: number, directionToStar: Vector3, lights?: StarLight[]) => void;
  dispose: () => void;
};

// These are artist's impressions, never a reconstruction of measured features.
// A stable seed varies the details without modifying the catalog or orbital data.
function seed(name: string) {
  let n = 2166136261;
  for (const c of name) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  const random = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296) * 64;
  return new Vector3(random(), random(), random());
}

// Display-referred colors, independent of exposure in the rest of the scene.
function rgb(hex: number) {
  return new Vector3(hex >> 16, (hex >> 8) & 255, hex & 255).multiplyScalar(1 / 255);
}

const surfaceVertex = /* glsl */ `
  #include <logdepthbuf_pars_vertex>
  varying vec3 vPoint, vNormal, vEye;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.);
    vPoint = position;
    vNormal = (normalMatrix * normal) * mat3(viewMatrix);
    vEye = (isOrthographic ? vec3(0.,0.,1.) : -eye.xyz) * mat3(viewMatrix);
    gl_Position = projectionMatrix * eye;
    #include <logdepthbuf_vertex>
  }
`;

const surface = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  ${noiseGLSL}
  varying vec3 vPoint, vNormal, vEye;
  uniform vec3 uSeed, uBright, uDark, uLimb;
  uniform float uDetail;
`;

const photosphere = /* glsl */ `
  ${surface}
  ${emissionGLSL}
  uniform float uCompact;
  void main() {
    #include <logdepthbuf_fragment>
    vec3 p = normalize(vPoint);
    float mu = clamp(dot(normalize(vNormal), normalize(vEye)), 0., 1.);
    float t = uTime * .058;
    vec3 q = p * uDetail + uSeed;
    float activeRegion = fbm(q * 1.93 + t * .23);
    vec3 flow = vec3(activeRegion, noise3(q * 2.3 + t), noise3(q * 3.5 - t)) - .5;
    vec3 cell = q * 5.1 + flow * 2.;
    float plumes = fbm(cell);
    float grain = noise3(cell * 4. + flow * 3. + t * 3.);
    float granules = noise3(q * 57. + flow * 4. - t * 3.);
    float filaments = 1. - smoothstep(.01,.115,abs(plumes - .62));
    float heat = .36 + .88*(plumes-.5) + .47*(grain-.5) + .36*(granules-.5) + .20*filaments;
    vec3 color = mix(uDark, uBright, smoothstep(-.24, .92, heat + .22 * mu));
    color *= .63 + .36 * sqrt(mu) + .34 * (heat - .4);
    float spots = activeRegion + .18 * (plumes - .5) + .16 * (grain - .5);
    float belts = 1. - smoothstep(.38,.78, abs(p.y));
    color *= 1. - belts * (.3 * smoothstep(.73,.79,spots) + .54 * smoothstep(.79,.84,spots));
    color += uBright * .31 * (1. - smoothstep(.03,.20,mu));
    color = mix(color, uBright * (.68 + .37 * sqrt(mu) + .025 * (grain - .5)), uCompact);
    gl_FragColor = vec4(emission(color), 1.);
  }
`;

const illumination = /* glsl */ `
  uniform vec4 sources[4];
  uniform int sourceCount;
  float incidenceAt(vec3 n) {
    if(sourceCount==1)return dot(n,sources[0].xyz);
    float light=0.;
    for(int j=0;j<4;j++){
      if(j>=sourceCount) break;
      // Sum illuminated hemispheres separately, so opposite suns don't cancel.
      light+=sources[j].w*max(-.09,dot(n,sources[j].xyz));
    }
    return light;
  }
`;

const planetSurface = /* glsl */ `
  ${surface}
  ${illumination}
  uniform vec3 uStorm;
  uniform float uHeat, uHaze;
  uniform bool uGas;

  // Twist the latitude field near eddies, then draw finer cloud streamers.
  // Animate only local turbulence. No rotation period is implied.
  vec3 swirl(vec3 p, vec3 center, float size) {
    vec3 east = normalize(cross(vec3(0.,1.,0.), center));
    vec3 north = cross(center, east);
    vec2 uv = vec2(dot(p,east), dot(p,north)*1.71);
    float angle = 4.5 * exp(-dot(uv,uv)/(size*size)) * step(0.,dot(p,center));
    float c = cos(angle), s = sin(angle);
    vec2 offset = mat2(c,s,-s,c)*uv - uv;
    return p + east*offset.x + north*offset.y/1.71;
  }

  vec3 cloudDeck(vec3 p) {
    float t = uTime * .022;
    p = swirl(p,uStorm,.11+uDetail*.0022);
    p = swirl(p,vec3(-uStorm.z,-uStorm.y,uStorm.x),.083);
    vec3 q = p * vec3(4.,6.,4.) + uSeed;
    float wind = fbm(q + vec3(t,0.,0.)) - .5;
    q.y += wind * .51;
    q.xz += wind * 1.9;
    float eddy = noise3(q * 1.44 + .22*t) - .5;
    q += eddy * .47;
    float curl = fbm(q * 3.4 - t) - .5;
    float y = p.y + .072*wind + .034*eddy + .027*curl;
    float band = noise3(vec3(uSeed.x, y*uDetail, uSeed.y));
    float jet = noise3(vec3(uSeed.z, y*uDetail*3.2, uSeed.y));
    float clouds = fbm(vec3(q.x, y*23., q.z) * 4.8 + curl);
    float shade = .52 + (band-.5)*.90 + (jet-.5)*.42 + .52*curl + .46*(clouds-.5) + .19*wind;
    shade += .085 * sin(23.*y + uSeed.y);
    return mix(uDark, uBright, smoothstep(-.12,1.1,shade)) * (.8 + .4*clouds);
  }

  vec3 minerals(vec3 p, out float height, out float melt) {
    vec3 q = p * uDetail + uSeed;
    vec3 warp = vec3(fbm(q), fbm(q*1.21), noise3(q*1.56)) - .5;
    q += (.30 + uSeed.y*.015) * warp;
    float base = fbm(q);
    float grit = fbm(q*6.3);
    float grain = noise3(q*53.);
    float plates = base + .18*(grit-.5) + .08*(grain-.5);
    float fault = abs(dot(p,uStorm) + .43*warp.y + .21*(base-.5) + .04*(grit-.5));
    float rift = 1. - smoothstep(.004,.052,fault);
    float cracks = 1. - smoothstep(.008,.065,abs(plates - .41));
    float ridges = 1. - abs(grit*2.-1.);
    float lowlands = 1. - smoothstep(.39,.49,plates);
    height = plates + .18*ridges + .07*grain - .09*cracks - .17*rift - .12*lowlands;
    melt = .72 - 1.65*plates + .18*cracks + .17*grit + .14*grain + .24*rift;
    float terrain = smoothstep(.28,.78,plates) + .13 - .32*lowlands;
    vec3 albedo = mix(uDark,uBright,clamp(terrain,0.,1.));
    albedo *= .66 + .44*grit + .25*grain + .07*ridges - .21*cracks - .32*rift;
    return albedo;
  }

  void main() {
    #include <logdepthbuf_fragment>
    vec3 p = normalize(vPoint), n = normalize(vNormal), eye = normalize(vEye);
    float mu = clamp(dot(n,eye), 0., 1.);
    float incidence = incidenceAt(n);
    float rim = pow(1.-mu,2.85);
    float small = smoothstep(.018,.16,length(fwidth(p)));
    vec3 color;
    float heat = uHeat;
    if (uGas) {
      color = cloudDeck(p);
      heat *= .28 + .53 * max(0.,incidence);
    } else {
      float height, melt;
      color = minerals(p,height,melt);
      // Recover slopes on the sphere at the current pixel scale.
      vec3 dx = dFdx(n), dy = dFdy(n);
      vec3 tx = cross(dy,n), ty = cross(n,dx);
      vec3 slope = (dFdx(height)*tx + dFdy(height)*ty) / max(abs(dot(dx,tx)),1e-10);
      vec3 normal = normalize(n - .003 * slope / (1. + .008 * length(slope)));
      incidence = mix(incidence,incidenceAt(normal),smoothstep(-.02,.2,incidence));
      heat *= smoothstep(.03,.84,melt + .26*max(0.,incidence));
    }
    float day = smoothstep(-.09,.18,incidence);
    float exposure = (.14 + .86*sqrt(max(0.,incidence))) * day;
    vec3 fill = vec3(.085,.10,.14) + .13 * small;
    color *= fill + exposure;
    color += uLimb * uHaze * (.07 * day + (.19 + .57*day) * rim);
    color += vec3(1.42,.26,.035) * heat + vec3(.09,.68,.34) * heat*heat*heat;
    vec3 excess = max(vec3(0.),color - .78);
    gl_FragColor = vec4(min(color, vec3(.78)) + excess / (1. + 3.9*excess), 1.);
  }
`;

// A plane through the center, perpendicular to the view ray. Correct the
// subtended angle at close range so the glow meets the projected limb.
const haloVertex = /* glsl */ `
  #include <logdepthbuf_pars_vertex>
  uniform float uExtent;
  varying vec2 vPlane;
  varying vec3 vRadial, vTangent;
  void main() {
    vec4 center = modelViewMatrix[3];
    float radius = length(modelViewMatrix[0].xyz);
    float ratio = isOrthographic ? 0. : min(.999,radius / max(length(center.xyz),1.e-12));
    vec3 eye = isOrthographic ? vec3(0.,0.,1.) : -normalize(center.xyz);
    vec3 right = normalize(cross(abs(eye.y) < .99 ? vec3(0.,1.,0.) : vec3(1.,0.,0.),eye));
    vec3 up = cross(eye,right);
    vPlane = position.xy * uExtent;
    vec3 offset = vPlane.x * right + vPlane.y * up;
    float tangent = sqrt(1. - ratio*ratio);
    vRadial = offset * mat3(viewMatrix);
    vTangent = ratio * eye * mat3(viewMatrix);
    center.xyz += offset * radius / tangent;
    gl_Position = projectionMatrix * center;
    #include <logdepthbuf_vertex>
  }
`;

const halo = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  varying vec2 vPlane;
  varying vec3 vRadial, vTangent;
  uniform vec3 uLimb;
  vec3 surfaceNormal() {
    return normalize(vRadial)*sqrt(max(0.,1. - dot(vTangent,vTangent))) + vTangent;
  }
`;

const corona = /* glsl */ `
  ${halo}
  ${emissionGLSL}
  ${noiseGLSL}
  uniform vec3 uSeed, uBright;
  uniform float uCompact;
  void main() {
    #include <logdepthbuf_fragment>
    float d = max(0.,length(vPlane)-1.);
    // Blend subpixel streamers into a smooth halo in the system view.
    float detail = 1. - smoothstep(.008,.082,length(fwidth(vPlane)));
    float aureole = .19 * exp(-1.72*d) + .075 * exp(-.93*d);
    if (uCompact > .99) {
      gl_FragColor = vec4(uLimb*.55*exp(-6.*d),1.);
      return;
    }
    if (d > .76) {
      gl_FragColor = vec4(uLimb*aureole*(1. - smoothstep(3.5,5.,d)),1.);
      return;
    }
    float t = uTime * .085;
    vec3 q = surfaceNormal()*7. + uSeed;
    float region = noise3(q + t*.13);
    float thread = noise3(q*6. + region*1.7 + .5*t);
    float ray = noise3(q*28. + d*2. - t);
    float wisps = mix(.30,.06 + region*thread*.68 + ray*.22,detail) * exp(-d*9.);
    float edge = .61 * exp(-d*mix(28.,54.,detail));
    float arch = .14 * smoothstep(.46,.96,region) + .028*(thread-.5) + .011*ray;
    float flare = exp(-abs(d-arch)*93.) * smoothstep(.56,.8,region);
    float inner = exp(-abs(d-arch*.72)*95.) * thread;
    vec3 color = uLimb*(aureole + wisps) + uBright*(edge + detail*(.52*flare + .31*inner));
    gl_FragColor = vec4(emission(color), 1.);
  }
`;

const air = /* glsl */ `
  ${halo}
  ${illumination}
  uniform float uHaze;
  void main() {
    #include <logdepthbuf_fragment>
    float d = max(0.,length(vPlane)-1.);
    float lit = smoothstep(-.32,.85,incidenceAt(surfaceNormal()));
    float haze = .48 * exp(-d*82.) + .18*exp(-d*19.);
    gl_FragColor = vec4(uLimb * uHaze * (.17 + .83*lit) * haze, 1.);
  }
`;

function assets() {
  return {
    sphere: new SphereGeometry(1, 128, 80),
    plane: new PlaneGeometry(2, 2),
    noise: createNoiseVolume(),
    users: 0,
  };
}
let shared: ReturnType<typeof assets> | undefined;

type Style = {
  star: boolean;
  seed: Vector3;
  bright: Vector3;
  dark: Vector3;
  limb: Vector3;
  detail: number;
  gas?: boolean;
  heat?: number;
  haze?: number;
};

function body(
  style: Style,
): ExoArt & { setSurface: (temperature: number, radius: number, compact: boolean) => void } {
  const library = (shared ??= assets());
  library.users++;
  const group = new Group();
  const uniforms = {
    uNoise: { value: library.noise },
    uTime: { value: 0 },
    uCompact: { value: 0 },
    uSeed: { value: style.seed },
    uBright: { value: style.bright },
    uDark: { value: style.dark },
    uLimb: { value: style.limb },
    sources: { value: Array.from({ length: 4 }, () => new Vector4(1, 0, 0, 1)) },
    sourceCount: { value: 1 },
    uDetail: { value: style.detail },
    uStorm: {
      value: new Vector3(
        Math.sin(style.seed.x),
        0.6 * Math.cos(style.seed.y),
        Math.cos(style.seed.x),
      ).normalize(),
    },
    uGas: { value: style.gas ?? false },
    uHeat: { value: style.heat ?? 0 },
    uHaze: { value: style.haze ?? 0 },
    uExtent: { value: style.star ? 6 : 1.35 },
  };
  const opaque = new ShaderMaterial({
    uniforms,
    toneMapped: false,
    vertexShader: surfaceVertex,
    fragmentShader: style.star ? photosphere : planetSurface,
  });
  const luminous = new ShaderMaterial({
    uniforms,
    toneMapped: false,
    vertexShader: haloVertex,
    fragmentShader: style.star ? corona : air,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const glow = new Mesh(library.plane, luminous);
  glow.frustumCulled = false;
  glow.raycast = () => {};
  group.add(new Mesh(library.sphere, opaque), glow);
  let disposed = false;
  return {
    group,
    setSurface(temperature, radius, compact) {
      const palette = stellarPalette(temperature, radius);
      uniforms.uBright.value.copy(palette.bright);
      uniforms.uLimb.value.copy(palette.limb);
      uniforms.uDark.value.copy(palette.dark);
      uniforms.uDetail.value = palette.detail;
      uniforms.uCompact.value = Number(compact);
    },
    update(timeSeconds, directionToStar, lights) {
      uniforms.uTime.value = timeSeconds;
      if (style.star) return;
      const rays = uniforms.sources.value;
      const count = Math.min(lights?.length ?? 0, rays.length);
      uniforms.sourceCount.value = count || 1;
      if (!lights || !count) {
        const k = 1 / (directionToStar.length() || 1);
        rays[0].set(directionToStar.x * k, directionToStar.y * k, directionToStar.z * k, 1);
        return;
      }
      let flux = 0;
      for (let i = 0; i < count; i++) {
        const { position, luminosity } = lights[i];
        const d = Math.max(1e-12, position.distanceTo(group.position));
        const f = luminosity / (d * d);
        rays[i].set(
          (position.x - group.position.x) / d,
          (position.y - group.position.y) / d,
          (position.z - group.position.z) / d,
          f,
        );
        flux += f;
      }
      for (let i = 0; i < count; i++) rays[i].w /= flux || 1;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.removeFromParent();
      opaque.dispose();
      luminous.dispose();
      if (--library.users === 0) {
        library.noise.dispose();
        library.plane.dispose();
        library.sphere.dispose();
        shared = undefined;
      }
    },
  };
}

// Broad stellar colors only. Temperature shifts the palette continuously.
// https://science.nasa.gov/exoplanets/stars/
const stars = [
  [2200, 0xffad72, 0xc2250e, 0xff4214],
  [3900, 0xffddab, 0xe14b16, 0xff6a1c],
  [5800, 0xffffec, 0xfda040, 0xff983e],
  [7600, 0xffffff, 0xffddb8, 0xffdaaa],
  [13000, 0xedfaff, 0x558ce2, 0x66b9ff],
  [30000, 0xd2f5ff, 0x4379cb, 0x4199ff],
];

export function componentStyle(star: Component) {
  return { ...star, spectral: star.spectral ?? (star.mass < 0.6 ? 'M' : star.mass < 0.9 ? 'K' : null) };
}

export function stellarLuminosity(star: Component) {
  return star.radius && star.temperature
    ? star.radius ** 2 * (star.temperature / 5772) ** 4
    : star.mass ** 3.5;
}

export function makeStar(host: Pick<Host, 'name' | 'spectral' | 'temperature' | 'radius'>) {
  const spectral = host.spectral?.trim().charAt(0).toUpperCase() ?? '';
  const anchor = [30000, 13000, 8600, 6800, 5600, 4500, 3100]['OBAFGKM'.indexOf(spectral)];
  const t = host.temperature ?? (spectral && anchor ? anchor : 6200);
  const radius = host.radius ?? 1;
  const art = body({ star: true, seed: seed(host.name), ...stellarPalette(t, radius) });
  return { ...art, resetSurface: () => art.setSurface(t, radius, false) };
}

function stellarPalette(t: number, radius: number) {
  let i = 1;
  while (i < stars.length - 1 && t > stars[i][0]) i++;
  const b = stars[i],
    a = stars[i - 1];
  const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const channel = (j: number) => rgb(a[j]).lerp(rgb(b[j]), k);
  return {
    bright: channel(1),
    dark: channel(2),
    limb: channel(3),
    detail: Math.min(11, Math.max(4, 7 * Math.pow(radius, 0.16))),
  };
}

// Visual choices only. Intermediate radii do not uniquely determine composition.
// Equilibrium temperatures guide colors, not actual surface or air temperatures.
// https://science.nasa.gov/exoplanets/planet-types/
export function makePlanet(planet: Planet) {
  const s = seed(planet.name);
  const r = planet.radius,
    m = planet.mass,
    t = planet.temperature;
  const gas = r != null ? r >= 2 : m != null && m >= 10;
  const giant = r != null ? r >= 6 : m != null && m >= 60;
  const hot = t != null && t >= 900;
  const cold = t != null && t < 200;
  const heat = Math.max(0, Math.min(1, ((t ?? 0) - 1200) / 1100));
  let shades: number[][];
  if (gas && hot)
    shades = [
      [0xffe9c2, 0x9a4f46, 0xff9856],
      [0xffe7d7, 0x645378, 0xf8b7a2],
    ];
  else if (giant)
    shades = [
      [0xfff4df, 0x95563b, 0xfacad2],
      [0xf6ebc8, 0x766055, 0xd4e0ff],
      [0xeae2d0, 0x3b5c79, 0xb2e1ff],
    ];
  else if (gas)
    shades = [
      [0xd5f7f3, 0x187890, 0x93ecff],
      [0xb9e4ff, 0x335884, 0x8ec1ff],
    ];
  else if (hot)
    shades = [
      [0xbb8472, 0x322838, 0xff8647],
      [0xdbad83, 0x382f36, 0xffaa67],
    ];
  else if (cold)
    shades = [
      [0xe7f9ff, 0x486b82, 0x9ac9ff],
      [0xf4eedc, 0x56617a, 0xc3dfff],
    ];
  else
    shades = [
      [0xeac794, 0x61402f, 0xfdb879],
      [0xdfd2b8, 0x454551, 0x92c6ff],
      [0xf2b78a, 0x763825, 0xf2ad7f],
      [0xc7c2ae, 0x374352, 0xa4daff],
    ];
  const [bright, dark, limb] = shades[Math.floor(s.x) % shades.length].map(rgb);
  return body({
    star: false,
    seed: s,
    bright,
    dark,
    limb,
    gas,
    heat,
    detail: gas ? (giant ? 19 : 9) + s.z * 0.11 : 2.1 + s.z * 0.056,
    haze: gas ? 0.9 : hot ? 0.28 : Math.min(0.68, 0.39 * (r ?? 1)),
  });
}
