import { Vector3 } from 'three';
import data from './majorMoonSeries.json' with { type: 'json' };

// Planet-relative JPL SPK fits, in the same ecliptic Y-up frame as orbitAt.
// Times are TDB days since 2026-01-01 00:00. See docs/major-moons.md.
const radiansPerDay = (2 * Math.PI) / data.span;
const orbits = new Map(
  data.series.map((fit) => [fit.id, { ...fit, day: NaN, position: new Vector3(), velocity: new Vector3() }]),
);

export function hasMajorOrbit(id: number) {
  return orbits.has(id);
}

function evaluate(id: number, day: number) {
  const fit = orbits.get(id);
  if (!fit || !(day >= data.first && day < data.end)) return null;
  if (fit.day === day) return fit;
  const theta = radiansPerDay * day;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const { position, velocity, axes, scale } = fit;
  // Each triple holds a frequency increment and a complex amplitude. The first
  // series is the 2D trajectory in a plane fitted to the samples. The
  // second represents the height, so only its real part is used.
  for (const terms of [fit.plane, fit.pole]) {
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let cos = 0;
    let sin = 0;
    let k = 0;
    for (let i = 0; i < terms.length; i += 3) {
      k += terms[i];
      // Adjacent frequencies differ by theta. Periodically restart to
      // prevent roundoff from accumulating on long runs.
      if (i % 48 && terms[i] === 1) {
        const next = cos * c - sin * s;
        sin = sin * c + cos * s;
        cos = next;
      } else {
        cos = Math.cos(k * theta);
        sin = Math.sin(k * theta);
      }
      const a = terms[i + 1];
      const b = terms[i + 2];
      const real = a * cos - b * sin;
      const imag = a * sin + b * cos;
      x += real;
      y += imag;
      // d/dθ exp(ikθ) = ik exp(ikθ).
      vx -= k * imag;
      vy += k * real;
    }
    const [u, v, w] = axes;
    if (terms === fit.plane) {
      position.set(x * u[0] + y * v[0], x * u[1] + y * v[1], x * u[2] + y * v[2]);
      velocity.set(vx * u[0] + vy * v[0], vx * u[1] + vy * v[1], vx * u[2] + vy * v[2]);
    } else {
      position.x += x * w[0];
      position.y += x * w[1];
      position.z += x * w[2];
      velocity.x += vx * w[0];
      velocity.y += vx * w[1];
      velocity.z += vx * w[2];
    }
  }
  position.divideScalar(scale);
  velocity.multiplyScalar(radiansPerDay / scale);
  fit.day = day;
  return fit;
}

/** Geometric planet-relative position in kilometres, or null outside the fit. */
export function majorMoonPosition(id: number, day: number, out = new Vector3()) {
  const fit = evaluate(id, day);
  return fit && out.copy(fit.position);
}

/** Planet-relative velocity in kilometres per TDB day, or null outside the fit. */
export function majorMoonVelocity(id: number, day: number, out = new Vector3()) {
  const fit = evaluate(id, day);
  return fit && out.copy(fit.velocity);
}
