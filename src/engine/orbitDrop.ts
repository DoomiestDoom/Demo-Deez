import type { Vector3 } from 'three';
import type { DropPreview } from '../types';
import { touching, type Particle } from './physics.ts';

type Body = Particle & { name: string };
type Ring = { center: Vector3; radial: Vector3; tangent: Vector3 };

// The orbit is relative to the moving attractor. Use the release velocity
// itself so the tilt, direction and period follow the scene's force law.
export function previewDrop(
  bodies: readonly Body[],
  primary: Body | null,
  start: Vector3,
  velocity: Vector3,
  radius: number,
  reverse: boolean,
  recycled?: Body,
): { readout: DropPreview; ring?: Ring } {
  if (!primary) return { readout: { state: 'drop', kind: 'empty' } };
  const drop = { pos: start, radius };
  const contact = bodies.find((b) => b !== recycled && touching(b, drop));
  if (contact) return { readout: { state: 'drop', kind: 'contact', anchor: contact.name } };
  const anchor = primary.name;
  if (primary === recycled) return { readout: { state: 'drop', kind: 'recycled', anchor } };
  const tangent = velocity.clone().sub(primary.vel);
  const speed = tangent.length();
  if (!speed) return { readout: { state: 'drop', kind: 'drift', anchor } };
  const radial = start.clone().sub(primary.pos);
  const distance = radial.length();
  const period = (2 * Math.PI * distance) / speed;
  return {
    readout: { state: 'drop', kind: 'orbit', anchor, reverse, distance, speed, period },
    ring: { center: primary.pos, radial, tangent: tangent.setLength(distance) },
  };
}
