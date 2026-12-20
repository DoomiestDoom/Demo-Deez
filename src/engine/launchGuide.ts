import { Vector3, type PerspectiveCamera } from 'three';
import { launchTangent } from './physics';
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
    const { clientWidth: width, clientHeight: height } = this.root.parentElement!;
    const v = new Vector3();
    const project = (point: Vector3) => {
      v.copy(point).project(camera);
      if (!(Math.abs(v.z) <= 1)) return;
      return { x: ((1 + v.x) * width) / 2, y: ((1 - v.y) * height) / 2 };
    };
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
