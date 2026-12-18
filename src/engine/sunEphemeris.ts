import { Vector3 } from 'three';
import { MAX_DAY, MIN_DAY } from './calendar.ts';
import { KM_PER_UNIT, SPEED_KMS } from './solar.ts';
import data from './sunSeries.json' with { type: 'json' };

const { first, span, terms, scale, coefficients } = data;
const positionScale = 1 / (scale * KM_PER_UNIT);
const velocityScale = 2 / (span * 86400 * scale * SPEED_KMS);

// Geometric Sun (10) relative to the Solar System barycenter (0).
// Input is TDB days since SOLAR_EPOCH. Both outputs use scene units.
// Each DE440s record covers 16 days. See docs/sun-ephemeris.md.
export function sunState(day: number, pos = new Vector3(), vel = new Vector3()) {
  if (!(day >= MIN_DAY && day <= MAX_DAY)) return null;
  const record = Math.floor((day - first) / span);
  const t = (day - (first + (record + 0.5) * span)) * (2 / span);
  const start = record * terms * 3;
  pos.fromArray(coefficients, start);
  vel.set(0, 0, 0);

  // T₀ = 1, T₁ = t. Evaluate the polynomial and its analytic derivative
  // together, including at record boundaries where t is exactly -1.
  let previous = 1;
  let p = t;
  let previousDerivative = 0;
  let d = 1;
  for (let i = start + 3; i < start + terms * 3; i += 3) {
    const x = coefficients[i];
    const y = coefficients[i + 1];
    const z = coefficients[i + 2];
    pos.x += p * x;
    pos.y += p * y;
    pos.z += p * z;
    vel.x += d * x;
    vel.y += d * y;
    vel.z += d * z;
    const next = 2 * t * p - previous;
    const nextDerivative = 2 * (p + t * d) - previousDerivative;
    previous = p;
    p = next;
    previousDerivative = d;
    d = nextDerivative;
  }
  pos.multiplyScalar(positionScale);
  vel.multiplyScalar(velocityScale);
  return { pos, vel };
}
