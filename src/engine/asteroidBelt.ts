import { Vector3 } from 'three';
import { BASE_G } from './solar.ts';

const count = 26;
const colors = ['#A855F7', '#38BDF8', '#CBD5E1'];
type Attractor = { name: string; pos: Vector3; vel: Vector3; mass: number; radius: number };

// Sample once per gesture. Resizing the belt moves the same asteroids, and
// a release between frames still uses the latest pointer and attractor.
export function beltSeeds(random = Math.random) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + random() * 0.22;
    return {
      x: Math.cos(angle),
      z: Math.sin(angle),
      fraction: random(),
      height: (random() - 0.5) * 0.9,
      radius: 0.2 + random() * 0.14,
      color: colors[i % colors.length],
    };
  });
}

export function planBelt(
  start: Vector3,
  pointer: Vector3,
  dominant: Attractor | null,
  seeds: ReturnType<typeof beltSeeds>,
  gravity: number,
  solar: boolean,
  reverse: boolean,
) {
  const radius = Math.max(6, start.distanceTo(pointer));
  const anchor = dominant && dominant.pos.distanceTo(start) < radius * 0.75 ? dominant : null;
  const center = anchor?.pos ?? start;
  const inner = Math.max(anchor ? anchor.radius + 2.2 : 3.5, radius * 0.84);
  const outer = Math.max(inner + 1.6, radius * 1.14);
  const direction = reverse !== solar ? -1 : 1;
  // Preserve the sandbox launch speed, even for a free ring or low gravity.
  const mu = BASE_G * Math.max(0.2, gravity) * (anchor?.mass ?? 400);
  const rocks = seeds.map(({ x, z, fraction, height, radius, color }) => {
    const r = inner + fraction * (outer - inner);
    const speed = Math.sqrt(mu / r);
    const pos = center.clone().add(new Vector3(x * r, height, z * r));
    const vel = new Vector3(-z * speed * direction, 0, x * speed * direction);
    if (anchor) vel.add(anchor.vel);
    return { pos, vel, radius, color };
  });
  return { center, anchor: anchor?.name, radius, inner, outer, direction, rocks };
}

// spawnBody recycles the oldest asteroid first at capacity. Once those run
// out it recycles the first members of this belt, leaving the last ones.
export function beltCapacity(bodies: readonly { bodyClass: string }[], limit: number) {
  const free = limit - bodies.length;
  if (free >= count) return { count, replaced: 0 };
  const available = free + bodies.filter((body) => body.bodyClass === 'asteroid').length;
  const kept = Math.min(count, Math.max(1, available));
  return { count: kept, replaced: kept - free };
}
