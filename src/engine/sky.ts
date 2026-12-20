import * as THREE from 'three';
import { readPreference, writePreference } from './preferences';
import type { CelestialBody, OrbitalEngine } from './orbitalEngine';
import type { EngineSettings } from '../types';
import { indexSteadyField, skyFrame, skyPeaks, skySphere } from './skyCoordinates';
import stars from '../maps/starPeaks.bin?url&inline';
import panorama from '../maps/starmap_2020.webp';

// NASA SVS Deep Star Maps 2020. The map and its bright peaks are
// pre-encoded for display. See docs/sky.md for the source and projection.
const directions = `
  uniform mat4 frame;
  vec4 skyPosition() {
    vec4 clip = frame * vec4(position, 1.);
    return clip.xyww;
  }
`;
const background = { depthWrite: false, depthTest: false, toneMapped: false };

export type SkyMode = 'Steady' | 'Rotating' | 'Off';
export class Sky {
  private steadyCount: number;
  private frame = { value: new THREE.Matrix4() };
  private selected: SkyMode = 'Steady';
  private postcard?: { mode: SkyMode; scale: number };
  get mode() {
    return this.postcard?.mode ?? this.selected;
  }
  set mode(value: SkyMode) {
    this.selected = value;
    writePreference('skyMode', value);
  }

  // Scope both the texture readiness check and the draw to the sender's
  // sky. The recipient's saved preference and live sky stay independent.
  forPostcard<T>(mode: SkyMode, scale: number, capture: () => T): T {
    const previous = this.postcard;
    this.postcard = { mode, scale };
    try {
      return capture();
    } finally {
      this.postcard = previous;
    }
  }

  private texture: THREE.Texture;
  get ready() {
    return this.mode === 'Off' || !!this.texture.image;
  }
  private sphere: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private peaks: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(scene: THREE.Scene) {
    const saved = readPreference('skyMode');
    if (saved === 'Off' || saved === 'Rotating') this.selected = saved;
    this.texture = new THREE.TextureLoader().load(panorama);
    this.texture.wrapS = THREE.RepeatWrapping;
    this.sphere = new THREE.Mesh(
      skySphere(),
      new THREE.ShaderMaterial({
        ...background,
        side: THREE.BackSide,
        uniforms: {
          steady: { value: false },
          frame: this.frame,
          sky: { value: this.texture },
          blur: { value: 0 },
        },
        vertexShader:
          directions +
          `
        varying vec2 coord;
        void main() {
          coord = uv;
          gl_Position = skyPosition();
        }
      `,
        fragmentShader: `
        varying vec2 coord;
        uniform bool steady;
        uniform sampler2D sky;
        uniform float blur;
        void main() {
          vec3 light = texture2D(sky, coord).rgb;
          // In narrow fields a texel might cover dozens of pixels. Keep
          // diffuse light, and let the point layer resolve the bright stars.
          if (blur > 0.) light = mix(light, textureLod(sky, coord, 2.).rgb, blur);
          // Remove the display pedestal baked into scripts/star-map.mjs.
          // Fade the faintest diffuse samples without dimming point stars.
          light = max(vec3(0.), light - vec3(1.,3.,7.) / 255.);
          float flux = max(light.r, max(light.g, light.b));
          float visibility = smoothstep(2.2 / 255., 10. / 255., flux);
          light *= steady ? vec3(1.04,1.29,1.92) : vec3(1.12,1.19,1.4);
          // Fixed sub-code dither reduces banding in the dust lanes. The
          // noise vanishes with the light, leaving empty space at RGB zero.
          float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          light = visibility * (light + (grain - .5) / 255.);
          gl_FragColor = vec4(light, 1.);
        }
      `,
      }),
    );
    this.sphere.visible = false;
    const data = Uint8Array.from(atob(stars.slice(stars.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    this.peaks = new THREE.Points(
      skyPeaks(data),
      new THREE.ShaderMaterial({
        ...background,
        blending: THREE.AdditiveBlending,
        uniforms: { frame: this.frame, size: { value: 1 } },
        vertexShader:
          directions +
          `
        attribute vec3 tint;
        varying vec3 color;
        uniform float size;
        void main() {
          float flux = max(tint.r, max(tint.g, tint.b));
          color = tint * (.18 + .84 * smoothstep(.25,.83,flux));
          gl_PointSize = (4. + 5. * flux) * size;
          gl_Position = skyPosition();
        }
      `,
        fragmentShader: `
        varying vec3 color;
        void main() {
          vec2 d = gl_PointCoord - .5;
          float r2 = dot(d,d);
          float core = exp(-92.*r2) + .055*exp(-17.*r2);
          gl_FragColor = vec4(color*core, 1.);
        }
      `,
      }),
    );
    this.steadyCount = indexSteadyField(this.peaks.geometry);
    // Draw both layers before opaque planets so stars cannot shine through.
    this.sphere.renderOrder = -1001;
    this.peaks.renderOrder = -1000;
    this.sphere.frustumCulled = this.peaks.frustumCulled = false;
    scene.add(this.sphere, this.peaks);
  }

  update(camera: THREE.PerspectiveCamera, astronomy = false, backdrop?: THREE.Matrix4, starsOnly = false) {
    const mode = astronomy ? 'Rotating' : this.mode;
    this.peaks.visible = mode !== 'Off';
    this.sphere.visible = this.peaks.visible && !!this.texture.image && !starsOnly;
    if (!this.peaks.visible) return;
    const steady = mode === 'Steady';
    // Only the default steady crop can use the pre-culled point set.
    this.peaks.geometry.setDrawRange(0, steady && !backdrop ? this.steadyCount : Infinity);
    this.sphere.material.uniforms.steady.value = steady;
    skyFrame(camera, steady, this.frame.value);
    if (backdrop) this.frame.value.multiply(backdrop);
    const fov = camera.getEffectiveFOV();
    this.sphere.material.uniforms.blur.value = steady ? 0 : 1 - THREE.MathUtils.smoothstep(fov, 4, 12);
    // Scale star points with the postcard resolution, independent of the screen.
    const scale = this.postcard?.scale ?? Math.min(devicePixelRatio, 2);
    this.peaks.material.uniforms.size.value =
      scale * (steady ? 0.88 : THREE.MathUtils.clamp(Math.sqrt(31 / fov), 0.8, 1.15));
  }

  dispose() {
    this.texture.dispose();
    for (const layer of [this.sphere, this.peaks]) {
      layer.removeFromParent();
      layer.geometry.dispose();
      layer.material.dispose();
    }
  }
}

const resolution = 256;
const circle = new Float32Array((resolution + 1) * 2);
for (let i = 0; i <= resolution; i++) {
  circle[2 * i] = Math.cos((2 * Math.PI * i) / resolution);
  circle[2 * i + 1] = Math.sin((2 * Math.PI * i) / resolution);
}

// The osculating ellipse passes through the current position and follows the
// orbital plane. Suppress it for unbound bodies and ambiguous multi-star systems.
function plot(line: THREE.Line, body: CelestialBody, center: CelestialBody, gravity: number) {
  const r = body.pos.clone().sub(center.pos),
    v = body.vel.clone().sub(center.vel);
  const h = r.clone().cross(v);
  const mu = gravity * (center.mass + body.mass);
  if (mu <= 0 || h.lengthSq() < 0.001 || r.length() < center.radius) return false;
  const eccentricity = v.clone().cross(h).divideScalar(mu).sub(r.clone().normalize());
  const e = eccentricity.length();
  if (e > 0.97) return false;
  const a = h.lengthSq() / (mu * (1 - e * e));
  const x = e < 1e-6 ? r.normalize() : eccentricity.normalize();
  const y = h.normalize().cross(x);
  const position = line.geometry.getAttribute('position');
  const minor = a * Math.sqrt(1 - e * e);
  const c = center.pos;
  for (let i = 0; i <= resolution; i++) {
    const u = a * (circle[i * 2] - e),
      w = minor * circle[i * 2 + 1];
    position.setXYZ(i, c.x + u * x.x + w * y.x, c.y + u * x.y + w * y.y, c.z + u * x.z + w * y.z);
  }
  position.needsUpdate = true;
  return true;
}

export class OrbitOverlay {
  private paths = new Map<number, THREE.Line>();
  private labels = new Map<number, HTMLButtonElement>();
  private root = document.createElement('div');
  constructor(
    private scene: THREE.Scene,
    container: HTMLElement,
    private select: (id: number) => void,
  ) {
    this.root.className = 'body-labels';
    container.appendChild(this.root);
  }

  remove(id: number) {
    this.labels.get(id)?.remove();
    this.labels.delete(id);
    const line = this.paths.get(id);
    if (!line) return;
    this.scene.remove(line);
    line.geometry.dispose();
    (line.material as THREE.Material).dispose();
    this.paths.delete(id);
  }

  dispose() {
    this.root.remove();
    for (const id of this.paths.keys()) this.remove(id);
  }

  update(
    bodies: CelestialBody[],
    camera: THREE.PerspectiveCamera,
    settings: EngineSettings,
    selected: number | null,
    G: number,
    showEarth = false,
    frame: OrbitalEngine['timelineFrame'] = null,
  ) {
    const center = bodies.reduce<CelestialBody | undefined>(
      (a, b) => (!a || b.mass > a.mass ? b : a),
      undefined,
    );
    const dominant = center && bodies.every((b) => b === center || b.mass < center.mass * 0.3);
    const width = this.root.clientWidth,
      height = this.root.clientHeight;
    const small = width < 680;
    // Match the rendered camera even when the timeline shifts the
    // optical center and scales the projection to fit a smaller area.
    const projection = camera.projectionMatrix.elements;
    const midX = (width * (1 - projection[8])) / 2;
    const midY = (height * (1 + projection[9])) / 2;
    const earth = bodies.find((b) => b.solarIndex === 3);
    const moon = bodies.find((b) => b.solarIndex === 9);
    const lunar = earth && moon && earth.pos.distanceTo(moon.pos) < 0.2;
    const nearEarth = lunar && earth.pos.distanceTo(camera.position) < 2;
    const occupied: { x: number; y: number; w: number }[] = [];
    const focal = (height * projection[5]) / 2;
    camera.updateMatrixWorld();
    const silhouettes = bodies
      .filter((b) => b.bodyClass !== 'asteroid')
      .map((b) => {
        const p = b.group.position.clone().applyMatrix4(camera.matrixWorldInverse);
        return {
          id: b.id,
          x: midX - (focal * p.x) / p.z,
          y: midY + (focal * p.y) / p.z,
          r: (-b.displayRadius * focal) / p.z,
        };
      });
    const visible = new Set<number>();
    for (const body of bodies) {
      const id = body.id;
      const minor = body.bodyClass === 'asteroid' || body.bodyClass === 'moon';
      const active = selected === id;
      let line = this.paths.get(id);
      const lunarOrbit = nearEarth && body === moon;
      const primary = lunarOrbit ? earth : center;
      const distance = camera.position.distanceTo(body.pos);
      const nearSurface = body.solarIndex !== undefined && distance < body.radius * 65;
      if (
        settings.showOrbits &&
        primary &&
        primary !== body &&
        dominant &&
        !nearSurface &&
        (lunarOrbit || (!nearEarth && body !== moon && (!minor || active)))
      ) {
        if (!line) {
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute(
            'position',
            new THREE.BufferAttribute(new Float32Array((resolution + 1) * 3), 3),
          );
          line = new THREE.Line(
            geometry,
            new THREE.LineBasicMaterial({
              transparent: true,
              opacity: 0.35,
              depthWrite: false,
              toneMapped: false,
            }),
          );
          line.frustumCulled = false;
          this.paths.set(id, line);
          this.scene.add(line);
        }
        const material = line.material as THREE.LineBasicMaterial;
        material.color.set(active ? '#ffcc92' : '#bbcae5');
        material.opacity = active ? 0.84 : 0.33;
        line.visible = plot(line, body, primary, G);
      } else if (line) line.visible = false;

      let label = this.labels.get(id);

      const inner = body.solarIndex !== undefined && body.solarIndex > 0 && body.solarIndex < 5;
      if (body.galaxyIndex !== undefined || !settings.showLabels || occupied.length >= 24) continue;
      // An approach to an outer planet can put Earth beyond the usual
      // label cutoff. Keep the origin identifiable while viewing the pair.
      const distant = inner && distance > 550 && !(showEarth && body === earth);
      if (!active && ((minor && !lunarOrbit && !body.isComet) || distant)) continue;
      const p = body.group.position.clone().applyMatrix4(camera.matrixWorldInverse);
      const size = (-body.displayRadius * focal) / p.z;
      if (p.z >= 0 || size > height * 0.3) continue;
      const x = midX - (focal * p.x) / p.z;
      const y = midY + (focal * p.y) / p.z;
      const w = Math.min(130, body.name.length * (small ? 5.5 : 6.5) + 12);
      if (x < w / 2 || x > width - w / 2 || y < 50 || y > height - 70) continue;
      const gap =
        Math.max(body.hasRings && camera.aspect < 0.8 ? size * 2.45 : size, small ? 5 : 8) +
        (small ? 11 : 16) +
        (body.bodyClass === 'star' ? size * 0.22 : 0);
      const offsets = [
        [0, gap],
        [0, -gap],
        [gap + w / 2 - 6, 0],
        [-gap - w / 2 + 6, 0],
      ];
      const offset = offsets.find(([dx, dy]) => {
        const cx = x + dx,
          cy = y + dy;
        return (
          cy > 60 &&
          cy < height - 62 &&
          cx > w / 2 &&
          cx < width - w / 2 &&
          (!frame ||
            (cy > frame.top + 12 &&
              cy < frame.bottom - 12 &&
              cx > frame.left + w / 2 &&
              cx < frame.right - w / 2)) &&
          occupied.every((t) => Math.abs(t.y - cy) > 19 || Math.abs(t.x - cx) > (t.w + w) / 2) &&
          silhouettes.every(
            (t) =>
              t.id === id ||
              t.r < 0 ||
              Math.hypot(Math.max(0, Math.abs(t.x - cx) - w / 2), Math.max(0, Math.abs(t.y - cy) - 9)) >
                t.r + 2,
          )
        );
      });
      if (!offset) continue;
      const tx = x + offset[0],
        ty = y + offset[1];
      visible.add(id);
      occupied.push({ x: tx, y: ty, w });
      if (!label) {
        label = document.createElement('button');
        label.type = 'button';
        label.textContent = body.name;
        label.setAttribute('aria-label', 'Inspect ' + body.name);
        label.onclick = () => this.select(id);
        this.root.appendChild(label);
        this.labels.set(id, label);
      }
      label.classList.toggle('tracked', active);
      label.style.transform =
        'translate3d(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px,0) translate(-50%,-50%)';
    }
    for (const [id, label] of this.labels) {
      const hidden = !visible.has(id);
      if (label.hidden !== hidden) label.hidden = hidden;
    }
  }
}
