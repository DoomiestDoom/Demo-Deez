import * as THREE from 'three';

// Mipmapped volume noise keeps the materials seamless over sphere poles
// and filters their subpixel detail when zooming out.
export function createNoiseVolume() {
  const data = new Uint8Array(64 ** 3);
  let seed = 928741;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    data[i] = seed >>> 24;
  }
  const noise = new THREE.Data3DTexture(data, 64, 64, 64);
  noise.format = THREE.RedFormat;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.needsUpdate = true;
  return noise;
}

// Rough continental outlines in longitude/latitude. Smaller coast features,
// ice, biomes, elevation and clouds are all shaded procedurally.
const coasts = [
  // Africa
  [
    -17, 15, -13, 28, -6, 36, 10, 37, 14, 33, 32, 31, 43, 12, 51, 11, 46, 4, 42, 0, 38, -12, 34, -17, 36, -21,
    28, -33, 18, -35, 12, -17, 8, -5, 8, 4, -8, 5,
  ],
  [49, -12, 51, -15, 47, -26, 44, -23, 45, -17],
  // Europe, Asia and Southeast Asia
  [
    -9, 36, -10, 43, 0, 44, -4, 48, 7, 54, 12, 54, 20, 60, 16, 64, 20, 66, 15, 65, 9, 58, 5, 59, 8, 65, 22,
    71, 33, 69, 40, 65, 65, 68, 102, 77, 122, 72, 140, 72, 155, 69, 180, 68, 180, 64, 170, 66, 165, 61, 161,
    54, 157, 51, 155, 57, 144, 60, 138, 56, 140, 48, 130, 43, 128, 34, 125, 34, 121, 39, 120, 30, 109, 20,
    105, 21, 109, 11, 104, 10, 100, 14, 104, 2, 99, 6, 96, 18, 91, 22, 86, 21, 78, 8, 73, 14, 68, 24, 60, 25,
    50, 30, 55, 24, 60, 23, 56, 17, 43, 13, 35, 29, 35, 36, 26, 38, 30, 43, 40, 42, 38, 46, 29, 45, 26, 41,
    23, 36, 15, 42, 17, 37, 12, 41, 6, 44, 1, 41, -3, 36,
  ],
  [-6, 50, 1, 51, -3, 59, -6, 58, -4, 55],
  [-10, 51, -7, 52, -6, 55, -10, 55],
  [132, 32, 140, 38, 142, 43, 144, 44, 142, 39, 140, 36, 135, 33],
  [96, 6, 106, -6, 115, -7, 114, -9, 103, -6],
  [109, 3, 116, 7, 119, 0, 117, -4, 109, -3],
  [129, -1, 143, -4, 150, -10, 143, -9, 132, -4],
  // The Americas and Greenland
  [
    -168, 67, -164, 71, -140, 69, -128, 71, -112, 68, -98, 73, -82, 71, -71, 63, -90, 64, -94, 57, -81, 52,
    -78, 61, -68, 59, -55, 52, -65, 44, -74, 40, -81, 29, -81, 25, -84, 30, -96, 28, -97, 19, -88, 21, -89,
    15, -82, 9, -77, 8, -85, 9, -92, 14, -105, 19, -114, 30, -109, 23, -122, 36, -125, 49, -133, 55, -144, 60,
    -154, 59, -164, 54, -158, 61, -166, 62,
  ],
  [
    -81, 8, -74, 12, -61, 10, -50, 1, -35, -6, -41, -20, -48, -26, -54, -33, -62, -42, -68, -55, -75, -52,
    -73, -35, -71, -18, -81, -6,
  ],
  [-72, 78, -64, 83, -23, 82, -18, 76, -22, 69, -40, 60, -48, 60, -54, 67, -58, 76],
  // Oceania
  [
    113, -22, 122, -17, 131, -12, 137, -15, 142, -11, 145, -19, 154, -27, 149, -38, 139, -35, 132, -31, 116,
    -35,
  ],
  [166, -46, 173, -40, 177, -37, 176, -41, 168, -47],
];

export function createEarthMask() {
  const map = document.createElement('canvas');
  map.width = 1024;
  map.height = 512;
  const ctx = map.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.translate(512, 256);
  ctx.scale(1024 / 360, -512 / 180);
  for (const land of coasts) {
    ctx.beginPath();
    for (let i = 0; i < land.length; i += 2) ctx.lineTo(land[i], land[i + 1]);
    ctx.closePath();
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(map);
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export const noiseGLSL = /* glsl */ `
  uniform highp sampler3D uNoise;
  uniform float uTime;
  float noise3(vec3 p) {
    return texture(uNoise, p / 64.).r;
  }
  float fbm(vec3 p) {
    return noise3(p) * .5 + noise3(p * 2.08) * .27 +
           noise3(p * 4.13) * .15 + noise3(p * 8.37) * .08;
  }
`;

// All surface shader colors below are display-referred sRGB. Keeping these
// independent of the scene's exposure makes small crescents readable at distance.
export const planetGLSL = /* glsl */ `
  uniform sampler2D uCoasts;
  uniform int uSurface;
  uniform vec3 uBase, uBands;
  uniform float uContrast;
  varying vec2 vUv;

  vec3 earth(vec3 p, float latitude, out float water) {
    vec2 coords = vec2(vUv.x + .25, vUv.y);
    coords += vec2(fbm(p * 8.), fbm(p * 10. + 21.)) * .038 - .019;
    float land = texture2D(uCoasts, coords).a;
    float relief = fbm(p * 22.);
    float desert = smoothstep(.55,.8, relief + .34 * sin(latitude * 6.4));
    vec3 soil = mix(vec3(.17,.37,.22), vec3(.85,.69,.42), desert);
    soil += .43 * (relief - .45);
    vec3 ocean = mix(vec3(.035,.16,.42), vec3(.1,.5,.78), smoothstep(.31,.81,fbm(p * 4.)));
    vec3 terrain = mix(ocean, soil, land);
    float ice = smoothstep(.91,.97, latitude + .16 * (relief - .5));
    terrain = mix(terrain, vec3(.89,.96,1.), ice);

    vec3 wind = vec3(p.x + .22 * sin(p.y * 8.), p.y * 1.75, p.z);
    wind += .18 * fbm(wind * 7. + uTime * .09);
    float coverage = fbm(wind * 9. + uTime * .14) + .18 * (fbm(wind * 46.) - .5);
    float clouds = smoothstep(.48,.7,coverage);
    water = (1. - clouds) * (1. - ice) * (1. - land);
    return mix(terrain, vec3(1.), clouds * .98);
  }

  vec3 giant(vec3 p) {
    // Stretch and advect the cloud layers along latitude. The belts are
    // distorted near the Great Red Spot on the Jovian surface.
    vec3 flow = p * vec3(7.,24.,7.);
    vec3 spot = (p - vec3(.25,-.33,.91)) * vec3(3.5,7.5,2.9);
    float storm = length(spot);
    float lat = p.y;
    if (uSurface == 10)
      lat += .17 * (1. - smoothstep(.7,2.1,storm)) * tanh(3. * spot.y);
    float wisps = fbm(flow + 2. * fbm(flow * .7));
    lat += (.014 + .04 * uContrast) * (wisps - .5);
    float stripe = noise3(vec3(lat * 13.,7.,45.));
    float belts = smoothstep(.04,.16,abs(lat)) * (1. - smoothstep(.25,.42,abs(lat)));
    float ribbons = noise3(vec3(lat * 47.,4.,18.));
    float frost = smoothstep(.64,.9,abs(lat));
    float density = .34 * stripe + .23 * ribbons + .4 * belts + .25 * frost + .32 * (wisps - .5);
    vec3 clouds = mix(uBase, uBands, density) + (wisps - .5) * (.09 + .4 * uContrast);
    if (uSurface == 10) {
      float eye = storm + (wisps - .5) * .3;
      float vortex = .35 + .65 * noise3(vec3(spot.xy * 2., eye * 12.));
      clouds = mix(clouds, vec3(1.,.9,.76), 1. - smoothstep(.98,1.2,eye));
      clouds = mix(clouds, mix(vec3(.65,.21,.06),vec3(.99,.65,.45),vortex * wisps * 1.3),
                   1. - smoothstep(.76,.94,eye));
    }
    return clouds;
  }

  float craterField(vec3 q) {
    // Each bowl fits in its own cell, so no search over neighbors is needed.
    vec3 cell = floor(q);
    vec3 jitter = vec3(noise3(cell),noise3(cell + 6.),noise3(cell - 7.)) - .5;
    float radius = .09 + noise3(cell + 17.) * .28;
    float dist = length(fract(q) - .5 - .26 * jitter) / radius;
    float shadow = .38 * (1. - smoothstep(.55,.85,dist));
    float rim = .23 * (1. - smoothstep(.04,.14,abs(dist - .86)));
    return 1. + (rim - shadow) * (1. - smoothstep(.10,.48,length(fwidth(q))));
  }

  vec3 rocky(vec3 p) {
    float relief = fbm(p * 4. + fbm(p * 9.) * 1.8);
    float detail = fbm(p * 41.);
    float grain = noise3(p * 197.);
    float basin = smoothstep(.28,.68,relief + .33 * (detail - .5));
    vec3 rock = mix(uBase, uBands, basin) * (.87 + detail * .28);
    rock += (grain - .5) * .13;
    if (uSurface == 1) {
      float cap = smoothstep(.968,.992,abs(p.y) + .046 * (detail - .5));
      rock = mix(rock,vec3(.99,.89,.8),cap);
    }
    if (uSurface == 3 || uSurface == 6) {
      rock *= craterField(p * 4.2 + .3) * craterField(p * 13. + .1) * craterField(p * 28.);
    }
    return rock;
  }
`;
