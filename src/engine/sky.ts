import * as THREE from 'three';
import type { CelestialBody } from './orbitalEngine';
import type { EngineSettings } from '../types';

// Seeded noise keeps the same patch of sky behind every visit to the system.
// Bake the dust and distant stars once. Only texture coordinates change on orbit.
function deepSky() {
  let state = 7331;
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const values = Float32Array.from({ length: 256 * 256 }, random);
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const l = i & 255,
      r = (i + 1) & 255,
      a = (j & 255) << 8,
      b = ((j + 1) & 255) << 8;
    return (
      ((1 - u) * values[a + l] + u * values[a + r]) * (1 - v) +
      ((1 - u) * values[b + l] + u * values[b + r]) * v
    );
  }
  const sky = document.createElement('canvas');
  sky.width = 2560;
  sky.height = 1600;
  const ctx = sky.getContext('2d')!;
  const layer = document.createElement('canvas');
  layer.width = 1024;
  layer.height = 640;
  const paint = layer.getContext('2d')!;
  const pixels = paint.createImageData(layer.width, layer.height);
  for (let j = 0; j < layer.height; j++) {
    for (let i = 0; i < layer.width; i++) {
      const x = i / layer.width,
        y = j / layer.height;
      let u = x * 6,
        v = y * 5,
        dust = 0,
        grain = 0.5;
      for (let k = 0; k < 8; k++) {
        dust += (noise(u, v) - 0.5) * grain;
        const s = u;
        u = u * 1.74 + v * 1.03;
        v = v * 1.74 - s * 1.03;
        grain *= 0.62;
      }
      const path = y + x * 0.78 - 0.86 + dust * 0.32;
      const band = Math.exp(-path * path * 20);
      const wisps = Math.pow(Math.max(0, 0.49 + dust * 1.9), 2) * band;
      const clouds = Math.exp(-Math.abs(path) * 5) * Math.max(0, 1 + 2 * dust);
      const warm = Math.max(0, 0.75 - x);
      const at = (j * layer.width + i) * 4;
      const grit = random() * 2 - 1;
      pixels.data[at] = 3 + grit + 4 * clouds + (13 + warm * 20) * wisps;
      pixels.data[at + 1] = 5 + grit + 6 * clouds + 16 * wisps;
      pixels.data[at + 2] = 11 + grit + 12 * clouds + 29 * wisps;
      pixels.data[at + 3] = 255;
    }
  }
  paint.putImageData(pixels, 0, 0);
  ctx.drawImage(layer, 0, 0, sky.width, sky.height);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 19500; i++) {
    const x = random(),
      y = random();
    if (i > 7200 && Math.abs(y + x * 0.78 - 0.86) > random() * 0.29) continue;
    const px = x * sky.width,
      py = y * sky.height;
    const intensity = Math.pow(random(), 6);
    const radius = 0.27 + random() * 0.5 + intensity * 0.66;
    const hue = random();
    const rgb = hue < 0.16 ? '255,204,157' : hue > 0.36 ? '163,197,255' : '245,247,255';
    if (intensity > 0.84) {
      const size = 3 + intensity * 5;
      const glow = ctx.createRadialGradient(px, py, 0, px, py, size);
      glow.addColorStop(0, 'rgba(' + rgb + ',.46)');
      glow.addColorStop(0.23, 'rgba(' + rgb + ',.095)');
      glow.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - size, py - size, size * 2, size * 2);
      if (intensity > 0.983) {
        ctx.fillStyle = 'rgba(' + rgb + ',.27)';
        ctx.fillRect(px - 5, py - 0.4, 10, 0.8);
        ctx.fillRect(px - 0.4, py - 6, 0.8, 12);
      }
    }
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(' + rgb + ',' + (0.17 + random() * 0.4 + intensity * 0.37) + ')';
    ctx.fill();
  }
  return sky;
}

let skyCanvas: HTMLCanvasElement | undefined;

export class Sky {
  private texture: THREE.CanvasTexture;
  constructor(scene: THREE.Scene) {
    this.texture = new THREE.CanvasTexture((skyCanvas ??= deepSky()));
    this.texture.colorSpace = THREE.SRGBColorSpace;
    scene.background = this.texture;
  }

  update(camera: THREE.PerspectiveCamera) {
    const dir = camera.getWorldDirection(new THREE.Vector3());
    const aspect = camera.aspect / 1.6;
    const w = Math.min(1, aspect) * 0.88,
      h = Math.min(1, 1 / aspect) * 0.88;
    this.texture.repeat.set(w, h);
    this.texture.offset.set((1 - w) * 0.5 - dir.x * 0.053, (1 - h) * 0.5 + dir.y * 0.053);
  }

  dispose() {
    this.texture.dispose();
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
  ) {
    const center = bodies.reduce<CelestialBody | undefined>(
      (a, b) => (!a || b.mass > a.mass ? b : a),
      undefined,
    );
    const dominant = center && bodies.every((b) => b === center || b.mass < center.mass * 0.3);
    const width = this.root.clientWidth,
      height = this.root.clientHeight;
    const small = width < 680;
    const midX = width / 2 - (camera.view?.enabled ? camera.view.offsetX : 0);
    const midY = height / 2 - (camera.view?.enabled ? camera.view.offsetY : 0);
    const earth = bodies.find((b) => b.solarIndex === 3);
    const moon = bodies.find((b) => b.solarIndex === 9);
    const lunar = earth && moon && earth.pos.distanceTo(moon.pos) < 0.2;
    const nearEarth = lunar && earth.pos.distanceTo(camera.position) < 2;
    const occupied: { x: number; y: number; w: number }[] = [];
    const focal = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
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
      if (!settings.showLabels || occupied.length >= 24) continue;
      if (!active && ((minor && !lunarOrbit && !body.isComet) || (inner && distance > 550))) continue;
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
