import * as THREE from 'three';

// The art shaders work in display-referred RGB. Compress the brightest
// emission as a unit so flares keep both their hue and their fine structure.
export const emissionGLSL = /* glsl */ `
  vec3 emission(vec3 rgb) {
    float peak = max(rgb.r, max(rgb.g, rgb.b));
    if (peak <= .73) return rgb;
    float level = 1. - .27 * exp(- (peak - .73) / .27);
    // Only the hottest plasma approaches white.
    return mix(rgb / peak, vec3(1.), .58 * smoothstep(1., 2.8, peak)) * level;
  }
`;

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
  uniform sampler2D uCoasts, uMap;
  uniform bool uMapped;
  uniform int uSurface;
  uniform vec3 uBase, uBands;
  uniform float uContrast, uMoonOffset;
  varying vec2 vUv;

  vec3 surfaceMap() {
    // The map is decoded to linear RGB by WebGL. Convert back to the same
    // display-referred space as the other materials before shading.
    vec3 c = texture2D(uMap, vUv + vec2(uSurface == 33 ? .75 : .25,0.)).rgb;
    return mix(12.92*c, 1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
  }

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
    if (uMapped) {
      terrain = surfaceMap();
      land = 1. - smoothstep(.02,.13,terrain.b - max(terrain.r,terrain.g));
      ice = smoothstep(.56,.92,terrain.r);
    }

    vec3 wind = vec3(p.x + .22 * sin(p.y * 8.), p.y * 1.75, p.z);
    wind += .18 * fbm(wind * 7. + uTime * .09);
    float coverage = fbm(wind * 9. + uTime * .14) + .18 * (fbm(wind * 46.) - .5);
    float clouds = smoothstep(.49,.72,coverage);
    water = (1. - clouds) * (1. - ice) * (1. - land);
    return mix(terrain, vec3(1.), clouds * .98);
  }

  vec3 giant(vec3 p) {
    // Low-contrast cloud streamers on Venus. These soften toward the poles.
    if (uSurface == 5) {
      vec3 jet = p * vec3(5.,18.,5.);
      jet.y += 3.2 * p.x * p.y + 1.7 * fbm(6. * p);
      float mist = fbm(jet + 1.7 * fbm(jet * .64));
      return mix(uBase,uBands,.54 * mist + .24 * abs(p.y) + .12 * sin(jet.y));
    }
    // Stretch and advect the cloud layers along latitude. The belts are
    // distorted near the Great Red Spot on the Jovian surface.
    vec3 flow = p * vec3(7.,24.,7.);
    vec3 spot = (p - vec3(.25,-.375,.893)) * vec3(7.8,12.4,5.);
    float storm = length(spot);
    float lat = p.y;
    if (uSurface == 10)
      lat += .11 * (1. - smoothstep(.7,2.8,storm)) * tanh(3. * spot.y);
    float wisps = fbm(flow + 2. * fbm(flow * .7));
    lat += (.014 + .04 * uContrast) * (wisps - .5);
    float shear = fbm(vec3(p.x * 19.,lat * 95.,p.z * 19.) + 3.8 * wisps);
    lat += .019 * uContrast * (shear - .5);
    float stripe = noise3(vec3(lat * 13.,7.,45.));
    float belts = smoothstep(.04,.16,abs(lat)) * (1. - smoothstep(.25,.42,abs(lat)));
    float ribbons = noise3(vec3(lat * 47.,4.,18.));
    float frost = smoothstep(.64,.9,abs(lat));
    float fine = noise3(vec3(lat * 148. + 1.7 * wisps,5.,23.));
    float density = .34 * stripe + .23 * ribbons + .4 * belts + .25 * frost + .32 * (wisps - .5);
    density += .34 * (fine - .5) + .31 * (shear - .5);
    if (uSurface == 12 || uSurface == 14) density = mix(.47,density,.37);
    vec3 clouds = mix(uBase, uBands, density) + (wisps - .5) * (.09 + .4 * uContrast);
    if (uSurface == 10) {
      float eye = storm + (wisps - .5) * .3;
      float vortex = .35 + .65 * noise3(vec3(spot.xy * 2., eye * 16. + atan(spot.y,spot.x)));
      clouds = mix(clouds, vec3(1.,.9,.76), 1. - smoothstep(.98,1.2,eye));
      clouds = mix(clouds, mix(vec3(.68,.22,.08),vec3(1.,.66,.43),vortex * wisps * 1.8),
                   1. - smoothstep(.76,.94,eye));
    } else if (uSurface == 11 && p.y > .88) {
      // Saturn's north polar jet follows a roughly hexagonal path.
      // https://science.nasa.gov/saturn/facts/
      vec2 q = abs(p.xz);
      float hex = max(q.x,.5 * q.x + .8660254 * q.y) + .018 * (shear - .5);
      clouds = mix(clouds,vec3(.35,.56,.58) + .29 * wisps,1. - smoothstep(.20,.224,hex));
      clouds *= .62 + .38 * smoothstep(.027,.085,length(q));
    } else if (uSurface == 12) {
      float cloud = smoothstep(.64,.81,shear) * smoothstep(.27,.67,abs(lat));
      clouds += vec3(.24,.20,.15) * cloud;
    } else if (uSurface == 14) {
      clouds += vec3(.11,.08,.035) * smoothstep(.72,.92,lat);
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

  // Approximate feature centers from https://planetarynames.wr.usgs.gov/.
  // Local longitude zero is +Z. Convert Mercury's west longitudes to east.
  vec3 landmark(float latitude, float east) {
    vec2 a = radians(vec2(latitude,east));
    return vec3(cos(a.x) * sin(a.y),sin(a.x),cos(a.x) * cos(a.y));
  }

  // Long crossing fractures sampled in 3D, continuous across the UV seam.
  float iceFaults(vec3 p) {
    vec3 phase = p * 9. + uMoonOffset + 1.35 * fbm(3. * p + uMoonOffset);
    float a = abs(sin(dot(phase,vec3(1.1,.37,.28))));
    float b = abs(sin(dot(phase,vec3(-.43,1.42,.87))));
    float c = abs(sin(dot(phase,vec3(.21,-.64,.92))));
    float width = max(.065,length(fwidth(phase))*.5);
    float faded = smoothstep(.24,.58,fbm(5. * p + 7.));
    return (1. - smoothstep(.0, width, min(a,min(b,c)))) * faded * .065 / width;
  }

  // Distinctive large-scale features of the major satellites. The surface IDs
  // match the small-world palettes in bodyArt.ts. Relief is illustrative.
  vec3 satellite(vec3 p) {
    float field = fbm(4.8 * p + 1.6 * fbm(9. * p) + uMoonOffset);
    float detail = fbm(52. * p + uMoonOffset);
    float grain = noise3(180. * p);
    float ice = smoothstep(.32,.67,field + .37 * (detail - .5));
    if (uSurface == 20) { // Io: sulfur plains, lava fields and dark calderas
      vec3 sulfur = mix(uBase,uBands,.8 * ice);
      sulfur = mix(sulfur,vec3(.99,.94,.78),1. - smoothstep(.27,.42,field));
      float vents = fbm(16. * p + detail) + .15 * (grain - .5);
      sulfur = mix(sulfur,vec3(.82,.27,.08),smoothstep(.68,.77,vents));
      return mix(sulfur,vec3(.20,.13,.10),smoothstep(.73,.79,vents)) + .2 * (detail - .5);
    }
    if (uSurface == 21) { // Europa: reddish lineae and disrupted equatorial ice
      float chaos = .44 * (1. - p.y*p.y) * ice;
      float cracks = iceFaults(p) + .54 * iceFaults(p.zxy * 1.6 + 9.);
      return mix(uBase,uBands,clamp(chaos + .83 * cracks,0.,1.)) + .08 * (grain - .5);
    }
    if (uSurface == 24) { // Titan's thick haze hides surface craters and lakes
      float haze = smoothstep(-.92,.87,p.y + .22 * (field - .5));
      return mix(uBase,uBands,.22 + .58 * haze + .045 * sin(p.y * 18. + field));
    }
    if (uSurface == 25) { // Enceladus: ice fractures, four southern tiger stripes
      float stripe = abs(sin(24. * p.x + .8 * (field - .5) + 1.57));
      float south = smoothstep(.91,.96,-p.y) * (1. - smoothstep(.21,.27,abs(p.x)));
      float lines = .67 * south * (1. - smoothstep(.03,.38,stripe)) + .42 * iceFaults(1.2 * p);
      return mix(uBase,uBands,lines + .12 * ice) * mix(1.,craterField(13. * p),.4 * ice);
    }
    if (uSurface == 26) { // Triton: bright nitrogen cap and mottled plains
      float cap = smoothstep(.03,.36,-p.y + .45 * (field - .5));
      vec3 plain = mix(uBands,uBase,.68 * ice) * (.94 + .13 * detail);
      return mix(plain,uBase + .13 * (grain - .5),cap);
    }

    float craters = craterField(6. * p + uMoonOffset) * craterField(21. * p) * craterField(61. * p);
    vec3 rock = mix(uBase,uBands,ice) * (.88 + .24 * detail);
    if (uSurface == 32) { // Ceres: Occator's basin and bright salt deposits
      vec3 offset = p - landmark(19.82,239.33);
      float r = length(offset) + .011 * (grain - .5);
      float rim = 1. - smoothstep(.002,.012,abs(r - .098));
      vec3 ground = rock * craters * (.62 + .38 * smoothstep(.06,.1,r) + .24 * rim);
      float salts = 1. - smoothstep(.009,.02,r);
      salts += .64 * (1. - smoothstep(.002,.011,length(offset - vec3(-.023,.01,.046))));
      return mix(ground,vec3(1.,.97,.93),salts);
    }
    if (uSurface == 33) { // Pluto: Sputnik Planitia and the darker equatorial belt
      vec3 terrain = mix(uBase,uBands,.36 * ice + .64 * (1. - smoothstep(.08,.41,abs(p.y))));
      terrain = mix(terrain,vec3(.89,.79,.63),smoothstep(.42,.98,p.y + .2 * (field - .5)));
      vec2 q = (p - landmark(19.51,178.69)).xy * vec2(-1.,1.) - vec2(.26,0.);
      float west = length(vec2((q.x + .26 + .34 * q.y) * 3.15,q.y * 1.88));
      float east = length(vec2((q.x - .23 - .66 * q.y) * 2.67,(q.y - .05) * 2.7));
      float edge = min(west,east) + .58 * (field - .5) + .22 * (detail - .5);
      float heart = (1. - smoothstep(.89,1.16,edge)) * smoothstep(.28,.56,-p.z);
      vec3 frost = mix(vec3(.95,.87,.76),vec3(.82,.69,.57),smoothstep(-.2,.28,q.x));
      return mix(terrain * craters,frost + .12 * (detail - .5),heart);
    }
    if (uSurface == 34) { // Vesta: Rheasilvia and equatorial troughs
      float basin = smoothstep(.42,.76,-p.y + .15 * field);
      float ridge = .10 * sin(110. * p.y + 4. * field) * (1. - smoothstep(.0,.26,abs(p.y)));
      return rock * craters + .18 * basin + ridge;
    }
    if (uSurface == 22) { // Ganymede: ancient dark patches amid grooved ice
      float grooves = sin(185. * dot(p,vec3(.6,.7,.2)) + 30. * field);
      return (rock + .1 * grooves * (1. - ice) + .27 * smoothstep(.71,.96,abs(p.y))) * craters;
    }
    if (uSurface == 23) { // Callisto: bright crater ejecta on an old dark surface
      float basin = distance(p,normalize(vec3(-.3,.25,.9)));
      float arcs = smoothstep(.5,1.,cos(92. * basin + 2. * field)) * (1. - smoothstep(.1,.62,basin));
      return rock * craters + 1.6 * max(0.,craters - 1.) + .18 * arcs * ice;
    }
    if (uSurface == 27) { // Iapetus: dark leading hemisphere, bright polar ice
      float dark = smoothstep(.0,.28,-p.x + .7 * (field - .5) - .65 * p.y * p.y);
      return mix(uBase,uBands,dark) * craters * (.8 + .36 * detail);
    }
    if (uSurface == 28 || uSurface == 29) { // Mimas, Tethys and Phobos
      float bowl = distance(p,normalize(vec3(.48 * sin(uMoonOffset),.34 * cos(uMoonOffset),.9)));
      float rim = 1. - smoothstep(.0,.05,abs(bowl - .37));
      rock *= .62 + .38 * smoothstep(.29,.40,bowl) + .34 * rim;
    }
    if (uSurface == 30) return rock * mix(1.,craters,.36); // Deimos
    if (uSurface == 31) rock += .21 * iceFaults(p * .63); // faulted ice
    return rock * craters;
  }

  vec3 rocky(vec3 p) {
    vec3 point = p;
    p += uMoonOffset;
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
      rock *= craterField(p * 66. + .81);
    }
    if (uSurface == 3) {
      // Mercury's Caloris basin and an illustrative rayed impact.
      float basin = length(point - landmark(31.65,-198.02)) + .08 * (relief - .5);
      rock = mix(rock,rock * .78 + vec3(.23,.21,.15),1. - smoothstep(.29,.34,basin));
      vec3 origin = point - landmark(57.84,-343.35);
      float r = length(origin);
      float rays = noise3(normalize(origin) * 21. + grain * .23);
      rock += .32 * smoothstep(.54,.94,rays) * exp(-4. * r);
      rock += .23 * exp(-190. * abs(r - .023));
    }
    return rock;
  }
`;
