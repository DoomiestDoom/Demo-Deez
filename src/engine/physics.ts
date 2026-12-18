import { Vector3 } from 'three';
import type { CollisionMode } from '../types';

// The live scene and the launch preview share these calculations. No render
// objects, sound effects or clocks are needed to advance a system.
export interface Particle {
  mass: number;
  radius: number;
  pos: Vector3;
  vel: Vector3;
  acc: Vector3;
}

const SOFTENING_SQ = 0.06;

export function gravity(bodies: Particle[], G: number, sources = bodies.length) {
  for (const b of bodies) b.acc.set(0, 0, 0);
  if (!G) return;
  for (let i = 0; i < sources; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      const x = b.pos.x - a.pos.x;
      const y = b.pos.y - a.pos.y;
      const z = b.pos.z - a.pos.z;
      const d2 = x * x + y * y + z * z + SOFTENING_SQ;
      const f = G / (d2 * Math.sqrt(d2));
      a.acc.x += x * f * b.mass;
      a.acc.y += y * f * b.mass;
      a.acc.z += z * f * b.mass;
      b.acc.x -= x * f * a.mass;
      b.acc.y -= y * f * a.mass;
      b.acc.z -= z * f * a.mass;
    }
  }
}

/** Velocity Verlet. Accelerations must be current on entry. */
export function integrate(bodies: Particle[], h: number, refresh: () => void) {
  for (const body of bodies) {
    body.vel.addScaledVector(body.acc, h * 0.5);
    body.pos.addScaledVector(body.vel, h);
  }
  refresh();
  for (const body of bodies) body.vel.addScaledVector(body.acc, h * 0.5);
}

export function circularVelocity(
  pos: Vector3,
  primary: Particle,
  mass: number,
  G: number,
  retrograde = false,
) {
  const r = pos.clone().sub(primary.pos);
  const d2 = r.lengthSq() + SOFTENING_SQ;
  // For a softened force, angular velocity squared is G (M + m) / (r² + ε²)³ᐟ².
  const omega = Math.sqrt((G * (primary.mass + mass)) / (d2 * Math.sqrt(d2)));
  const tangent = new Vector3(-r.z, 0, r.x);
  if (tangent.lengthSq() === 0) tangent.x = 1;
  tangent.setLength(r.length() * omega * (retrograde ? -1 : 1));
  return primary.vel.clone().add(tangent);
}

/** Instantaneous two-body estimate for the inspector and the launch readout. */
export function describeOrbit(pos: Vector3, vel: Vector3, mass: number, primary: Particle, G: number) {
  const r = pos.clone().sub(primary.pos);
  const v = vel.clone().sub(primary.vel);
  const d = r.length();
  const mu = G * (primary.mass + mass);
  if (!d || !mu) return null;
  const softened = Math.sqrt(d * d + SOFTENING_SQ);
  const escape = 0.5 * v.lengthSq() >= mu / softened;
  // Match the effective central force at this radius for osculating elements.
  const effectiveMu = mu * (d / softened) ** 3;
  const h = new Vector3().crossVectors(r, v);
  const eccentricity = v.cross(h).divideScalar(effectiveMu).sub(r.divideScalar(d)).length();
  const state = escape ? 'escape' : eccentricity < 0.15 ? 'circular' : 'elliptical';
  return { eccentricity, state } as const;
}

export function touching(a: Particle, b: Particle) {
  const distance = (a.radius + b.radius) * 0.92;
  return a.pos.distanceToSquared(b.pos) < distance * distance;
}

/** Separate overlapped centers, apply an impulse, and report approach speed. */
export function bounce(a: Particle, b: Particle) {
  const normal = b.pos.clone().sub(a.pos);
  const distance = normal.length();
  if (distance) normal.divideScalar(distance);
  else normal.set(1, 0, 0);
  const total = a.mass + b.mass;
  const overlap = (a.radius + b.radius) * 0.92 - distance;
  a.pos.addScaledVector(normal, (-overlap * b.mass) / total);
  b.pos.addScaledVector(normal, (overlap * a.mass) / total);
  const speed = Math.max(0, a.vel.dot(normal) - b.vel.dot(normal));
  const impulse = ((1 + 0.88) * speed) / total;
  a.vel.addScaledVector(normal, -impulse * b.mass);
  b.vel.addScaledVector(normal, impulse * a.mass);
  return speed;
}

export function merge(survivor: Particle, absorbed: Particle) {
  const total = survivor.mass + absorbed.mass;
  survivor.pos.lerp(absorbed.pos, absorbed.mass / total);
  survivor.vel.lerp(absorbed.vel, absorbed.mass / total);
  survivor.mass = total;
  survivor.radius = Math.cbrt(survivor.radius ** 3 + absorbed.radius ** 3);
}

function copyParticle(b: Omit<Particle, 'acc'>): Particle {
  return { mass: b.mass, radius: b.radius, pos: b.pos.clone(), vel: b.vel.clone(), acc: new Vector3() };
}

/** Forecast up to first contact, without moving live objects or firing effects. */
export function forecast(
  scene: Particle[],
  launch: Omit<Particle, 'acc'>,
  positions: Float32Array,
  G: number,
  mode: CollisionMode,
) {
  const projectile = copyParticle(launch);
  const bodies = scene.map(copyParticle);
  // In dense belts, skip only interactions between minor bodies. Every body
  // still moves, interacts with the launch, and can intercept its path.
  // Budget roughly 400 pairs per integration step, with at least five
  // gravitational sources in addition to the projectile in larger scenes.
  const limit = Math.max(6, Math.floor(400 / (scene.length + 1)));
  if (bodies.length + 1 > limit) bodies.sort((a, b) => b.mass - a.mass);
  bodies.unshift(projectile);
  const refresh = () => gravity(bodies, G, Math.min(bodies.length, limit));
  const steps = bodies.length <= 20 ? 5 : bodies.length <= 60 ? 3 : 2;
  const h = Math.min(1 / 60, 1 / (24 * steps));
  let count = 0;
  const save = () => {
    projectile.pos.toArray(positions, 3 * count);
    count++;
  };
  save();
  if (scene.some((b) => touching(projectile, b))) return { count, impact: true };
  refresh();
  while (count < positions.length / 3) {
    for (let s = 0; s < steps; s++) {
      integrate(bodies, h, refresh);
      let changed = false;
      for (let i = 0; i < Math.min(limit, bodies.length); i++) {
        const a = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          if (!touching(a, b)) continue;
          if (a === projectile) {
            save();
            return { count, impact: true };
          }
          // Keep background impacts in the forecast. Approximate random
          // shatter debris by its center of mass rather than generating FX.
          if (mode === 'bounce') bounce(a, b);
          else {
            merge(a, b);
            bodies.splice(j--, 1);
          }
          changed = true;
        }
      }
      if (changed) refresh();
    }
    save();
  }
  return { count, impact: false };
}
