import { Vector3 } from 'three';
import { BASE_G } from './solar.ts';

// This external field is independent of the gravity setting between bodies.
// The disk tracers use the same strength and softening in their own integrator.
export const wellSofteningSq = 4;
export const wellStrength = (reverse: boolean) => (reverse ? -1 : 1) * BASE_G * 650;

function coefficient(distanceSq: number, strength: number) {
  const d2 = distanceSq + wellSofteningSq;
  return strength / (d2 * Math.sqrt(d2));
}

export function addWellAcceleration(
  bodies: readonly { pos: Vector3; acc: Vector3 }[],
  center: Vector3,
  reverse: boolean,
) {
  const strength = wellStrength(reverse);
  const offset = new Vector3();
  for (const body of bodies) {
    offset.subVectors(center, body.pos);
    body.acc.addScaledVector(offset, coefficient(offset.lengthSq(), strength));
  }
}

// Compare only the added acceleration. With softening it peaks at √2
// scene units and falls back to zero at the center, so nearest can lose.
export function strongestWellEffect<T extends { pos: Vector3 }>(bodies: readonly T[], center: Vector3) {
  let best: { body: T; distance: number; acceleration: number } | undefined;
  for (const body of bodies) {
    const squared = center.distanceToSquared(body.pos);
    const distance = Math.sqrt(squared);
    const acceleration = distance * coefficient(squared, wellStrength(false));
    if (!best || acceleration > best.acceleration) best = { body, distance, acceleration };
  }
  return best;
}
