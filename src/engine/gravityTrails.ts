import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Line, LineBasicMaterial, Vector3 } from 'three';
import type { ExoGravity, GravityBody } from './exoGravity.ts';
import type { Group, Scope, VisitSystem } from './multipleSystems.ts';

// Keep actual substeps, including on frames covering several revolutions.
// The mirrored buffer lets the GPU draw a contiguous line across wraps.
const capacity = 768;
class Trail {
  private points = new BufferAttribute(new Float32Array(capacity * 6), 3).setUsage(DynamicDrawUsage);
  private next = 0;
  private count = 0;
  private last = -Infinity;
  readonly line: Line<BufferGeometry, LineBasicMaterial>;
  readonly offset: number;
  readonly spacing: number;
  constructor(offset: number, spacing: number, color: string) {
    this.offset = offset;
    this.spacing = spacing;
    const geometry = new BufferGeometry().setAttribute('position', this.points);
    geometry.setDrawRange(0, 0);
    this.line = new Line(
      geometry,
      new LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.line.frustumCulled = false;
  }
  append(jd: number, x: number, y: number, z: number) {
    if (jd - this.last >= this.spacing) {
      this.next = (this.next + 1) % capacity;
      this.count = Math.min(capacity, this.count + 1);
      this.last = jd;
    }
    this.points.setXYZ(this.next, x, y, z);
    this.points.setXYZ(this.next + capacity, x, y, z);
  }
  draw(center?: Vector3) {
    if (center) this.line.position.copy(center);
    this.line.geometry.setDrawRange(this.next + capacity + 1 - this.count, this.count);
    this.points.needsUpdate = true;
  }
}

export class GravityTrails {
  readonly trails = new Map<GravityBody['key'], Trail>();
  private weights: { offset: number; weight: number }[] = [];
  readonly gravity: ExoGravity;
  readonly scope: Scope | undefined;
  constructor(
    gravity: ExoGravity,
    system: VisitSystem,
    scope: Scope | undefined,
    colors: Map<GravityBody['key'], string>,
  ) {
    this.gravity = gravity;
    this.scope = scope;
    // In a zoomed view, subtract the *then-current* local center at every
    // integration step. This keeps a planet's trail attached to a moving pair.
    const members = new Set<GravityBody['key']>();
    function include(group: Group, withPlanets = true) {
      if (group.children) for (const child of group.children) include(child);
      else members.add(group.name);
      if (withPlanets) for (const orbit of group.orbits) members.add(orbit.planet);
    }
    if (scope) include(scope.group, scope.kind === 'planets');
    const total = gravity.bodies.reduce((sum, b) => sum + (members.has(b.key) ? b.mass : 0), 0);
    const initial = new Float64Array(gravity.bodies.length * 3);
    gravity.bodies.forEach(({ key, mass, position }, i) => {
      if (scope && !members.has(key)) return;
      if (scope && mass) this.weights.push({ offset: 3 * i, weight: mass / total });
      position.toArray(initial, 3 * i);
      const period =
        typeof key === 'string'
          ? (scope?.period ?? system.hierarchy?.tracks.find((t) => t.child.name === key)?.path.period)
          : system.orbits.find((o) => o.planet === key)?.period;
      this.trails.set(key, new Trail(i * 3, (period ?? 0) / 300, colors.get(key)!));
    });
    this.sample(gravity.jd, initial);
  }

  sample = (jd: number, positions: Float64Array) => {
    let x = 0,
      y = 0,
      z = 0;
    for (const { offset: i, weight } of this.weights) {
      x += positions[i] * weight;
      y += positions[i + 1] * weight;
      z += positions[i + 2] * weight;
    }
    for (const trail of this.trails.values()) {
      const i = trail.offset;
      trail.append(jd, positions[i] - x, positions[i + 1] - y, positions[i + 2] - z);
    }
  };
  dispose() {
    for (const { line } of this.trails.values()) {
      line.removeFromParent();
      line.geometry.dispose();
      line.material.dispose();
    }
  }
}
