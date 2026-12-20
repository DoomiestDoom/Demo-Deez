import { Vector3 } from 'three';
import { haloSq } from './galaxy.ts';
import { BASE_G, DAYS_PER_UNIT, KM_PER_UNIT, SPEED_KMS } from './solar.ts';
import { solarFrame } from './solarRotation.ts';
import type { CollisionMode } from '../types';

// The live scene and the launch preview share these calculations. No render
// objects, sound effects or clocks are needed to advance a system.
export interface Particle {
  galaxyIndex?: 0 | 1;
  solarIndex?: number;
  mass: number;
  radius: number;
  pos: Vector3;
  vel: Vector3;
  acc: Vector3;
}

const SOFTENING_SQ = 0.06;
const earthPole = solarFrame(3).axis;
const earthRadius = 6378.1366 / KM_PER_UNIT;
// Earth's quadrupole field, J2 ≈ 1.08263e-3 (NASA ILRS, Cheng et al. 2008).
// https://ilrs.cddis.eosdis.nasa.gov/lw16/docs/presentations/sci_7_Cheng.pdf
const quadrupole = 1.5 * 1.08263e-3 * earthRadius ** 2;

function lunarPerturbation(earth: Particle, moon: Particle, G: number) {
  const r = moon.pos.clone().sub(earth.pos);
  const d2 = r.lengthSq();
  if (d2 <= earth.radius ** 2) return;
  const z = r.dot(earthPole);
  const correction = r.multiplyScalar((5 * z * z) / d2 - 1).addScaledVector(earthPole, -2 * z);
  const scale = (G * quadrupole) / d2 ** 2.5;
  moon.acc.addScaledVector(correction, earth.mass * scale);
  earth.acc.addScaledVector(correction, -moon.mass * scale);
}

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
      // Solar bodies have physical radii. Softening at the sandbox scale
      // would noticeably change Mercury's perihelion and orbital period.
      const softening =
        a.galaxyIndex !== undefined || b.galaxyIndex !== undefined
          ? haloSq
          : a.solarIndex === undefined && b.solarIndex === undefined
            ? SOFTENING_SQ
            : 0;
      const d2 = x * x + y * y + z * z + softening;
      if (!d2) continue;
      const f = G / (d2 * Math.sqrt(d2));
      a.acc.x += x * f * b.mass;
      a.acc.y += y * f * b.mass;
      a.acc.z += z * f * b.mass;
      b.acc.x -= x * f * a.mass;
      b.acc.y -= y * f * a.mass;
      b.acc.z -= z * f * a.mass;
      if (a.galaxyIndex !== undefined && b.galaxyIndex !== undefined) {
        // Overlapping halos absorb orbital energy. This illustrative drag
        // damps relative motion with equal and opposite momentum changes.
        const drag = (0.58 * Math.sqrt(G / BASE_G) * Math.exp(-(d2 - haloSq) / 240)) / (a.mass + b.mass);
        const dv = b.vel.clone().sub(a.vel);
        a.acc.addScaledVector(dv, drag * b.mass);
        b.acc.addScaledVector(dv, -drag * a.mass);
      }
      if (a.solarIndex === 3 && b.solarIndex === 9) lunarPerturbation(a, b, G);
      if (a.solarIndex === 9 && b.solarIndex === 3) lunarPerturbation(b, a, G);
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

// Fourth-order symmetric composition of Verlet (Yoshida, 1990).
// Check contacts only at full step boundaries, outside the negative substep.
const w = 1 / (2 - Math.cbrt(2));
export const SOLAR_STEP = 0.025 / DAYS_PER_UNIT;
const lightSpeedSq = (299792.458 / SPEED_KMS) ** 2;

// Leading Schwarzschild correction from the Sun, in heliocentric coordinates.
// Split this small velocity-dependent term around the Newtonian step so it
// uses endpoint velocities, never Verlet's intermediate half-step velocities.
// https://repository.tudelft.nl/file/File_08900905-9cc8-4341-855c-8ffd3d99e688 (eq. 4.10)
function solarKick(bodies: Particle[], dt: number, G: number) {
  const sun = bodies.find((b) => b.solarIndex === 0);
  if (!sun || !G) return;
  const mu = G * sun.mass;
  const r = new Vector3(),
    v = new Vector3();
  for (const b of bodies) {
    if (b === sun) continue;
    const distance = r.subVectors(b.pos, sun.pos).length();
    if (distance <= sun.radius) continue;
    v.subVectors(b.vel, sun.vel);
    const k = (dt * mu) / (lightSpeedSq * distance ** 3);
    b.vel.addScaledVector(r, k * ((4 * mu) / distance - v.lengthSq()));
    b.vel.addScaledVector(v, k * 4 * r.dot(v));
  }
}

export function integrateSolar(bodies: Particle[], h: number, refresh: () => void, G: number) {
  solarKick(bodies, h / 2, G);
  integrate(bodies, w * h, refresh);
  integrate(bodies, (1 - 2 * w) * h, refresh);
  integrate(bodies, w * h, refresh);
  solarKick(bodies, h / 2, G);
}

// A tangent in the launch plane, including when the primary is above it.
export function launchTangent(r: Vector3) {
  const tangent = new Vector3(-r.z, 0, r.x);
  if (tangent.lengthSq() === 0) tangent.x = 1;
  return tangent;
}

export function circularVelocity(
  pos: Vector3,
  primary: Particle,
  mass: number,
  G: number,
  retrograde = false,
) {
  const r = pos.clone().sub(primary.pos);
  const d2 =
    r.lengthSq() +
    (primary.galaxyIndex !== undefined ? haloSq : primary.solarIndex === undefined ? SOFTENING_SQ : 0);
  if (!d2) return primary.vel.clone();
  // For a softened force, angular velocity squared is G (M + m) / (r² + ε²)³ᐟ².
  const omega = Math.sqrt((G * (primary.mass + mass)) / (d2 * Math.sqrt(d2)));
  const tangent = launchTangent(r);
  tangent.setLength(r.length() * omega * (retrograde ? -1 : 1));
  return primary.vel.clone().add(tangent);
}

/** Instantaneous two-body estimate for the inspector and the launch readout. */
export function describeOrbit(pos: Vector3, vel: Vector3, mass: number, primary: Omit<Particle, 'acc'>, G: number) {
  const r = pos.clone().sub(primary.pos);
  const v = vel.clone().sub(primary.vel);
  const d = r.length();
  const mu = G * (primary.mass + mass);
  if (!d || !mu) return null;
  const solar = primary.solarIndex !== undefined;
  const softened = solar ? d : Math.sqrt(d * d + (primary.galaxyIndex === undefined ? SOFTENING_SQ : haloSq));
  const escape = 0.5 * v.lengthSq() >= mu / softened;
  // Match the effective central force at this radius for osculating elements.
  const effectiveMu = mu * (d / softened) ** 3;
  const h = new Vector3().crossVectors(r, v);
  const eccentricityVector = v.cross(h).divideScalar(effectiveMu).sub(r.divideScalar(d));
  const eccentricity = eccentricityVector.length();
  const circular = eccentricity < (solar ? 1e-6 : 0.15);
  const state = escape ? 'escape' : circular ? 'circular' : 'elliptical';
  const inclination = h.lengthSq()
    ? (Math.acos(Math.max(-1, Math.min(1, h.y / h.length()))) * 180) / Math.PI
    : null;
  const axis = 1 / (2 / d - vel.distanceToSquared(primary.vel) / mu);
  const period = axis > 0 ? 2 * Math.PI * Math.sqrt(axis ** 3 / mu) : null;
  // Circular speed follows the local force. Escape speed depends on the
  // potential, so their ratio need not be √2 in a softened gravity field.
  const circularSpeed = Math.sqrt(effectiveMu / d);
  const escapeSpeed = Math.sqrt((2 * mu) / softened);
  return { eccentricity, eccentricityVector, axis, state, inclination, period, circularSpeed, escapeSpeed } as const;
}

type Sphere = Pick<Particle, 'pos' | 'radius' | 'solarIndex'>;

function contactDistance(a: Sphere, b: Sphere) {
  return (a.radius + b.radius) * (a.solarIndex === undefined && b.solarIndex === undefined ? 0.92 : 1);
}

export function touching(a: Sphere, b: Sphere) {
  const distance = contactDistance(a, b);
  return a.pos.distanceToSquared(b.pos) < distance * distance;
}

/** Separate overlapped centers, apply an impulse, and report approach speed. */
export function bounce(a: Particle, b: Particle) {
  const normal = b.pos.clone().sub(a.pos);
  const distance = normal.length();
  if (distance) normal.divideScalar(distance);
  else normal.set(1, 0, 0);
  const total = a.mass + b.mass;
  const overlap = contactDistance(a, b) - distance;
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
  return {
    galaxyIndex: b.galaxyIndex,
    solarIndex: b.solarIndex,
    mass: b.mass,
    radius: b.radius,
    pos: b.pos.clone(),
    vel: b.vel.clone(),
    acc: new Vector3(),
  };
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
  const solar = scene.some((b) => b.solarIndex !== undefined);
  const steps = bodies.length <= 20 ? (solar ? 24 : 5) : bodies.length <= 60 ? 3 : 2;
  const step = solar ? integrateSolar : integrate;
  const h = solar ? SOLAR_STEP : Math.min(1 / 60, 1 / (24 * steps));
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
      step(bodies, h, refresh, G);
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
