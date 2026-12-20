import * as THREE from 'three';
import type { GalaxyView } from '../types';
import { decodeGalaxyState, disks, perDisk, randomStream, seedDisk, tracerCount } from './galaxy.ts';
import type { CelestialBody } from './orbitalEngine';

const pointsPerSample = 40;
const side = Math.sqrt(tracerCount);

// Every packet carries a resolved stellar population plus diffuse light.
// Only its center and local orientation change, in one small texture upload.
export class GalaxyField {
  readonly state = new Float32Array(tracerCount * 6);
  private mode: GalaxyView = 'starlight';
  private texels = new Float32Array(tracerCount * 4);
  private field = new THREE.DataTexture(this.texels, side, side, THREE.RGBAFormat, THREE.FloatType);
  private points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private poles = disks.map((d) => new THREE.Vector3(0, 1, 0).applyEuler(d.tilt));

  constructor(scene: THREE.Scene, G: number, saved?: string) {
    const count = tracerCount * pointsPerSample;
    const offset = new Float32Array(count * 3);
    const stars = new Float32Array(count * 4);
    const rand = randomStream(266471);
    const gaussian = () => (rand() + rand() + rand() + rand() - 2) * 1.73;
    const color = new THREE.Color();
    const cream = new THREE.Color(1, 0.94, 0.84);
    for (const index of [0, 1] as const) {
      seedDisk(index, G, this.state, (i, r, arm, lane) => {
        const starbirth = arm && rand() < 0.042;
        const bright = arm ? (0.61 + 0.85 * rand()) * (lane < -0.4 ? 0.65 : 1) : 0.62 + 0.75 * rand();
        const fade = 1 - 0.92 * THREE.MathUtils.smoothstep(r / disks[index].radius, 0.66, 1.1);
        const young = arm && lane > -0.28;
        const tint = young
          ? index
            ? [0.61, 0.74, 1]
            : [0.47, 0.66, 1]
          : r < 6
            ? [1, 0.76, 0.53]
            : [0.76, 0.75, 0.89];
        const scale = (0.46 + 0.87 * rand()) * Math.min(1, 0.4 + r / 9);
        for (let k = 0; k < pointsPerSample; k++) {
          const j = i * pointsPerSample + k;
          const cloud = k < 4;
          const knot = starbirth && k < 13;
          const spread = scale * (knot ? 0.18 : 1);
          offset[3 * j] = gaussian() * (arm ? 1.68 : 1.32) * spread;
          offset[3 * j + 1] = gaussian() * (arm ? 0.28 : 1.12) * spread;
          offset[3 * j + 2] = gaussian() * (arm ? 0.15 : 0.58) * spread;
          // A narrow band of dust takes light out of the disk just inside
          // the blue ridge. Broader clouds form a fainter secondary lane.
          if (arm && k >= 35 && lane > -0.5) {
            offset[3 * j + 1] -= (k === 35 ? 1.34 : 0.75) * scale;
            stars.set([0.009, 0.004, 0.002, -(k === 35 ? 1.75 : 0.88) * scale], 4 * j);
            continue;
          }
          color.fromArray(tint);
          if (knot) color.setRGB(1, 0.24, 0.47);
          else if (!cloud) color.lerp(cream, rand() ** 2 * 0.9);
          const luminance = knot
            ? cloud
              ? 0.17
              : 0.44
            : cloud
              ? (arm ? 0.052 : 0.016) + 0.018 * rand()
              : 0.066 + 0.82 * rand() ** 7;
          color.multiplyScalar(luminance * bright * fade);
          color.toArray(stars, 4 * j);
          stars[4 * j + 3] = cloud ? (knot ? 1.14 : arm ? 1.98 : 4.16) * scale : 0.09 + 0.29 * rand() ** 5;
        }
      });
    }
    if (saved) this.state.set(decodeGalaxyState(saved));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(offset, 3));
    geometry.setAttribute('light', new THREE.BufferAttribute(stars, 4));
    // Screen blend the luminous points. Dust (a negative size) also
    // attenuates the light already drawn through the same sightline.
    const material = new THREE.ShaderMaterial({
      uniforms: {
        centers: { value: this.field },
        up: { value: this.poles },
        origins: { value: false },
        viewport: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneMinusDstColorFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        uniform sampler2D centers;
        uniform vec3 up[2];
        uniform bool origins;
        uniform float viewport;
        attribute vec4 light;
        varying vec4 flux;
        void main(){
          int i = gl_VertexID / ${pointsPerSample};
          vec4 p = texelFetch(centers,ivec2(i % ${side},i / ${side}),0);
          vec3 normal = up[i / ${perDisk}];
          vec3 x = normalize(cross(normal,vec3(0.,0.,1.)));
          vec3 z = cross(x,normal);
          vec3 along = x * cos(p.w) + z * sin(p.w);
          vec3 across = cross(along,normal);
          vec3 point = p.xyz + along * position.x + across * position.y + normal * position.z;
          vec4 view = modelViewMatrix * vec4(point,1.);
          gl_Position = projectionMatrix * view;
          float px = viewport * projectionMatrix[1][1] * .5 / max(.01,-view.z);
          float size = px * abs(light.w);
          gl_PointSize = clamp(size, 1.45, 78.);
          vec3 rgb = light.rgb;
          if (origins && light.w > 0.) {
            vec3 tint = i < ${perDisk} ? vec3(.14,.72,1.) : vec3(1.,.48,.10);
            rgb = tint * dot(rgb,vec3(.3,.6,.1)) * 1.55;
          }
          flux = vec4(rgb,light.w < 0. ? .43 : 0.) * min(1.,size*size/(gl_PointSize*gl_PointSize));
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec4 flux;
        void main(){
          vec2 uv = gl_PointCoord - .5;
          gl_FragColor = flux * max(0.,exp(-21.*dot(uv,uv))-.005);
        }
      `,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  get view() {
    return this.mode;
  }

  set view(mode: GalaxyView) {
    this.mode = mode;
    this.points.material.uniforms.origins.value = mode !== 'starlight';
    // Draw contiguous blocks without renumbering gl_VertexID. Both disks
    // keep evolving under the same forces even when only one is visible.
    const block = perDisk * pointsPerSample;
    this.points.geometry.setDrawRange(mode === 'b' ? block : 0, mode === 'a' || mode === 'b' ? block : 2 * block);
  }

  update(bodies: readonly CelestialBody[], height: number) {
    this.points.material.uniforms.viewport.value = height;
    for (const index of [0, 1] as const) {
      const core =
        bodies.find((b) => b.galaxyIndex === index) ?? bodies.find((b) => b.galaxyIndex !== undefined);
      const normal = this.poles[index];
      const x = new THREE.Vector3(normal.y, -normal.x, 0).normalize();
      const z = x.clone().cross(normal);
      const radial = new THREE.Vector3();
      for (let i = index * perDisk; i < (index + 1) * perDisk; i++) {
        const a = 6 * i,
          t = 4 * i;
        this.texels[t] = this.state[a];
        this.texels[t + 1] = this.state[a + 1];
        this.texels[t + 2] = this.state[a + 2];
        radial.fromArray(this.state, a);
        if (core) radial.sub(core.pos);
        this.texels[t + 3] = Math.atan2(radial.dot(z), radial.dot(x)) - Math.PI / 2 + disks[index].pitch;
      }
    }
    this.field.needsUpdate = true;
  }

  dispose() {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.field.dispose();
  }
}
