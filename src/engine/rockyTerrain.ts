import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

// Rocks without imaged shape models get a stable illustrative silhouette.
const relief = new ImprovedNoise();
export function roughen(geometry: THREE.SphereGeometry, phase: number, strength: number) {
  const { radius, widthSegments, heightSegments } = geometry.parameters;
  const vertices = geometry.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < vertices.count; i++) {
    p.fromBufferAttribute(vertices, i).normalize();
    const { x, y, z } = p;
    const ridges = relief.noise(1.6 * x + phase, 1.6 * y, 1.6 * z);
    const detail = relief.noise(4.3 * x, 4.3 * y - phase, 4.3 * z);
    const dents = relief.noise(10 * x, 10 * y, 10 * z + phase);
    p.multiplyScalar(radius * (1 + strength * (1.6 * ridges + 0.61 * detail + 0.23 * dents)));
    vertices.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  // SphereGeometry duplicates vertices for its UV seam and poles. Match
  // their normals so changing the light cannot reveal the join.
  const normals = geometry.attributes.normal;
  const n = new THREE.Vector3();
  for (let row = 0; row <= heightSegments; row++) {
    const start = row * (widthSegments + 1);
    const step = row === 0 || row === heightSegments ? 1 : widthSegments;
    n.set(0, 0, 0);
    for (let i = start; i <= start + widthSegments; i += step) n.add(p.fromBufferAttribute(normals, i));
    n.normalize();
    for (let i = start; i <= start + widthSegments; i += step) normals.setXYZ(i, n.x, n.y, n.z);
  }
}

// One wrapping map for all the illustrative rocky surfaces. Store signed
// slopes (RG), dark floors (B) and bright ejecta (A) separately so lighting
// can follow the Sun and the same impacts can wear differently on rock and ice.
export function createImpactMap() {
  const size = 1024;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < pixels.length; i += 4) pixels[i] = pixels[i + 1] = 128;
  let seed = 107031;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };

  // Independent centers and a steep size distribution give us overlapping
  // basins, clusters of small impacts and stretches of untouched regolith.
  for (let impact = 0; impact < 7800; impact++) {
    const cx = random() * size;
    const cy = random() * size;
    const radius = 1.95 / Math.sqrt(random() + 0.0016);
    const freshness = 0.18 + 0.82 * random();
    const floor = 0.06 + random() * 0.34;
    const peak = radius > 12 && random() < 0.65 ? 0.45 : 0;
    const reach = 1.5 * radius;
    for (let y = Math.ceil(cy - reach); y <= cy + reach; y++) {
      const dy = (y - cy) / radius;
      for (let x = Math.ceil(cx - reach); x <= cx + reach; x++) {
        const dx = (x - cx) / radius;
        const r2 = dx * dx + dy * dy;
        if (r2 >= 2.25) continue;
        // A shallow floor, steep inner wall and gentler outer flank.
        // Differentiate the profile before filtering to keep small rims
        // from flickering as the camera crosses the horizon.
        const wall = Math.max(0, Math.min(1, (r2 - floor) / (1 - floor)));
        const flank = Math.min(1, (2.25 - r2) / 1.25);
        const slope = freshness * (r2 <= 1
          ? (3.6 * wall * (1 - wall)) / (1 - floor) - peak * Math.max(0, 1 - 9 * r2) * 6
          : -0.32 * flank);
        const i = ((y & (size - 1)) * size + (x & (size - 1))) * 4;
        const keep = 1 - flank * freshness;
        pixels[i] = 128.5 + dx * slope * 95 + (pixels[i] - 128) * keep;
        pixels[i + 1] = 128.5 + dy * slope * 95 + (pixels[i + 1] - 128) * keep;
        pixels[i + 2] = 220 * freshness * (1 - wall) + pixels[i + 2] * keep;
        pixels[i + 3] = 220 * freshness * freshness * wall * flank * flank + pixels[i + 3] * keep;
      }
    }
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

export const impactGLSL = /* glsl */ `
  uniform sampler2D uImpacts;
  uniform float uMoonOffset;
  uniform bool uHasImpacts;
  vec3 impactSlope = vec3(0.);
  float dust = 0.;

  float impacts(vec3 p, float warp, float strength, float ejecta) {
    if (!uHasImpacts) return 1.;
    // Keep the finest color grain out of screen-space normal derivatives.
    dust = .09 * (noise3(693. * p) - .5) + .045 * (noise3(1583. * p) - .5);
    // Blend three projections to avoid a longitude seam or pinching at
    // the poles. Offset the far faces so antipodes don't share a crater.
    vec3 w = p*p;
    w *= w*w;
    w /= dot(w,vec3(1.));
    vec3 uv = .56 * p + fract(uMoonOffset * vec3(.71,.39,.53)) + warp;
    vec4 x = texture2D(uImpacts,uv.yz + .25*sign(p.x));
    vec4 y = texture2D(uImpacts,uv.zx + .25*sign(p.y));
    vec4 z = texture2D(uImpacts,uv.xy + .25*sign(p.z));
    vec2 marks = w.x*x.ba + w.y*y.ba + w.z*z.ba;
    vec2 zero = vec2(128./255.);
    impactSlope = (255./95.) * strength * (w.x*vec3(0.,x.rg-zero) +
      w.y*vec3(y.g-zero.y,0.,y.r-zero.x) + w.z*vec3(z.rg-zero,0.));
    return 1. + strength * (ejecta * marks.y - .13 * marks.x);
  }

  // Convert local slopes to world space on rotated, non-spherical meshes.
  vec3 terrainNormal(vec3 n, vec3 p, vec3 eye, float h) {
    vec3 dx = dFdx(eye), dy = dFdy(eye);
    vec3 px = dFdx(p), py = dFdy(p);
    vec3 tx = cross(dy,n), ty = cross(n,dx);
    float scale = length(dx) / max(1e-7,length(px));
    float area = max(1e-20,abs(dot(tx,dx)));
    vec3 slope = (dFdx(h)*tx + dFdy(h)*ty) * (.003 * scale / area);
    vec3 pits = (dot(impactSlope,px)*tx + dot(impactSlope,py)*ty) * (scale / area);
    float visibility = smoothstep(.02,.22,dot(n,normalize(eye)));
    return normalize(n + slope / (1. + 3. * length(slope)) + pits * visibility / (1. + 1.4 * length(pits)));
  }
`;
