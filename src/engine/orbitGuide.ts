import type { BufferAttribute, Vector3 } from 'three';

// Sample the relative two-body orbit at equal steps in eccentric anomaly.
// The first vertex is the current position and LineLoop closes the last edge.
// A signed factor converts units and selects either side of a barycenter.
export function writeOrbitGuide(
  position: Vector3,
  velocity: Vector3,
  mu: number,
  buffer: BufferAttribute,
  factor = 1,
): boolean {
  const { count, itemSize } = buffer;
  if (itemSize !== 3 || count < 3 || !Number.isInteger(count)) return false;
  if (!(mu > 0) || !Number.isFinite(mu) || !Number.isFinite(factor)) return false;

  const r = position.length();
  const speedSq = velocity.lengthSq();
  // Vis-viva gives r/a. Reject escape speed within rounding error.
  const ratio = 2 - speedSq * (r / mu);
  if (!(r > 0 && ratio > 4 * Number.EPSILON)) return false;
  const a = r / ratio;
  const extent = 2 * a * Math.abs(factor);
  if (!Number.isFinite(buffer.array instanceof Float32Array ? Math.fround(extent) : extent)) return false;

  // Zero angular momentum degenerates to a radial line.
  const hx = position.y * velocity.z - position.z * velocity.y;
  const hy = position.z * velocity.x - position.x * velocity.z;
  const hz = position.x * velocity.y - position.y * velocity.x;
  const hSq = hx * hx + hy * hy + hz * hz;
  if (!(hSq > Number.EPSILON ** 2 * r * r * speedSq)) return false;

  // Lagrange f and g propagate the state through a change in eccentric
  // anomaly without needing a periapsis direction for nearly circular orbits.
  const radial = (a / mu) * position.dot(velocity);
  const tangent = r * Math.sqrt(a / mu);
  if (!Number.isFinite(radial) || !Number.isFinite(tangent)) return false;
  const step = (2 * Math.PI) / count;
  const c = Math.cos(step);
  const s = Math.sin(step);
  let cos = 1;
  let sin = 0;
  for (let i = 0; i < count; i++) {
    const f = 1 - (1 - cos) / ratio;
    const g = radial * (1 - cos) + tangent * sin;
    buffer.setXYZ(
      i,
      factor * (f * position.x + g * velocity.x),
      factor * (f * position.y + g * velocity.y),
      factor * (f * position.z + g * velocity.z),
    );
    const next = cos * c - sin * s;
    sin = sin * c + cos * s;
    cos = next;
  }
  buffer.needsUpdate = true;
  return true;
}
