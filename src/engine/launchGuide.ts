import { Vector3, type PerspectiveCamera } from 'three';
import { launchTangent } from './physics';
import type { previewDrop } from './orbitDrop';
import type { planBelt } from './asteroidBelt';
import type { LaunchPreview } from '../types';

// A drag sets velocity relative to the attractor. A short tap instead uses
// circularVelocity, so don't offer drag targets in the tap-only region.
export const DRAG_SPEED = 1.35;
export const TAP_RADIUS = 0.75;

function svg<K extends keyof SVGElementTagNameMap>(tag: K, name: string) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  node.setAttribute('class', name);
  return node;
}

const circle = Array.from({ length: 97 }, (_, i) => {
  const a = (i * Math.PI) / 48;
  return new Vector3(Math.cos(a), 0, Math.sin(a));
});

function projector(root: SVGSVGElement, camera: PerspectiveCamera) {
  const { clientWidth: width, clientHeight: height } = root.parentElement!;
  const v = new Vector3();
  return (point: Vector3) => {
    v.copy(point).project(camera);
    if (!(Math.abs(v.z) <= 1)) return;
    return { x: ((1 + v.x) * width) / 2, y: ((1 - v.y) * height) / 2 };
  };
}

// Project actual drag endpoints through the simulation camera. Constant-size
// sights stay legible as the launch plane tilts away from the viewer.
export class LaunchGuide {
  private root = svg('svg', 'launch-guide');
  private ring = svg('path', 'escape-ring');
  private vector = svg('path', 'launch-vector');
  private targets = [svg('circle', 'launch-target'), svg('circle', 'launch-target')];
  private tip = svg('circle', 'launch-tip');

  constructor(container: HTMLElement) {
    this.root.setAttribute('aria-hidden', 'true');
    for (const target of this.targets) target.setAttribute('r', '6');
    this.tip.setAttribute('r', '2.5');
    this.root.append(this.ring, this.vector, ...this.targets, this.tip);
    this.hide();
    container.append(this.root);
  }

  hide() {
    this.root.style.display = 'none';
  }

  update(
    camera: PerspectiveCamera,
    start: Vector3,
    velocity: Vector3,
    primary: Vector3 | undefined,
    reference: LaunchPreview['reference'],
    limit: number,
  ) {
    const project = projector(this.root, camera);
    const origin = project(start);
    if (!origin) return this.hide();
    this.root.style.display = '';
    const place = (node: SVGCircleElement, point?: { x: number; y: number }) => {
      node.style.display = point ? '' : 'none';
      if (point) node.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
    };
    const end = new Vector3().copy(start).addScaledVector(velocity, 1 / DRAG_SPEED);
    const tip = project(end);
    place(this.tip, tip);
    this.vector.setAttribute('d', tip ? `M${origin.x},${origin.y}L${tip.x},${tip.y}` : '');

    // The sandbox clamps the pointer to a sphere. Break the ring wherever
    // the required drag is unreachable or behind the camera.
    const endpoint = (direction: Vector3, speed: number) => {
      const radius = speed / DRAG_SPEED;
      end.copy(start).addScaledVector(direction, radius);
      if (radius < TAP_RADIUS || end.lengthSq() > limit * limit) return;
      return project(end);
    };
    let path = '';
    if (reference && primary) {
      const tangent = launchTangent(start.clone().sub(primary)).normalize();
      for (const target of this.targets) {
        const p = endpoint(tangent, reference.circularSpeed);
        // At full-system zoom a target can cover the entire launch point.
        place(target, p && Math.hypot(p.x - origin.x, p.y - origin.y) >= 12 ? p : undefined);
        tangent.negate();
      }
      let move = true;
      for (const direction of circle) {
        const p = endpoint(direction, reference.escapeSpeed);
        if (p) path += (move ? 'M' : 'L') + p.x.toFixed(2) + ',' + p.y.toFixed(2);
        move = !p;
      }
    } else {
      for (const target of this.targets) place(target);
    }
    this.ring.setAttribute('d', path);
  }

  dispose() {
    this.root.remove();
  }
}

type ProjectedRing = ({ x: number; y: number } | undefined)[];

function ringPath(points: ProjectedRing) {
  let path = '';
  for (const [i, p] of points.entries()) {
    if (p) path += (points[i - 1] ? 'L' : 'M') + p.x.toFixed(2) + ',' + p.y.toFixed(2);
  }
  return path;
}

function ringArrows(points: ProjectedRing, direction: number, stride = 1) {
  let arrows = '';
  // Follow the projected tangent, keeping the arrowheads legible at any zoom.
  const quarter = (points.length - 1) / 4;
  for (let i = quarter / 2; i < points.length; i += quarter) {
    const p = points[i], a = points[i - stride], b = points[i + stride];
    if (!p || !a || !b) continue;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < 5) continue;
    const x = ((b.x - a.x) * direction) / length;
    const y = ((b.y - a.y) * direction) / length;
    arrows += 'M' + (p.x - x * 5 - y * 4) + ',' + (p.y - y * 5 + x * 4)
      + 'L' + (p.x + x * 2) + ',' + (p.y + y * 2)
      + 'L' + (p.x - x * 5 + y * 4) + ',' + (p.y - y * 5 - x * 4);
  }
  return arrows;
}

export class DropGuide {
  private root = svg('svg', 'drop-guide');
  private ring = svg('path', 'drop-ring');
  private arrows = svg('path', 'drop-arrows');
  private marker = svg('path', 'drop-marker');

  constructor(container: HTMLElement) {
    this.root.setAttribute('aria-hidden', 'true');
    this.root.append(this.ring, this.arrows, this.marker);
    this.hide();
    container.append(this.root);
  }

  hide() {
    this.root.style.display = 'none';
  }

  update(camera: PerspectiveCamera, start: Vector3, { ring, readout }: ReturnType<typeof previewDrop>) {
    const project = projector(this.root, camera);
    const point = project(start);
    if (!point) return this.hide();
    this.root.style.display = '';
    this.root.dataset.kind = readout.kind;
    this.root.classList.toggle('retrograde', readout.kind === 'orbit' && readout.reverse);
    this.marker.setAttribute('transform', `translate(${point.x} ${point.y})`);
    this.marker.setAttribute('d', readout.kind === 'contact' || readout.kind === 'recycled'
      ? 'M-5,-5L5,5M5,-5L-5,5'
      : 'M-6,0a6,6 0 1,0 12,0a6,6 0 1,0 -12,0');
    const v = new Vector3();
    const points = ring ? circle.map(({ x, z }) => project(
      v.copy(ring.center).addScaledVector(ring.radial, x).addScaledVector(ring.tangent, z),
    )) : [];
    this.ring.setAttribute('d', ringPath(points));
    this.arrows.setAttribute('d', ring ? ringArrows(points, 1, 3) : '');
  }

  dispose() {
    this.root.remove();
  }
}

// Draw both radial limits in the launch plane. Project each asteroid at
// its own height, including when the camera looks across the belt.
export class BeltGuide {
  private root = svg('svg', 'belt-guide');
  private band = svg('path', 'belt-band');
  private arrows = svg('path', 'belt-arrows');
  private dots: SVGCircleElement[] = [];

  constructor(container: HTMLElement) {
    this.root.setAttribute('aria-hidden', 'true');
    this.root.append(this.band, this.arrows);
    this.hide();
    container.append(this.root);
  }

  hide() {
    this.root.style.display = 'none';
  }

  update(camera: PerspectiveCamera, belt: ReturnType<typeof planBelt>, count: number) {
    this.root.style.display = '';
    const project = projector(this.root, camera);
    const v = new Vector3();
    const edge = (radius: number) =>
      circle.map((unit) => project(v.copy(belt.center).addScaledVector(unit, radius)));
    const outer = edge(belt.outer);
    const inner = edge(belt.inner);
    // Break the outline and suppress the fill if it crosses the near plane.
    this.band.setAttribute('d', ringPath(inner) + ringPath(outer));
    this.band.setAttribute('fill', inner.includes(undefined) || outer.includes(undefined) ? 'none' : 'currentColor');
    this.arrows.setAttribute('d', ringArrows(outer, belt.direction));
    belt.rocks.forEach((rock, i) => {
      if (!this.dots[i]) {
        const dot = svg('circle', 'belt-dot');
        dot.setAttribute('r', '2.75');
        this.root.append(dot);
        this.dots.push(dot);
      }
      const dot = this.dots[i];
      const point = i >= belt.rocks.length - count && project(rock.pos);
      dot.style.display = point ? '' : 'none';
      if (point) dot.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
    });
  }

  dispose() {
    this.root.remove();
  }
}

// Fixed-size arrows keep the direction visible even at full-system zoom.
// The dashed line identifies the strongest response, not a predicted path.
export class WellGuide {
  private root = svg('svg', 'well-guide');
  private link = svg('path', 'well-link');
  private target = svg('circle', 'well-target');
  private marker = svg('g', 'well-marker');

  constructor(container: HTMLElement) {
    this.root.setAttribute('aria-hidden', 'true');
    this.target.setAttribute('r', '11');
    const center = svg('circle', 'well-center');
    center.setAttribute('r', '5');
    this.marker.append(center);
    for (const angle of [0, 90, 180, 270]) {
      const spoke = svg('g', 'well-spoke');
      spoke.setAttribute('transform', 'rotate(' + angle + ')');
      const arrow = svg('path', 'well-arrow');
      arrow.setAttribute('d', 'M29,0H16 M21,-5L16,0L21,5');
      spoke.append(arrow);
      this.marker.append(spoke);
    }
    this.root.append(this.link, this.target, this.marker);
    this.hide();
    container.append(this.root);
  }

  hide() {
    this.root.style.display = 'none';
  }

  update(camera: PerspectiveCamera, center: Vector3, reverse: boolean, body?: Vector3) {
    const project = projector(this.root, camera);
    const p = project(center);
    if (!p) return this.hide();
    this.root.style.display = '';
    this.root.classList.toggle('repel', reverse);
    this.marker.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
    const q = body && project(body);
    this.target.style.display = q ? '' : 'none';
    if (q) this.target.setAttribute('transform', 'translate(' + q.x + ' ' + q.y + ')');
    const length = q ? Math.hypot(q.x - p.x, q.y - p.y) : 0;
    if (q && length > 52) {
      const angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      this.link.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${angle})`);
      this.link.setAttribute('d', 'M32,0H' + (length - 13));
    } else this.link.setAttribute('d', '');
  }

  dispose() {
    this.root.remove();
  }
}
