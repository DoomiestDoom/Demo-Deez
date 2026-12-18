import { MAX_DAY } from './calendar';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { makePlanet, makeStar, type ExoArt } from './exoArt';
import { hostPosition, orbitPoint, orbitPosition, type ExoOrbit, type ExoSystem } from './exoDynamics';
import { SYSTEM_EPOCH_JD, AU_PER_LY, TravelSky, type Destination } from './stellarTravel';
import type { Planet } from './exoplanets';
import type { SkyMode } from './sky';

export type FocusBody = Planet | 'star' | null;
export type VisitOptions = {
  to: Destination;
  from?: Destination;
  system: ExoSystem;
  days: number;
  focus: FocusBody;
  labels: boolean;
  trueSize: boolean;
  lines: boolean;
  rate: number;
  paused: boolean;
  reduce: boolean;
  choose: (focus: FocusBody) => void;
  sync: (days: number, remaining: number) => void;
};
type Body = {
  art: ExoArt;
  orbit?: ExoOrbit;
  focus: Exclude<FocusBody, null>;
  label: HTMLSpanElement;
  path?: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  radius: number | null;
  position: THREE.Vector3;
};
const sunAU = 695700 / 149597870.7;
const earthAU = 6378.1 / 149597870.7;
const colors = ['#70c8fa', '#ffaf81', '#7edbd0', '#dcadff', '#e4d396', '#94b1ff', '#f5a3ba', '#9ed497'];
const ease = (v: number) => v * v * (3 - 2 * v);
const normalized = (t: number) => Math.min(1, Math.max(0, t));

function makePath(o: ExoOrbit, color: string) {
  const points = Array.from({ length: 384 }, (_, i) => orbitPoint(o, i / 384));
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      toneMapped: false,
    }),
  );
}

export class ExoScene {
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 1, 0.001, 10);
  private controls: OrbitControls;
  private sky: TravelSky;
  private labels = document.createElement('div');
  private bodies: Body[] = [];
  private host = new THREE.Vector3();
  private start = 0;
  private last = 0;
  private sent = 0;
  private width = 0;
  private height = 0;
  private lastFocus: FocusBody | undefined;
  private frameRadius: number;
  private approach = true;
  private spots: { x: number; y: number; r: number; body: Body }[] = [];
  private down?: { x: number; y: number; id: number };
  private listeners = new AbortController();
  private view?: {
    start: number;
    begin: THREE.Vector3;
    offset: THREE.Vector3;
    end: THREE.Vector3;
    duration: number;
  };
  private direction = new THREE.Vector3();
  private target = new THREE.Vector3();
  private targetOffset = new THREE.Vector3();

  constructor(
    private canvas: HTMLCanvasElement,
    public options: VisitOptions,
    private skyMode: SkyMode,
  ) {
    this.scene.background = new THREE.Color('#02050a');
    this.sky = new TravelSky(options.to, options.from);
    this.sky.field.visible = skyMode !== 'Off';
    this.scene.add(this.sky.field);
    this.frameRadius = Math.max(
      ...options.system.orbits.map((o) => o.axis * (1 + o.ecc)),
      (options.to.host.radius ?? 1) * sunAU * 2,
    );
    this.labels.className = 'exo-labels';
    this.labels.setAttribute('aria-hidden', 'true');
    canvas.after(this.labels);
    const add = (focus: Body['focus'], art: ExoArt, radius: number | null, orbit?: ExoOrbit) => {
      const label = document.createElement('span');
      const color = focus === 'star' ? '#ffd396' : colors[(this.bodies.length - 1) % colors.length];
      label.textContent =
        focus === 'star' ? options.to.host.name : focus.name.replace(options.to.host.name + ' ', '');
      label.style.color = color;
      label.hidden = true;
      this.labels.appendChild(label);
      const path = orbit ? makePath(orbit, color) : undefined;
      if (path) this.scene.add(path);
      this.scene.add(art.group);
      this.bodies.push({ focus, art, position: art.group.position, radius, label, path, orbit });
    };
    const h = options.to.host;
    add('star', makeStar(h), h.radius ? h.radius * sunAU : null);
    for (const p of h.planets)
      add(
        p,
        makePlanet(p),
        p.radius ? p.radius * earthAU : null,
        options.system.orbits.find((o) => o.planet === p),
      );
    this.camera.position.set(0, 0, 1);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.56;
    this.controls.addEventListener('start', () => {
      this.view = undefined;
    });
    const binding = { signal: this.listeners.signal };
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        this.down =
          e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined;
      },
      binding,
    );
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (this.down && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6)
          this.down = undefined;
      },
      binding,
    );
    canvas.addEventListener(
      'pointercancel',
      () => {
        this.down = undefined;
      },
      binding,
    );
    canvas.addEventListener(
      'pointerup',
      (e) => {
        const start = this.down;
        this.down = undefined;
        if (!start || start.id !== e.pointerId || this.approach) return;
        const bounds = canvas.getBoundingClientRect();
        const point = this.spots
          .map((s) => ({ ...s, d: Math.hypot(e.clientX - bounds.left - s.x, e.clientY - bounds.top - s.y) }))
          .filter((s) => s.d <= Math.max(16, s.r))
          .sort((a, b) => a.d - b.d)[0];
        if (point) this.options.choose(point.body.focus);
      },
      binding,
    );
  }

  skip() {
    if (!this.approach) return;
    this.approach = false;
    this.lastFocus = undefined;
  }
  reset() {
    this.lastFocus = undefined;
  }

  private frame(now: number, focus: Body | undefined, snap: boolean) {
    const w = this.width,
      h = this.height;
    const phone = w < 760,
      landscape = h < 520;
    const details = !!focus && !phone && !landscape;
    const freeW = w - (details ? 308 : 0);
    const freeH = Math.max(h * 0.4, h - (landscape ? 154 : phone ? 320 : 280));
    this.camera.setViewOffset(w, h, details ? 154 : 0, landscape ? 18 : phone ? 24 : 30, w, h);
    const focal = 0.5 * h * this.camera.projectionMatrix.elements[5];
    // Fit the actual inclined paths to both screen dimensions. A spherical
    // bound wastes much of the screen on compact, nearly coplanar systems.
    const alignment = new THREE.Vector3(0.19, 0.83, 1).normalize();
    const inverse = new THREE.Matrix4().lookAt(alignment, new THREE.Vector3(), this.camera.up).transpose();
    const point = new THREE.Vector3();
    let overview = this.frameRadius * 1.6;
    for (const { path } of this.bodies) {
      if (!path) continue;
      const track = path.geometry.getAttribute('position');
      for (let i = 0; i < track.count; i++) {
        point.fromBufferAttribute(track, i).add(this.host).applyMatrix4(inverse);
        overview = Math.max(
          overview,
          point.z + 2.26 * focal * Math.max(Math.abs(point.x) / freeW, Math.abs(point.y) / freeH),
        );
      }
    }
    const rad = focus?.radius ?? this.frameRadius * 0.013;
    const dist = focus
      ? Math.max(
          rad * 2.8,
          (rad * focal) / (Math.min(freeW, freeH) * (focus.focus === 'star' ? 0.27 : 0.355)),
        )
      : overview;
    if (focus?.orbit) {
      const toward = this.host.clone().sub(focus.position).normalize();
      const side = new THREE.Vector3(0, 1, 0).cross(toward);
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      alignment.copy(toward).multiplyScalar(0.52).addScaledVector(side.normalize(), 0.84).normalize();
    }
    this.controls.minDistance = focus ? rad * 1.23 : Math.max(1e-10, overview * 0.00002);
    this.controls.maxDistance = Math.max(dist * 8, overview * 8);
    const end = alignment.multiplyScalar(dist);
    this.view = {
      start: now,
      begin: this.controls.target.clone(),
      offset: this.camera.position.clone().sub(this.controls.target),
      end,
      duration: snap || this.options.reduce ? 0 : 650,
    };
    this.lastFocus = this.options.focus;
    this.targetOffset.copy(end);
  }

  render(renderer: THREE.WebGLRenderer, now: number) {
    const opt = this.options;
    if (!this.start) this.start = now;
    if (this.last && !opt.paused && !this.approach)
      opt.days = Math.min(MAX_DAY, opt.days + ((now - this.last) / 1000) * opt.rate);
    this.last = now;
    const jd = SYSTEM_EPOCH_JD + opt.days;
    hostPosition(opt.system, jd, this.host);
    const focus = this.bodies.find((b) => b.focus === opt.focus);
    const isolated = !!focus && !focus.orbit && focus.focus !== 'star';
    for (const body of this.bodies) {
      if (body.orbit) orbitPosition(body.orbit, jd, body.position).add(this.host);
      else body.position.copy(this.host);
      if (body.path) {
        body.path.position.copy(this.host);
        body.path.visible = opt.lines && !focus;
      }
    }
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    const resized = this.width !== w || this.height !== h;
    this.width = w;
    this.height = h;
    const changed = this.lastFocus !== opt.focus;
    if (changed || resized) this.frame(now, focus, resized || this.lastFocus === undefined);
    if (focus) this.target.copy(focus.position);
    else this.target.set(0, 0, 0);
    const camera = this.camera;
    const arrival = this.targetOffset.length();
    const route = (this.sky.distance ?? 0) * AU_PER_LY;
    let remaining = 0;
    if (this.approach && !opt.reduce && route > arrival) {
      const phase = normalized((now - this.start) / 2450);
      const settle = ease(normalized((phase - 0.57) / 0.43));
      const distance = route * Math.pow(arrival / route, ease(phase));
      remaining = normalized((distance - arrival) / (route - arrival));
      this.controls.target.copy(this.target);
      camera.position
        .copy(this.sky.approach)
        .lerp(this.targetOffset.clone().normalize(), settle)
        .normalize()
        .multiplyScalar(distance)
        .add(this.target);
      camera.lookAt(this.target);
      this.approach = phase < 1;
      this.view = undefined;
    } else {
      this.approach = false;
      if (this.view) {
        const v = this.view;
        const t = v.duration ? ease(normalized((now - v.start) / v.duration)) : 1;
        this.controls.target.copy(v.begin).lerp(this.target, focus ? 1 - (1 - t) ** 6 : t ** 6);
        const d = v.end.length() * Math.pow(v.offset.length() / v.end.length(), 1 - t);
        const ray = v.offset.clone().normalize().lerp(v.end.clone().normalize(), t).normalize();
        camera.position.copy(this.controls.target).addScaledVector(ray, d);
        if (t === 1) this.view = undefined;
      } else if (focus) {
        camera.position.sub(this.controls.target).add(this.target);
        this.controls.target.copy(this.target);
      }
      this.controls.update();
    }
    this.controls.enabled = !this.approach;
    camera.updateMatrixWorld();
    const distance = this.controls.getDistance();
    camera.near = Math.max(1e-12, distance * 0.0001);
    camera.far = Math.max(distance * 3, this.frameRadius * 4 + distance);
    camera.updateProjectionMatrix();
    this.sky.update(camera, remaining, this.approach || this.skyMode === 'Rotating');
    const focal = 0.5 * h * camera.projectionMatrix.elements[5];
    this.spots = [];
    const labels: { x: number; y: number; size: number }[] = [];
    for (const b of this.bodies) {
      b.label.hidden = true;
      const active = b === focus;
      const star = b.focus === 'star';
      const node = b.art.group;
      node.visible = isolated ? active : star || !!b.orbit;
      if (!node.visible) continue;
      const p = b.position.clone().project(camera);
      const z = -b.position.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const minPixels = star ? Math.min(20, w * 0.032) : Math.min(8, w * 0.014);
      const enlarged = !focus && !opt.trueSize;
      const radius = Math.max(
        b.radius ?? (active ? this.frameRadius * 0.013 : 0),
        enlarged ? (minPixels * Math.min(z, arrival)) / focal : 0,
        // Keep the destination visible as an unresolved point during flight.
        this.approach && star && !opt.trueSize ? (z * (1.5 + 3 * (1 - remaining))) / focal : 0,
      );
      node.visible = radius > 0;
      node.scale.setScalar(radius);
      if (node.visible) {
        this.direction.copy(this.host).sub(b.position);
        if (this.direction.lengthSq() < 1e-28) this.direction.set(-0.6, 0.3, 0.75);
        b.art.update(opt.reduce ? 0 : now * 0.001, this.direction.normalize());
      }
      if (z <= 0 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) > 1) continue;
      const x = ((p.x + 1) * w) / 2,
        cy = ((1 - p.y) * h) / 2,
        r = Math.max(1, (radius * focal) / z);
      this.spots.push({ x, y: cy, r, body: b });
    }
    if (opt.labels && !focus && !this.approach)
      for (const { body: b, x, y: cy, r } of this.spots) {
        if (b.focus === 'star') continue;
        const size = b.label.textContent!.length * 3.7 + 7;
        for (const sign of [-1, 1]) {
          const y = cy + sign * (r + 15);
          if (
            x < size ||
            x > w - size ||
            y < 78 ||
            y > h - 86 ||
            labels.some((q) => Math.abs(x - q.x) < size + q.size && Math.abs(y - q.y) < 19) ||
            this.spots.some(
              (q) => q.body !== b && Math.abs(x - q.x) < size + q.r && Math.abs(y - q.y) < q.r + 10,
            )
          )
            continue;
          labels.push({ x, y, size });
          b.label.hidden = false;
          b.label.style.transform =
            'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
          break;
        }
      }
    renderer.render(this.scene, camera);
    if (
      now - this.sent > 70 ||
      changed ||
      resized ||
      (remaining === 0 && this.sent < this.start + 2450 && now >= this.start + 2450)
    ) {
      this.sent = now;
      opt.sync(opt.days, remaining);
    }
  }
  dispose() {
    this.listeners.abort();
    this.controls.dispose();
    this.canvas.style.touchAction = 'none';
    this.labels.remove();
    this.sky.dispose();
    for (const b of this.bodies) {
      b.art.dispose();
      if (b.path) {
        b.path.geometry.dispose();
        b.path.material.dispose();
      }
    }
  }
}
