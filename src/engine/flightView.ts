import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { PlanetPaths } from './planetPaths';
import { galacticOrbit, galacticToScene, galacticVelocity } from './galactic';
import {
  flightFraming,
  flightSpan,
  inFlight,
  sampleTrack,
  trackColors,
  type FlightOptions,
} from './flightPaths';
import { centerOffset } from './catalog';
import { SOLAR_DATA } from './solarData';
import type { PlanetCalendar } from './calendar';
import type { CelestialBody } from './orbitalEngine';

// Sky markers belong to the fixed modern star catalog. The travel view
// uses the Galactic velocity at the selected simulation date instead.
const center = galacticToScene(galacticOrbit(0).pos).normalize().negate();
const directions = {
  center,
  opposite: center.clone().negate(),
  motion: galacticVelocity().normalize(),
  north: galacticToScene(new THREE.Vector3(0, 0, 1)),
};
const skyNames = {
  center: 'Galactic center · Sgr A*',
  opposite: 'Opposite Sgr A*',
  motion: 'Direction of travel',
  north: 'North of disk',
};

class Trail {
  readonly line: Line2;
  private geometry = new LineGeometry();
  private points: Float32Array;
  private last = NaN;
  private span = 0;
  private index: number;

  constructor(index: number) {
    this.index = index;
    const samples = index === 1 ? 800 : 320;
    this.points = new Float32Array((samples + 1) * 3);
    this.geometry.setPositions(this.points);
    const colors = new Float32Array(this.points.length);
    for (let i = 0; i <= samples; i++) {
      new THREE.Color(trackColors[index])
        .multiplyScalar(0.04 + 0.96 * (i / samples) ** 1.4)
        .toArray(colors, i * 3);
    }
    this.geometry.setColors(colors);
    this.line = new Line2(
      this.geometry,
      new LineMaterial({
        vertexColors: true,
        linewidth: index ? 1.9 : 2.6,
        transparent: true,
        opacity: 0.94,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    this.line.frustumCulled = false;
  }

  update(paths: PlanetPaths, day: number, span: number, head: THREE.Vector3) {
    if (span === this.span && Math.abs(day - this.last) < 1 / 86400) return;
    this.last = day;
    this.span = span;
    sampleTrack(paths, this.index, day, span, this.points, head);
    const start = this.geometry.getAttribute('instanceStart') as THREE.InterleavedBufferAttribute;
    const end = this.geometry.getAttribute('instanceEnd');
    for (let i = 0; i < start.count; i++) {
      const k = i * 3,
        a = this.points;
      start.setXYZ(i, a[k], a[k + 1], a[k + 2]);
      end.setXYZ(i, a[k + 3], a[k + 4], a[k + 5]);
    }
    start.data.needsUpdate = true;
  }
  dispose() {
    this.line.removeFromParent();
    this.geometry.dispose();
    this.line.material.dispose();
  }
}

// The same bodies, time and renderer as the main simulation. A dedicated
// camera keeps its framing and pointer controls separate from the editor.
export class FlightView {
  camera = new THREE.PerspectiveCamera();
  options: FlightOptions;
  private controls!: OrbitControls;
  private canvas: HTMLCanvasElement;
  private touchAction: string;
  private labels = document.createElement('div');
  private names: HTMLSpanElement[] = [];
  private trails: Trail[];
  private paths: PlanetPaths;
  private frameDay = 0;
  private width = 0;
  private height = 0;
  private aim = document.createElement('i');
  private referenceMark = document.createElement('i');
  private down?: { x: number; y: number; id: number };
  private startPick = (e: PointerEvent) => {
    if (!this.controls.enabled || e.button !== 0 || this.options.tab !== 'sky') return;
    this.down = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined;
  };
  private endPick = (e: PointerEvent) => {
    const start = this.down;
    this.down = undefined;
    if (
      !start ||
      start.id !== e.pointerId ||
      this.options.tab !== 'sky' ||
      Math.hypot(start.x - e.clientX, start.y - e.clientY) > 5
    )
      return;
    const rect = this.canvas.getBoundingClientRect();
    const ray = new THREE.Vector3(
      (2 * (e.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
      0.5,
    )
      .unproject(this.camera)
      .sub(this.camera.position)
      .normalize();
    const pixel = 2 / (this.height * this.camera.projectionMatrix.elements[5]);
    this.options.pick?.(ray, Math.min(0.028, pixel * 17));
  };

  constructor(
    scene: THREE.Scene,
    canvas: HTMLCanvasElement,
    calendar: PlanetCalendar,
    options: FlightOptions,
  ) {
    this.canvas = canvas;
    this.touchAction = canvas.style.touchAction;
    canvas.addEventListener('pointerdown', this.startPick);
    canvas.addEventListener('pointerup', this.endPick);
    this.paths = new PlanetPaths(calendar);
    this.options = options;
    this.trails = SOLAR_DATA.slice(0, 9).map((_, index) => {
      const t = new Trail(index);
      scene.add(t.line);
      return t;
    });
    this.labels.className = 'flight-labels';
    this.labels.setAttribute('aria-hidden', 'true');
    canvas.after(this.labels);
    this.reset();
  }

  suspend(paused: boolean) {
    const active = this.options.tab === 'paths' || this.options.tab === 'sky';
    this.controls.enabled = active && !paused;
    this.labels.hidden = !this.controls.enabled;
    this.down = undefined;
  }

  configure(options: FlightOptions) {
    const old = this.options;
    this.options = options;
    if (
      old.angle !== options.angle ||
      old.tab !== options.tab ||
      old.scope !== options.scope ||
      old.sky !== options.sky ||
      old.star !== options.star ||
      old.reference !== options.reference ||
      old.starArea !== options.starArea
    )
      this.reset();
  }

  reset() {
    const { tab, angle, scope, sky, star, reference } = this.options;
    const camera = this.camera;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    const aspect = this.width / Math.max(1, this.height);
    camera.aspect = aspect;
    const area = tab === 'sky' && star && this.options.starArea;
    if (area) {
      const w = this.width,
        h = this.height;
      camera.setViewOffset(w, h, (w - area.right) / 2, (h - area.top - area.bottom) / 2, w, h);
    } else camera.clearViewOffset();
    this.controls?.dispose();
    this.labels.replaceChildren(this.aim, this.referenceMark);
    this.referenceMark.hidden = true;
    this.aim.className = this.options.reference ? 'pair-focus' : '';
    this.referenceMark.className = 'pair-reference';
    this.labels.hidden = tab === 'nearby' || tab === 'orbit';
    this.aim.hidden = true;
    this.names = [];
    camera.up.set(0, 1, 0);
    const target = new THREE.Vector3();
    let minDistance: number | undefined;
    if (tab === 'paths') {
      const frame = flightFraming(scope, angle, aspect, this.frameDay);
      camera.position.copy(frame.position);
      camera.up.copy(frame.up);
      target.copy(frame.target);
      camera.fov = frame.fov;
      minDistance = frame.minDistance;
      camera.near = Math.min(0.001 * frame.distance, 0.1 * minDistance);
      camera.far = 120 * frame.distance;
    } else {
      camera.position.copy(star?.direction ?? directions[sky]).negate();
      camera.up.copy(Math.abs(camera.position.dot(directions.north)) > 0.985 ? center : directions.north);
      camera.fov = aspect < 1 ? 82 : 60;
      if (area && reference) {
        // Center the second star and fit the first inside the free part
        // of the sky when possible. Very wide pairs can be viewed by swapping.
        const separation = star.direction.angleTo(reference.direction);
        const radius = Math.max(16, 0.34 * Math.min(area.right, area.bottom - area.top));
        const fov = 2 * Math.atan((Math.tan(separation) * this.height) / (2 * radius));
        const zoom = separation < Math.PI / 2 ? THREE.MathUtils.radToDeg(fov) / camera.fov : 0.42;
        camera.position.multiplyScalar(THREE.MathUtils.clamp(zoom, 0.09, 1.35));
      } else if (star) camera.position.multiplyScalar(0.42);
      camera.near = 0.001;
      camera.far = 320000;
    }
    camera.updateProjectionMatrix();
    const orbit = new OrbitControls(camera, this.canvas);
    orbit.target.copy(target);
    orbit.enablePan = false;
    orbit.enabled = tab === 'paths' || tab === 'sky';
    const distance = camera.position.distanceTo(target);
    orbit.minDistance = minDistance ?? (tab === 'sky' ? 0.09 : distance * 0.05);
    orbit.maxDistance = tab === 'sky' ? 1.35 : distance * 12;
    orbit.update();
    this.controls = orbit;
    const names =
      tab === 'paths'
        ? SOLAR_DATA.slice(0, 9).map((b) => b.name)
        : star
          ? reference
            ? [star.name, reference.name]
            : [star.name]
          : Object.values(skyNames);
    for (const [i, label] of names.entries()) {
      const node = document.createElement('span');
      node.textContent = label;
      node.style.color = tab === 'paths' ? trackColors[i] : reference && !i ? '#9de3ff' : '#ffca88';
      this.names.push(node);
      this.labels.append(node);
    }
  }

  update(bodies: CelestialBody[], day: number) {
    const { tab, scope, labels, trueSize } = this.options;
    // Rotate the camera with the changing Galactic velocity. Only a large
    // jump or a resize should reset the user's viewing angle.
    const resize = this.width !== this.canvas.clientWidth || this.height !== this.canvas.clientHeight;
    if (resize || (tab === 'paths' && Math.abs(day - this.frameDay) > 2500 * 365.25)) {
      const from = galacticVelocity(this.frameDay).normalize();
      const to = galacticVelocity(day).normalize();
      this.frameDay = day;
      if (resize || from.angleTo(to) > 0.01) this.reset();
      else {
        const turn = new THREE.Quaternion().setFromUnitVectors(from, to);
        this.camera.position.applyQuaternion(turn);
        this.camera.up.applyQuaternion(turn);
      }
    }
    this.controls.update();
    const camera = this.camera;
    if (tab === 'sky') {
      camera.fov = (this.width < this.height ? 82 : 60) * this.controls.getDistance();
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    const occupied: { x: number; y: number; w: number }[] = [];
    const disks: { x: number; y: number; r: number; i: number; pos: THREE.Vector3 }[] = [];
    this.names.forEach((n) => (n.hidden = true));
    const width = this.width,
      height = this.height;
    // Leave room for the clock and distance readout when an orbit passes
    // through the upper part of a narrow screen.
    const readoutBottom = height <= 520 ? 88 : width <= 870 ? 158 : 125;
    const area = tab === 'sky' ? this.options.starArea : undefined;
    const annotate = (i: number, point: THREE.Vector3, radius: number) => {
      if (!labels) return;
      const p = point.clone().project(camera);
      const x = ((p.x + 1) * width) / 2;
      const cy = ((1 - p.y) * height) / 2;
      const w = tab === 'paths' ? 28 : area ? Math.max(28, this.names[i].textContent!.length * 4) : 80;
      if (Math.abs(p.z) > 1 || x < 0 || x > width || cy < 0 || cy > height) return;
      const offsets = [
        [0, -1],
        [0, 1],
        [1, 0],
        [-1, 0],
        [-1, -1],
        [1, 1],
        [0, 2],
        [0, -2],
      ];
      for (const [dx, dy] of offsets) {
        const tx = x + dx * (w + radius + 5);
        const y = cy + dy * (radius + 16);
        if (
          tx < w ||
          tx > (area?.right ?? width) - w ||
          y < (area ? area.top + 10 : 34) ||
          y > (area ? area.bottom - 10 : height - 38) ||
          (tab === 'paths' && Math.abs(tx - width / 2) < 225 && y < readoutBottom) ||
          occupied.some((q) => Math.abs(tx - q.x) < q.w + w && Math.abs(y - q.y) < 20)
        )
          continue;
        if (disks.some((q) => q.i !== i && Math.abs(tx - q.x) < w + q.r && Math.abs(y - q.y) < 10 + q.r))
          continue;
        occupied.push({ x: tx, y, w });
        const node = this.names[i];
        node.hidden = false;
        node.style.transform =
          'translate(' + tx.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
        break;
      }
    };
    const span = flightSpan(scope, day).days;
    // A planet can leave the active roster while the clock is running.
    for (const trail of this.trails) trail.line.visible = false;
    const focal = 0.5 * height * camera.projectionMatrix.elements[5];
    for (const body of bodies) {
      const i = body.solarIndex!;
      const active = tab === 'paths' && inFlight(scope, i);
      body.group.visible = active;
      body.trailLine.visible = false;
      const trail = this.trails[i];
      if (trail) trail.line.visible = active;
      if (!active) continue;
      const pos = body.group.position.copy(body.pos);
      if (i === 4 || i === 5 || i === 6 || i === 7 || i === 8) pos.add(centerOffset(i, day));
      const dist = -pos.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const pixels = (width < 550 ? 0.8 : 1) * [12, 4, 5, 6, 5, 9, 8, 7, 7][i];
      body.displayRadius = trueSize ? body.radius : Math.max(body.radius, (pixels * dist) / focal);
      body.group.scale.setScalar(body.displayRadius / body.initialRadius);
      trail.update(this.paths, day, span, body.pos);
      const p = pos.clone().project(camera);
      disks.push({
        i,
        pos,
        x: ((p.x + 1) * width) / 2,
        y: ((1 - p.y) * height) / 2,
        r: Math.max(3, (body.displayRadius * focal) / dist),
      });
    }
    for (const { i, r, pos } of disks) annotate(i, pos, r);
    if (tab === 'sky') {
      const { star, sky, reference } = this.options;
      const rays = star ? [star.direction] : Object.values(directions);
      if (star && reference) rays.push(reference.direction);
      const points = rays.map((dir) => dir.clone().multiplyScalar(100).add(camera.position));
      if (reference) {
        // Reserve both markers before placing either label, even for
        // companions that are only a few pixels apart on the sky.
        for (const [i, pos] of points.entries()) {
          const p = pos.clone().project(camera);
          if (Math.abs(p.z) <= 1)
            disks.push({ i, pos, x: ((p.x + 1) * width) / 2, y: ((1 - p.y) * height) / 2, r: 11 });
        }
      }
      for (const [i, point] of points.entries()) {
        annotate(i, point, 7);
        if (star || rays[i] === directions[sky]) {
          const p = point.project(camera);
          const mark = star && i === 1 ? this.referenceMark : this.aim;
          mark.hidden = Math.abs(p.z) > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1;
          mark.style.left = (p.x + 1) * 50 + '%';
          mark.style.top = (1 - p.y) * 50 + '%';
        }
      }
    }
  }

  dispose(bodies: CelestialBody[]) {
    for (const b of bodies) b.group.visible = true;
    this.controls.dispose();
    this.canvas.style.touchAction = this.touchAction;
    this.canvas.removeEventListener('pointerdown', this.startPick);
    this.canvas.removeEventListener('pointerup', this.endPick);
    this.labels.remove();
    this.trails.forEach((t) => t.dispose());
  }
}
