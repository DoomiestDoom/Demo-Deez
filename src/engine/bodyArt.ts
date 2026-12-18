import * as THREE from 'three';
import type { BodyClass } from '../types';
import { createEarthMask, createNoiseVolume, emissionGLSL, noiseGLSL, planetGLSL } from './celestialTextures';
import { catalogFrame, solarFrame } from './solarRotation';
import { DAYS_PER_UNIT, KM_PER_UNIT } from './solar';
import type { StellarSample } from './stellarTracks';
import { loadSurfaceMap } from './surfaceMaps';
export { solarSpin } from './solarRotation';

type Palette = [name: string, base: string, shadow: string, atmosphere: string, contrast: number];
const planets: Palette[] = [
  ['Earth', '#3368ad', '#237465', '#61beff', 1],
  ['Mars', '#ff995e', '#93432e', '#ff9266', 0.48],
  ['Ice', '#dbe7ff', '#398dc6', '#88dffe', 0.7],
  ['Mercury', '#bfb7ae', '#79736f', '#d2c5af', 0.03],
  ['Verdant', '#cecc93', '#33876a', '#77e2c1', 0.69],
  ['Venus', '#ffebbd', '#bd7637', '#ffd285', 0.85],
  ['Moon', '#e2dedb', '#797679', '#cad0df', 0.12],
];
const giants: Palette[] = [
  ['Jupiter', '#fff3d9', '#a35c3c', '#efb78e', 1],
  ['Saturn', '#fff3d1', '#bd8b59', '#ffdda2', 0.4],
  ['Neptune', '#499eff', '#2048bd', '#639bff', 0.2],
  ['Violet', '#dcbee8', '#643bc0', '#ba99ff', 0.65],
  ['Uranus', '#b8f4f7', '#6ab9ce', '#86e1ea', 0.14],
];
// Venus has very low visible cloud contrast. Natural-color Neptune is close to
// Uranus, with slightly more blue than its neighbor.
// https://science.nasa.gov/image-article/apod-2012-march-1-multicolor-venus/
// https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0
const solarColors: Partial<Record<number, Palette>> = {
  2: ['Venus', '#fff3d9', '#e0cda4', '#ffe9bf', 0.12],
  8: ['Neptune', '#a4d8e6', '#659ebc', '#84c4eb', 0.17],
};

// Procedural interpretations of NASA's moon descriptions and Cassini,
// Galileo and Voyager imagery. Axes in km follow NAIF PCK 00011.
// https://science.nasa.gov/solar-system/moons/
// https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc
type MoonAppearance = [
  name: string,
  surface: number,
  light: string,
  dark: string,
  axes?: [number, number, number],
];
const smallWorlds: MoonAppearance[] = [
  ['Phobos', 29, '#a29286', '#493e3a', [13, 11.4, 9.1]],
  ['Deimos', 30, '#b5a799', '#746259', [7.8, 6, 5.1]],
  ['Io', 20, '#f8df8d', '#b96334', [1829.4, 1819.4, 1815.7]],
  ['Europa', 21, '#f4ebd5', '#92543c', [1562.6, 1560.3, 1559.5]],
  ['Ganymede', 22, '#cfc8b8', '#65594c'],
  ['Callisto', 23, '#968977', '#393936'],
  ['Amalthea', 6, '#bf7859', '#68332e', [125, 73, 64]],
  ['Titan', 24, '#ffcd71', '#bd6a24', [2575.15, 2574.78, 2574.47]],
  ['Enceladus', 25, '#f8fcff', '#6896b7', [256.6, 251.4, 248.3]],
  ['Iapetus', 27, '#e4ded6', '#49392c', [745.7, 745.7, 712.1]],
  ['Mimas', 28, '#d2ceca', '#736d68', [207.8, 196.7, 190.6]],
  ['Tethys', 28, '#ededed', '#a5a5a8', [538.4, 528.3, 526.3]],
  ['Dione', 31, '#dddfe0', '#8a827e', [563.4, 561.3, 559.6]],
  ['Rhea', 6, '#dfdedc', '#a7a197', [765, 763.1, 762.4]],
  ['Hyperion', 6, '#c5aa94', '#624738', [180.1, 133, 102.7]],
  ['Miranda', 31, '#cbc7c2', '#777373', [240.4, 234.2, 232.9]],
  ['Ariel', 31, '#cbc9c5', '#87817b', [581.1, 577.9, 577.7]],
  ['Umbriel', 6, '#898483', '#4e4a48'],
  ['Titania', 31, '#bab5af', '#716e69'],
  ['Oberon', 6, '#a09994', '#605954'],
  ['Triton', 26, '#f1d5cb', '#919487'],
  ['Charon', 35, '#c2bcb4', '#766762'],
  // Axis ratios from Weaver et al., Science 351 (2016), Table 2.
  ['Styx', 6, '#cac8c6', '#8b8480', [16, 9, 8]],
  ['Nix', 6, '#e1dfdb', '#a79490', [50, 35, 33]],
  ['Kerberos', 6, '#d9d7d1', '#867f7a', [19, 10, 9]],
  ['Hydra', 6, '#e6e6e6', '#918d89', [65, 45, 25]],
  ['Proteus', 6, '#90867e', '#494144', [218, 208, 201]],
];
// Asteroids and moons can share names, including Europa, Io and Dione.
const beltWorlds: MoonAppearance[] = [
  // Dawn shape models of Ceres and Vesta, and stellar occultation of Haumea:
  // https://sbnarchive.psi.edu/pds3/dawn/grav/DWNCGRS_2_v3_181005/DOCUMENT/CERES_COORD_SYS_180628.PDF
  // https://elib.dlr.de/190267/1/Michalik%20-%202022%20-%20The%20Pitted%20Impact%20Deposits%20on%20Asteroid%204%20Vesta%20An.pdf
  // https://academic.oup.com/mnras/article/478/3/3159/5042072
  ['Ceres', 32, '#ada79f', '#575656', [482.1, 482.1, 445.94]],
  ['Pluto', 33, '#d6b592', '#875343'],
  ['Vesta', 34, '#bbb4aa', '#615959', [286, 279, 223]],
  ['Pallas', 6, '#a7a398', '#645e57'],
  ['Hygiea', 6, '#8a817a', '#474442'],
  ['Haumea', 6, '#e8e8e5', '#989390', [1161, 852, 513]],
  ['Makemake', 6, '#d6a588', '#965039'],
  ['Quaoar', 6, '#b18270', '#6d4939'],
  // Illustrative palettes based on reflectivity and broad color, not surface maps.
  // https://www.eso.org/public/news/eso1142/
  // https://science.nasa.gov/photojournal/artists-concept-of-sedna/
  // https://arxiv.org/abs/1108.1418
  ['Eris', 6, '#fffaf4', '#c9bfb9'],
  ['Sedna', 6, '#cf8061', '#733e32'],
  ['Gonggong', 6, '#b26c58', '#5c302b'],
];
const stars = [
  ['#fffbd9', '#ffa83f', '#ff5d13'],
  ['#f3ffff', '#65ceff', '#2e62ff'],
  ['#fff2d7', '#ff6e49', '#df2e21'],
  ['#ffffff', '#c4e7ff', '#6da9ff'],
];

const surfaceVertex = /* glsl */ `
  varying vec3 vPosition, vNormal, vEye;
  varying vec2 vUv;
  void main() {
    // Model-view translation is computed in double precision on the CPU.
    // This preserves close-up detail on tiny planets far from the origin.
    vec4 eye = modelViewMatrix * vec4(position,1.);
    vPosition = normalize(position);
    vNormal = normalize(normalMatrix * normal) * mat3(viewMatrix);
    vEye = -eye.xyz * mat3(viewMatrix);
    vUv = uv;
    gl_Position = projectionMatrix * eye;
  }
`;

// The stellar activity is illustrative. Sunspots, faculae and photospheric
// granules are attached to the rotating core. https://science.nasa.gov/sun/facts/
const starFragment = /* glsl */ `
  ${noiseGLSL}
  ${emissionGLSL}
  varying vec3 vPosition, vNormal, vEye;
  uniform vec3 uCore, uFire, uGlow;
  uniform vec2 uEnvelope;
  void main() {
    vec3 p = normalize(vPosition);
    float face = max(0., dot(normalize(vNormal),normalize(vEye)));
    // A quiet, limb-darkened remnant as the hot core is exposed.
    vec3 disk = uCore * (.53 + .86 * face);
    if (uEnvelope.y >= 1.) {
      gl_FragColor = vec4(emission(disk),1.);
      return;
    }
    float t = uTime * .29;
    float activity = fbm(p * 5. + t);
    vec3 flow = 1.55 * (vec3(activity,fbm(p * 7.1 - t),fbm(p * 11.)) - .5);
    float cells = fbm(p * 21. + flow * 3.);
    float grain = fbm(p * 104. + 6. * flow + t * 4.);
    float granules = noise3(p * 388. + flow * 7. - t * 3.);
    float fine = 1. - smoothstep(.004,.023,length(fwidth(p)));
    float filaments = 1. - smoothstep(.01,.06,abs(cells - .42));
    float heat = (activity - .5) * 1.06 + (cells - .5) * .69 + (grain - .5) * .62 + filaments * .11;
    heat += .24 + face * .54 + .42 * (granules - .5) * fine;
    vec3 gas = mix(uGlow, uFire, smoothstep(-.1,.38,heat));
    gas = mix(gas,uCore,smoothstep(.26,1.,heat));
    gas += uFire * .45 * smoothstep(.79,1.2,heat);
    float activeZone = 1. - smoothstep(.38,.73,abs(p.y));
    float groups = fbm(p * 9. + .67 * flow + .06 * t);
    float spots = groups + .24 * (cells - .5) + .17 * (grain - .5) + .08 * (granules - .5);
    float penumbra = smoothstep(.725,.79,spots) * activeZone;
    float umbra = smoothstep(.79,.85,spots) * activeZone;
    gas += .24 * uCore * smoothstep(.62,.73,spots) * (1. - penumbra) * activeZone;
    gas *= (1. - .46 * penumbra) * (1. - .76 * umbra);
    gas += .34 * uCore * (1. - smoothstep(.02,.17,face));
    // Resolve larger convective patches on an expanded photosphere.
    if (uEnvelope.x > 0.) {
      float plume = fbm(p * 3.2 + .74 * flow + .15 * t);
      float warmth = .43 * face + 1.3 * (plume - .5) + .58 * (activity - .5) + .26 * (heat - .5);
      vec3 surface = mix(.6 * uGlow, uFire, smoothstep(-.32,.31,warmth));
      surface = mix(surface, uCore, smoothstep(.13,.9,warmth));
      gas = mix(gas, surface, uEnvelope.x);
    }
    if (uEnvelope.y > 0.) gas = mix(gas, disk, uEnvelope.y);
    gl_FragColor = vec4(emission(gas),1.);
  }
`;

// Camera-facing planes for the outer atmosphere and extended star corona.
// Center-plane depth leaves the opaque sphere and foreground objects intact.
const billboardVertex = /* glsl */ `
  uniform float uExtent, uFront, uFlattening;
  varying vec2 vPlane;
  varying vec3 vAxis;
  void main() {
    vec4 center = modelViewMatrix[3];
    float radius = length(modelViewMatrix[0].xyz);
    float distance = max(radius * 1.001,length(center.xyz));
    vec3 eye = -normalize(center.xyz);
    vec3 right = normalize(cross(vec3(0.,1.,0.),eye));
    vec3 up = cross(eye,right);
    center.xyz += eye * (uFront * radius);
    vPlane = position.xy * uExtent;
    float projected = radius * (distance - uFront * radius) / sqrt(distance * distance - radius * radius);
    vec3 offset = right * vPlane.x + up * vPlane.y;
    // Match the projected polar radius of an oblate planet's atmosphere.
    if (uFlattening > 0.) {
      vec3 pole = normalize(modelViewMatrix[1].xyz);
      vec3 projectedPole = pole - eye * dot(pole,eye);
      float d2 = dot(projectedPole,projectedPole);
      float shrink = 1. - sqrt(1. - d2 * uFlattening * (2. - uFlattening));
      offset -= projectedPole * (dot(projectedPole,offset) * shrink / max(d2,1e-6));
    }
    center.xyz += projected * offset;
    vAxis = normalize(mat3(viewMatrix) * vec3(.16,.92,-.36));
    gl_Position = projectionMatrix * center;
  }
`;

const coronaFragment = /* glsl */ `
  ${noiseGLSL}
  ${emissionGLSL}
  varying vec2 vPlane;
  uniform vec3 uCore, uFire, uGlow;
  uniform vec2 uEnvelope;
  void main() {
    float r = length(vPlane);
    if (r > 6.5) discard;
    float d = max(.0, r - 1.);
    // A compact remnant has a narrow halo without arched prominences.
    vec3 halo = .48 * uCore * exp(-7. * d);
    if (uEnvelope.y >= 1.) {
      gl_FragColor = vec4(halo,1.);
      return;
    }
    vec3 glow = uGlow * (.32 * exp(-1.76 * d) + .105 * exp(-.87 * d));
    glow += uFire * .66 * exp(-6. * d) + .7 * uCore * exp(-32. * d);

    if (d < 2.6) {
      vec2 arc = normalize(vPlane);
      float t = uTime * .75;
      vec3 point = vec3(arc * 9.,t + d * 2.);
      float plume = fbm(point);
      float rays = fbm(vec3(arc * 53., t + 7. * d + .9 * plume));
      float sparks = smoothstep(.46,.74,plume * .65 + rays * .35);
      glow += (uGlow * 1.2 + uFire * .96) * sparks * exp(-4.5 * d);
      glow += .19 * uFire * smoothstep(.37,.79, rays) * exp(-1.8 * d);
      // Arched prominences follow the limb, brighter at both footpoints.
      float angle = atan(arc.y,arc.x);
      float cell = angle * (9. / 3.14159265);
      float strength = smoothstep(.50,.80,noise3(vec3(floor(cell),.2,.25*t)));
      float height = .06 + .22 * strength;
      vec2 arch = vec2((fract(cell)-.5)*2.2,d / height);
      float loop = abs(length(arch) - 1. + .19 * (plume - .5));
      glow += (uFire + .35 * uCore) * exp(-11. * loop) * strength;
    }
    float spike = abs(vPlane.y) * 29. + d * .68;
    glow += uFire * .30 * exp(-spike);
    // Keep planets approaching the giant's limb visible.
    if (uEnvelope.x > 0.) glow *= mix(1.,.48 * exp(-3.5 * d),uEnvelope.x);
    if (uEnvelope.y > 0.) glow = mix(glow, halo, uEnvelope.y);
    glow *= 1. - smoothstep(4.,6.5,r);
    gl_FragColor = vec4(emission(glow),1.);
  }
`;

const planetFragment = /* glsl */ `
  ${noiseGLSL}
  ${planetGLSL}
  varying vec3 vPosition, vNormal, vEye;
  uniform vec3 uLight, uAir, uAxis, uSunlight;
  uniform bool uRings, uFlyby;
  void main() {
    vec3 p = normalize(vPosition);
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vEye);
    float view = clamp(dot(n,v),0.,1.);
    float water = 0.;
    vec3 albedo;
    if (uSurface == 0) albedo = earth(p,abs(p.y),water);
    else if (uMapped) {
      albedo = surfaceMap();
      if (uSurface == 33 || uSurface == 35) {
        // New Horizons grayscale mosaics. Fade the unobserved southern
        // latitudes into a plain illustrative surface, away from the seam.
        float tone = albedo.r;
        bool pluto = uSurface == 33;
        vec3 color = pluto ? mix(vec3(.38,.18,.115),vec3(1.,.96,.89),tone)
                           : mix(vec3(.19,.175,.17),vec3(.99,.98,.96),tone);
        if (!pluto) color *= mix(vec3(1.),vec3(1.,.78,.68),smoothstep(.77,.97,p.y));
        vec3 polar = pluto ? vec3(.69,.54,.44) : vec3(.52,.51,.50);
        albedo = mix(polar,color,smoothstep(-.35,-.19,p.y));
      }
      // Preserve the observed cloud structures while reducing false-color
      // contrast on Venus and the two ice giants. See docs/map-credits.md.
      if (uSurface == 5) albedo = mix(giant(p),albedo,.28);
      if (uSurface == 12 || uSurface == 14) {
        float detail = dot(albedo,vec3(.25,.6,.15)) - (uSurface == 12 ? .43 : .77);
        albedo = giant(p) + .44 * detail;
      }
      if (uSurface == 11) albedo = mix(albedo,giant(p),smoothstep(.954,.984,p.y));
    }
    else if (uSurface >= 20) albedo = satellite(p);
    else if (uSurface >= 10 || uSurface == 5) albedo = giant(p);
    else albedo = rocky(p);

    // Small changes in sunlight across crater rims and fissures make relief
    // visible near the terminator. Derivatives use local angular scale, so
    // magnifying a disk does not inflate its topography.
    if (uSurface == 3 || uSurface == 6 || (uSurface >= 20 && uSurface != 24)) {
      vec3 dx = dFdx(vEye), dy = dFdy(vEye);
      vec3 tx = cross(dy,n), ty = cross(n,dx);
      float h = dot(albedo,vec3(.25,.6,.15));
      float scale = length(dx) / max(1e-7,length(dFdx(p)));
      float area = max(1e-20,abs(dot(tx,dx)));
      vec3 slope = (dFdx(h)*tx + dFdy(h)*ty) * (.003 * scale / area);
      n = normalize(n + slope / (1. + 3. * length(slope)));
    }
    float incidence = dot(n,uLight);
    float day = smoothstep(-.35,.24,incidence);
    float direct = day * (.42 + .49 * sqrt(max(0.,incidence)));
    // Project the lit face onto the ring plane, casting a narrow equatorial shadow.
    float tilt = dot(uAxis,uLight);
    if (uRings && abs(tilt) > .001) {
      float distanceToRing = -dot(n,uAxis) / tilt;
      float r = length(n + uLight * distanceToRing);
      if (distanceToRing > 0.) direct *= 1. - .52 * smoothstep(1.25,1.55,r) * (1. - smoothstep(2.17,2.44,r));
    }
    float rim = pow(1. - view, 2.5);
    float air = uSurface == 0 ? 1. : uSurface >= 10 && uSurface < 20 ? .33 : .56 * uContrast;
    vec3 ambient = (uFlyby ? vec3(.047,.054,.084) : vec3(.23,.25,.32)) * (.50 + .77 * view);
    if (uSurface == 0) ambient += (uFlyby ? vec3(.015,.035,.076) : vec3(.08,.15,.28)) * (1. - day);
    vec3 color = albedo * (direct + ambient);
    color += uAir * (uFlyby ? .085 + .55 * day : .21 + .46 * day) * rim * (.51 + air);
    color += uAir * air * smoothstep(-.26,.02,incidence) * (1. - smoothstep(.02,.46,incidence)) * .19;
    color += vec3(.57,.75,1.) * water * pow(max(.0,dot(reflect(-uLight,n),v)),52.);
    color *= uSunlight;
    // Roll off the brightest ice and clouds without clipping surface contrast.
    vec3 excess = max(vec3(0.),color - .8);
    gl_FragColor = vec4(min(color,vec3(.8)) + excess / (1. + 3.7 * excess),1.);
  }
`;

const atmosphereFragment = /* glsl */ `
  varying vec2 vPlane;
  uniform vec3 uAir, uLight, uSunlight;
  uniform float uHaze;
  void main() {
    float d = length(vPlane) - 1.;
    float day = max(0.,dot(normalize(vPlane), (mat3(viewMatrix) * uLight).xy));
    float haze = .55 * exp(-max(0.,d) * 29.) + .24 * exp(-max(0.,d) * 6.);
    gl_FragColor = vec4(uSunlight * uAir * uHaze * (.27 + day) * haze * (1. - smoothstep(.3,.65,d)), 1.);
  }
`;

const ringFragment = /* glsl */ `
  ${noiseGLSL}
  uniform vec3 uAir, uLight, uSunlight;
  uniform bool uSaturn;
  uniform int uRingPlanet;
  varying vec3 vPoint;
  float narrow(float r, float center, float edge) {
    float width = max(.003,edge * .72);
    return (1. - smoothstep(0.,width,abs(r - center))) * min(1.,.026 / width);
  }
  void main() {
    float r = length(vPoint);
    float edge = max(fwidth(r), .002);
    // Shadow of the giant on the far arc, with a soft penumbra.
    float shadow = smoothstep(.9,1.04,length(vPoint - min(dot(vPoint,uLight),0.) * uLight));
    // Selected ring radii from https://pds-rings.seti.org/ . Enhance opacity
    // and width to resolve faint rings at the scale of a browser display.
    if (uRingPlanet == 5 || uRingPlanet == 7 || uRingPlanet == 8) {
      float dust;
      if (uRingPlanet == 5) {
        dust = .06 * smoothstep(1.74,1.76,r) * (1. - smoothstep(1.84,1.85,r));
      } else if (uRingPlanet == 7) {
        dust = .28 * narrow(r,51149./25362.,edge) + .18 * narrow(r,48300./25362.,edge)
             + .17 * narrow(r,45661./25362.,edge) + .13 * narrow(r,44718./25362.,edge);
      } else {
        dust = .17 * narrow(r,62933./24622.,edge) + .12 * narrow(r,53200./24622.,edge)
             + .03 * exp(-38. * abs(r - 42000./24622.));
      }
      gl_FragColor = vec4(uSunlight * vec3(.80,.76,.73) * (.15 + .85 * shadow),dust);
      return;
    }
    float band = noise3(vec3(30. * r,.13,.55)) + noise3(vec3(87. * r,.2,.52));
    float inner = smoothstep(1.22,1.63,r);
    float cassini = smoothstep(.032 - edge,.032 + edge,abs(r - 2.04));
    float grain = .82 + .28 * (band - 1.) + .17 * (noise3(vec3(330.*r,.2,.51)) - .5);
    float density = (.4 + .59 * inner) * cassini;
    density *= 1. - .35 * smoothstep(2.04,2.14,r);
    density *= 1. - .7 * (1. - smoothstep(.008,.008 + edge,abs(r - 2.32)));
    density *= 1. - smoothstep(2.4,2.45,r);
    if (uSaturn) {
      // Main ring boundaries and Encke gap, in km from Saturn's center.
      // https://pds-rings.seti.org/saturn/saturn_rings_table.html
      float km = r * 58232.;
      float blur = max(50., .5 * fwidth(km));
      density = .28 * smoothstep(74491. - blur,74491. + blur,km);
      density += .71 * smoothstep(91975. - blur,91975. + blur,km);
      density *= 1. - .92 * smoothstep(117570. - blur,117570. + blur,km);
      density += .62 * smoothstep(122050. - blur,122050. + blur,km);
      density *= smoothstep(161. - blur,161. + blur,abs(km - 133584.));
      density *= 1. - smoothstep(136770. - blur,136770. + blur,km);
    }
    vec3 color = mix(uAir, vec3(1.,.98,.96), .23 + .27 * inner) * grain;
    gl_FragColor = vec4(uSunlight * color * (.19 + .95 * shadow),density);
  }
`;

const holeFragment = /* glsl */ `
  ${noiseGLSL}
  ${emissionGLSL}
  varying vec2 vPlane;
  varying vec3 vAxis;
  void main() {
    vec2 dir = length(vAxis.xy) < .001 ? vec2(.0,1.) : normalize(vAxis.xy);
    vec2 p = vec2(dot(vPlane,vec2(dir.y,-dir.x)),dot(vPlane,dir));
    float r = length(p);
    float tilt = max(.09, abs(vAxis.z));
    float y = vAxis.z < .0 ? -p.y : p.y;
    float discR = length(vec2(p.x,y / tilt));
    float photonR = abs(r - 1.);
    float arcR = 1.26 + (r - 1.) * 2.4;
    float theta = atan(y / tilt,p.x);
    float heat = (1. - smoothstep(1.2,4.6,discR)) * smoothstep(1.16,1.42,discR);
    // Light from behind the horizon bends into two arcs above and below it.
    float arc = exp(-max(.0,arcR - 1.3) * 1.65) * smoothstep(1.,1.1,r);
    float lens = arc * (1. - smoothstep(.32,.92,tilt)) * smoothstep(.03,.4,abs(p.y));
    if (y > 0. && r < 1.) heat = 0.;
    float ring = heat > lens ? discR : arcR;
    float swirl = theta + ring * 2.8 + uTime * .75;
    vec2 flow = vec2(cos(swirl),sin(swirl));
    float grain = fbm(vec3(3. * flow,ring * 17.));
    float filaments = fbm(vec3(flow * 7. + uTime * .21,ring * 77. + 4. * grain));
    // Illustrative disk beaming and a stack of narrow photon arcs.
    // https://science.nasa.gov/universe/black-holes/anatomy/
    float beam = clamp(-p.x / max(.8,ring),-1.,1.) * sqrt(1. - tilt * tilt);
    float fuel = (grain + .68 * filaments + .04) * (1. + .5 * beam);
    float light = (heat + lens * 1.45) * fuel;
    vec3 color = vec3(1.,.34,.1) * .35 * exp(-1.9 * photonR) * smoothstep(.9,1.,r);
    color += mix(vec3(1.,.31,.05),vec3(1.,.94,.77),smoothstep(.60,1.33,light)) * light * 1.32;
    color += vec3(1.,.89,.65) * (.89 + .23 * beam) * exp(-38. * photonR);
    color += vec3(1.,.76,.51) * .33 * exp(-85. * abs(r - 1.09)) * lens;
    color = mix(color, color.bgr, .19 * max(0.,beam));
    gl_FragColor = vec4(emission(color), 1.);
  }
`;

// Each luminous clump carries its own diffuse swarm through the encounter.
// These subpixel grains add depth without becoming separate gravity sources.
function galaxyDust(seed: number, tint: THREE.Color) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cloud = new THREE.BufferGeometry();
  const count = 240;
  const data = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = random() * 2 * Math.PI;
    const r = -Math.log(0.006 + 0.994 * random()) * 3.7;
    data[i * 3] = r * Math.sin(a);
    data[i * 3 + 1] = (random() - 0.5) * (0.42 * r + 0.8);
    data[i * 3 + 2] = r * Math.cos(a);
    sizes[i] = 0.5 + 1.3 * random() ** 3;
  }
  cloud.setAttribute('position', new THREE.BufferAttribute(data, 3));
  cloud.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  return new THREE.Points(
    cloud,
    new THREE.ShaderMaterial({
      uniforms: { uTint: { value: tint } },
      vertexShader: /* glsl */ `
      attribute float size;
      varying float vLight;
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        vLight = size * .52;
        gl_PointSize = clamp(45. * projectionMatrix[1][1] * size / -p.z, 1., 5.);
        gl_Position = projectionMatrix * p;
      }
    `,
      fragmentShader: /* glsl */ `
      varying float vLight;
      uniform vec3 uTint;
      void main() {
        float a = (1. - smoothstep(.0,.5,length(gl_PointCoord - .5))) * vLight;
        gl_FragColor = vec4(mix(uTint, vec3(1.),.32 * vLight), a);
      }
    `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

function cometTail(radius: number) {
  const tail = new THREE.PlaneGeometry(1, 1);
  tail.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 10 * radius), 11 * radius);
  // The engine aims local +Z away from the star. Spread the particles
  // perpendicular to this direction in camera space so the tail stays visible.
  return new THREE.Mesh(
    tail,
    new THREE.ShaderMaterial({
      uniforms: { uRadius: { value: radius } },
      vertexShader: /* glsl */ `
      uniform float uRadius;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 axis = modelViewMatrix[2].xyz;
        vec3 start = modelViewMatrix[3].xyz;
        vec3 side = normalize(cross(start, axis));
        vec3 point = start + uRadius * (20. * uv.y * axis + 7. * position.x * side);
        gl_Position = projectionMatrix * vec4(point,1.);
      }
    `,
      fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float x = 2. * vUv.x - 1., y = vUv.y;
        float ion = exp(-abs(x) / (.07 + .06 * y)) * pow(1. - y,1.4);
        float dust = exp(-abs(x - .62 * y * y) / (.15 + .33 * y)) * pow(1. - y,2.6);
        gl_FragColor = vec4(vec3(.39,.8,1.) * ion + vec3(.65,.55,.47) * dust,1.);
      }
    `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

interface ArtOptions {
  flyby?: boolean;
  catalog?: 'moon' | 'belt';
  name?: string;
  solarIndex?: number;
  color?: string;
  starVariant?: number;
  paletteIdx?: number;
  hasRings?: boolean;
  isComet?: boolean;
  galaxy?: boolean;
}

interface BodyArt {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  tailMesh?: THREE.Mesh;
  accentColor: string;
}

interface LitBody {
  group: THREE.Group;
  bodyClass: BodyClass;
  pos: THREE.Vector3;
  mass: number;
}

const srgb = (hex: string) => new THREE.Color(hex).convertLinearToSRGB();
const ringAxis = new THREE.Vector3(-0.35, 1, -0.24).normalize();
const fallback = new THREE.Vector3(-0.6, 0.75, 0.55).normalize();
const white = new THREE.Vector3(1, 1, 1);
const lighting = new WeakMap<THREE.Group, { direction: THREE.Vector3; tint: { value: THREE.Vector3 } }>();
const solarArt = new WeakMap<
  THREE.Group,
  {
    core: THREE.Color;
    fire: THREE.Color;
    glow: THREE.Color;
    envelope: THREE.Vector2;
    sunlight: THREE.Vector3;
  }
>();
const present = stars[0].map(srgb);
const cool = ['#ffbf77', '#f96624', '#bc260e'].map(srgb);
const hot = ['#c6e7ff', '#85b7ff', '#5088fd'].map(srgb);
const dwarf = srgb('#fffdf7');
const oldDwarf = srgb('#ffbc84');
const surfaceMaps = new WeakMap<THREE.Group, THREE.Texture>();
const smallWorldSpin = new WeakMap<THREE.Group, (days: number) => void>();
const clock = { value: 0 };
let atlas: { volume: THREE.Data3DTexture; coasts: THREE.CanvasTexture; refs: number } | null = null;

// Rocks without imaged shape models get a stable illustrative silhouette.
function roughen(geometry: THREE.BufferGeometry, radius: number, phase: number, strength: number) {
  const vertices = geometry.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < vertices.count; i++) {
    p.fromBufferAttribute(vertices, i).normalize();
    const { x, y, z } = p;
    const ridges = Math.sin(6 * x + phase) * Math.cos(5 * z - phase) * Math.cos(4 * y + phase);
    const detail = Math.cos(17 * x - phase) * Math.sin(22 * y) * Math.cos(23 * z + phase);
    const dents = Math.sin(39 * x) * Math.cos(31 * z + 28 * y);
    p.multiplyScalar(radius * (1 + strength * (ridges + 0.34 * detail + 0.14 * dents)));
    vertices.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
}

export function createBodyArt(
  bodyClass: BodyClass,
  radius: number,
  seed: number,
  options: ArtOptions = {},
): BodyArt {
  const { name, color, starVariant, paletteIdx, isComet } = options;
  const group = new THREE.Group();
  const frame = options.solarIndex === undefined ? null : solarFrame(options.solarIndex);
  if (frame) group.setRotationFromMatrix(frame.orientation);
  const light = fallback.clone();
  const tint = { value: white };
  lighting.set(group, { direction: light, tint });
  atlas ??= { volume: createNoiseVolume(), coasts: createEarthMask(), refs: 0 };
  atlas.refs++;
  const common = {
    uTime: clock,
    uNoise: { value: atlas.volume },
    uLight: { value: light },
    uSunlight: tint,
  };

  function sphere(fragmentShader: string, uniforms: THREE.ShaderMaterialParameters['uniforms']) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, frame ? 112 : 64, frame ? 72 : 40),
      new THREE.ShaderMaterial({ vertexShader: surfaceVertex, fragmentShader, uniforms }),
    );
    if (frame) {
      mesh.scale.set(frame.equatorial, frame.polar, frame.equatorial);
      mesh.rotation.y = frame.meridian;
    }
    group.add(mesh);
    return mesh;
  }

  function billboard(
    extent: number,
    fragmentShader: string,
    uniforms: THREE.ShaderMaterialParameters['uniforms'],
    front = 0,
  ) {
    const plane = new THREE.PlaneGeometry(2, 2);
    const sheet = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({
        vertexShader: billboardVertex,
        fragmentShader,
        uniforms: {
          ...uniforms,
          uExtent: { value: extent },
          uFront: { value: front },
          uFlattening: { value: frame ? 1 - frame.polar / frame.equatorial : 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sheet.scale.setScalar(radius * (frame?.equatorial ?? 1));
    plane.boundingSphere = new THREE.Sphere(new THREE.Vector3(), extent);
    group.add(sheet);
    return sheet;
  }

  function illuminateDust(accentColor: string) {
    const tint = srgb(accentColor);
    if (options.galaxy) group.add(galaxyDust(seed, tint));
    billboard(
      options.galaxy ? 22 : 5,
      /* glsl */ `
      uniform vec3 uTint;
      uniform float uExtent;
      varying vec2 vPlane;
      void main() {
        float d = length(vPlane);
        float glow = .88 * exp(-.82 * d * d) + .16 * exp(-3.1 * d / uExtent);
        vec3 color = mix(uTint, vec3(1.), .32 * glow);
        gl_FragColor = vec4(color * glow * (1. - smoothstep(.72,1.,d/uExtent)), 1.);
      }
    `,
      { uTint: { value: tint } },
      1,
    );
  }

  if (bodyClass === 'star') {
    const [core, fire, glow] = stars[(starVariant ?? seed) % stars.length];
    const uniforms = {
      ...common,
      uCore: { value: srgb(core) },
      uFire: { value: srgb(fire) },
      uGlow: { value: srgb(glow) },
      uEnvelope: { value: new THREE.Vector2() },
    };
    if (options.solarIndex === 0) {
      solarArt.set(group, {
        core: uniforms.uCore.value,
        fire: uniforms.uFire.value,
        glow: uniforms.uGlow.value,
        envelope: uniforms.uEnvelope.value,
        sunlight: white.clone(),
      });
    }
    const coreMesh = sphere(starFragment, uniforms);
    billboard(6.5, coronaFragment, uniforms);
    return { group, coreMesh, accentColor: color ?? fire };
  }

  if (bodyClass === 'blackhole') {
    const coreMesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 64, 40),
      new THREE.MeshBasicMaterial({ color: 0, fog: false }),
    );
    group.add(coreMesh);
    // The front arc of the accretion disk passes in front of the horizon.
    billboard(5, holeFragment, common, 1);
    return { group, coreMesh, accentColor: color ?? '#ffb16b' };
  }

  if (bodyClass === 'asteroid') {
    const accentColor = color ?? '#adbacd';
    if (accentColor !== '#adbacd') illuminateDust(accentColor);
    // An indexed mesh keeps the vertex count low in dense sandbox belts.
    const rock = new THREE.SphereGeometry(radius, 18, 12);
    roughen(rock, radius, seed, 0.16);
    rock.scale(1.16, 0.82, 1);
    const coreMesh = new THREE.Mesh(
      rock,
      new THREE.ShaderMaterial({
        uniforms: { ...common, uTint: { value: srgb(accentColor) } },
        vertexShader: surfaceVertex,
        fragmentShader: /* glsl */ `
          ${noiseGLSL}
          uniform vec3 uTint, uLight, uSunlight;
          varying vec3 vNormal, vPosition;
          void main() {
            float grains = .6 + .5 * noise3(vPosition * 9.) + .3 * noise3(vPosition * 63.);
            grains += .17 * (noise3(vPosition * 181.) - .5);
            gl_FragColor = vec4(grains * uSunlight * uTint * (.28 + .80 * max(0.,dot(normalize(vNormal),uLight))),1.);
          }
        `,
      }),
    );
    group.add(coreMesh);
    return { group, coreMesh, accentColor };
  }

  const giant = bodyClass === 'giant';
  const palette = giant ? giants : planets;
  const named = palette.findIndex(([key]) => key === name);
  const index =
    bodyClass === 'moon' ? 6 : named >= 0 ? named : (paletteIdx ?? seed) % (giant ? giants.length : 6);
  const colors = options.solarIndex === undefined ? undefined : solarColors[options.solarIndex];
  const appearances = options.catalog === 'belt' ? beltWorlds : smallWorlds;
  const moonIndex =
    bodyClass === 'moon' && !frame && !isComet ? appearances.findIndex(([key]) => key === name) : -1;
  const moon = appearances[moonIndex];
  const hash =
    options.catalog && name
      ? Array.from(name).reduce((sum, ch) => (Math.imul(sum, 31) + ch.charCodeAt(0)) >>> 0, 0)
      : 0;
  const phase = (hash % 6371) / 100;
  const [, base, bands, air, contrast] = colors ?? palette[index];
  const titan = moon?.[0] === 'Titan';
  const accentColor = color ?? moon?.[2] ?? (isComet ? '#93e9ff' : air);
  const rings =
    giant && (options.hasRings ?? (index === 1 || (name !== palette[index][0] && seed % 3 === 1)));
  const map = loadSurfaceMap(options.solarIndex, options.catalog ? name : undefined);
  if (map) surfaceMaps.set(group, map);
  const uniforms = {
    ...common,
    uSurface: { value: moon?.[1] ?? (giant ? index + 10 : index) },
    uMoonOffset: { value: moon ? (moonIndex + 1) * 1.137 : phase },
    uCoasts: { value: atlas.coasts },
    uMapped: { value: false },
    uMap: { value: map },
    uBase: { value: srgb(moon?.[2] ?? (options.catalog ? '#b3a89c' : base)) },
    uBands: { value: srgb(moon?.[3] ?? (options.catalog ? '#574f4b' : bands)) },
    uAir: { value: srgb(accentColor) },
    uContrast: { value: titan ? 1 : contrast },
    uRings: { value: rings },
    uFlyby: { value: !!options.flyby },
    uAxis: { value: frame?.axis ?? ringAxis },
    uSaturn: { value: options.solarIndex === 6 },
    uRingPlanet: { value: options.solarIndex ?? -1 },
  };
  // Keep unidentified surfaces distinct in close-up. The neutral to
  // reddish tints are illustrative, not measurements of composition.
  if (options.flyby && options.catalog && !moon) {
    const tone = (Math.imul(hash, 0x9e3779b9) >>> 0) / 2 ** 32;
    uniforms.uBase.value.copy(srgb('#c4c7d0')).lerp(srgb('#d79e7d'), tone);
    uniforms.uBands.value.copy(srgb('#494755')).lerp(srgb('#724734'), tone);
    uniforms.uMoonOffset.value = 57 * tone;
  }
  const coreMesh = sphere(planetFragment, uniforms);
  if (map)
    coreMesh.onBeforeRender = () => {
      uniforms.uMapped.value = !!map.image;
    };
  if (moon?.[4]) {
    // Align the long axis with the subplanet point (+Z), north with +Y.
    const [a, b, c] = moon[4];
    coreMesh.scale.set(b, c, a).divideScalar(Math.cbrt(a * b * c));
  } else if (!frame && !moon && !options.catalog) {
    coreMesh.rotation.order = 'ZXY';
    coreMesh.rotation.z = rings ? 0.337 : giant ? -0.105 : -0.28;
    coreMesh.rotation.x = rings ? -0.223 : 0.08;
  }
  if (options.catalog) {
    const dimensions = catalogFrame(name);
    if (dimensions) {
      group.setRotationFromMatrix(dimensions.orientation);
      smallWorldSpin.set(group, (days) => {
        coreMesh.rotation.y = dimensions.longitude(days);
      });
    }
    if (radius * KM_PER_UNIT < 220) {
      roughen(coreMesh.geometry, radius, phase, moon ? 0.045 : 0.12);
      if (!moon) {
        const a = 1.18 + 0.12 * Math.sin(phase);
        coreMesh.scale.set(1, 1 / a, a);
      }
    }
  }

  if (rings || (giant && frame)) {
    const belt = new THREE.Mesh(
      new THREE.RingGeometry(1.22, options.solarIndex === 8 ? 2.6 : 2.45, 160),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: /* glsl */ `
          varying vec3 vPoint;
          void main() {
            vPoint = mat3(modelMatrix) * position / length(modelMatrix[0].xyz);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `,
        fragmentShader: ringFragment,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    belt.scale.setScalar(radius);
    if (frame) belt.rotation.x = -Math.PI / 2;
    else belt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ringAxis);
    group.add(belt);
  }

  const tailMesh = isComet ? cometTail(radius) : undefined;
  if (tailMesh) group.add(tailMesh);
  if (bodyClass === 'moon' && !moon && accentColor !== air) illuminateDust(accentColor);
  if (isComet || titan || (bodyClass !== 'moon' && options.solarIndex !== 1)) {
    const haze = isComet ? 3 : titan ? 0.8 : giant ? 0.54 : contrast;
    billboard(1.65, atmosphereFragment, { ...uniforms, uHaze: { value: haze } });
  }
  return { group, coreMesh, tailMesh, accentColor };
}

/** Illustrative, exposure-compressed colors. Blend by continuous track values
 * so that scrubbing over a stage boundary in either direction is seamless. */
export function updateSunArt(group: THREE.Group, sample: StellarSample | null) {
  const art = solarArt.get(group);
  if (!art) return;
  const temperature = sample?.temperature ?? 5772;
  const radius = sample?.radius ?? 1;
  const red = THREE.MathUtils.smoothstep(5772 - temperature, 0, 2800);
  const blue = THREE.MathUtils.smoothstep(Math.log(temperature / 5772), 0, Math.log(4));
  const expanded = THREE.MathUtils.smoothstep(Math.log(radius), 0, Math.log(110));
  const compact = 1 - THREE.MathUtils.smoothstep(radius, 0.1, 0.4);
  art.envelope.set(expanded, compact);
  art.core
    .lerpColors(present[0], cool[0], red)
    .lerp(dwarf, compact)
    .lerp(oldDwarf, compact * red)
    .lerp(hot[0], blue);
  art.fire.lerpColors(present[1], cool[1], red).lerp(hot[1], blue);
  art.glow.lerpColors(present[2], cool[2], red).lerp(hot[2], blue);
  // Compress the luminosity range to keep surface details visible at both
  // giant-branch maximum and late in the white dwarf's cooling curve.
  const exposure = THREE.MathUtils.clamp(1 + 0.15 * Math.log10(sample?.luminosity ?? 1), 0.38, 1.38);
  art.sunlight.set(1 - 0.29 * blue, 1 - 0.26 * red - 0.12 * blue, 1 - 0.48 * red).multiplyScalar(exposure);
}

export function updateBodyArt(bodies: readonly LitBody[], simTime: number) {
  const stars = bodies.filter((b) => b.bodyClass === 'star' || b.bodyClass === 'blackhole');
  // Preserve local texture coordinates when adding the 32-bit shader clock
  // to noise fields even billions of years from the epoch.
  const elapsed = Math.abs(simTime) - 8192;
  clock.value =
    elapsed > 0 && stars.some((s) => solarArt.has(s.group))
      ? Math.sign(simTime) * (8192 + 16 * Math.log1p(elapsed / 16))
      : simTime;
  // Choose the brightest apparent source independently for each body.
  // This also avoids shader recompilation when the number of stars changes.
  for (const b of bodies) {
    smallWorldSpin.get(b.group)?.(simTime * DAYS_PER_UNIT);
    if (b.bodyClass === 'star' || b.bodyClass === 'blackhole') continue;
    const light = lighting.get(b.group);
    if (!light) continue;
    const { direction, tint } = light;
    direction.copy(fallback);
    tint.value = white;
    let max = 0;
    for (const s of stars) {
      const distance = s.pos.distanceToSquared(b.pos);
      const intensity = distance > 0 ? s.mass / distance : 0;
      if (intensity > max) {
        max = intensity;
        direction.subVectors(s.pos, b.pos).normalize();
        tint.value = solarArt.get(s.group)?.sunlight ?? white;
      }
    }
  }
}

export function disposeBodyArt(group: THREE.Group) {
  if (!lighting.delete(group)) return;
  solarArt.delete(group);
  surfaceMaps.get(group)?.dispose();
  surfaceMaps.delete(group);
  smallWorldSpin.delete(group);
  group.traverse((node) => {
    if (!(node instanceof THREE.Mesh || node instanceof THREE.Points)) return;
    node.geometry.dispose();
    node.material.dispose();
  });
  if (atlas && --atlas.refs === 0) {
    atlas.volume.dispose();
    atlas.coasts.dispose();
    atlas = null;
  }
}
