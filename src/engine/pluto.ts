import { Vector3 } from 'three';
import data from './plutoSeries.json' with { type: 'json' };

// JPL PLU060, with the Sun and Pluto system barycenter from DE440.
// scripts/pluto-series.py fits position series to geometric SPK vectors.
// Times are TDB days from 2026-01-01, distances are km in the app's Y-up
// ecliptic frame, and gravitational parameters are in km³/s².
const tau = 2 * Math.PI;
const [barycenter, ...moons] = data.series.map((series) => ({
  ...series,
  day: NaN,
  position: new Vector3(),
}));
export const PLUTO_GM = data.plutoGM;
export const CHARON_GM = moons[0].gm;
export const PLUTO_END = data.end;

export function isPlutoDate(day: number) {
  return day >= data.first && day < data.end;
}

// Each triple stores the integer frequency k and a scaled complex coefficient.
// Reuse exp(iθ) for adjacent bins, periodically refreshing to limit roundoff.
function evaluate(series: typeof barycenter, day: number) {
  if (series.day === day) return series.position;
  const theta = (tau * day) / data.span;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const axes = series.id === 9 ? data.sunAxes : data.axes;
  const out = series.position.set(0, 0, 0);
  for (const terms of [series.plane, series.pole]) {
    let real = 0;
    let imag = 0;
    let cos = 0;
    let sin = 0;
    for (let i = 0; i < terms.length; i += 3) {
      const k = terms[i];
      if (i % 48 && k === terms[i - 3] + 1) {
        const next = cos * c - sin * s;
        sin = sin * c + cos * s;
        cos = next;
      } else {
        cos = Math.cos(k * theta);
        sin = Math.sin(k * theta);
      }
      const a = terms[i + 1];
      const b = terms[i + 2];
      real += a * cos - b * sin;
      imag += a * sin + b * cos;
    }
    if (terms === series.plane) {
      out.set(
        real * axes[0][0] + imag * axes[1][0],
        real * axes[0][1] + imag * axes[1][1],
        real * axes[0][2] + imag * axes[1][2],
      );
    } else {
      out.x += real * axes[2][0];
      out.y += real * axes[2][1];
      out.z += real * axes[2][2];
    }
  }
  series.day = day;
  return out.divideScalar(series.scale);
}

// Heliocentric position of the common center, separate from Pluto itself.
export function plutoBarycenter(day: number, out = new Vector3()) {
  if (!isPlutoDate(day)) throw new RangeError('Outside the Pluto ephemeris');
  return out.copy(evaluate(barycenter, day));
}

const pole = new Vector3().fromArray(data.axes[2]);
// Mean periods in PLU060, ordered by NAIF ID from Charon through Styx.
const periods = [6.38722211, 24.85472238, 38.20202466, 32.16799272, 20.16188663];
export const CHARON_PERIOD = periods[0];
function moonPosition(index: number, day: number) {
  const moon = moons[index];
  if (isPlutoDate(day)) return evaluate(moon, day);
  // Edited sandbox scenes can run past the calendar. Continue in phase
  // from its nearest edge, never wrap or extrapolate the Fourier fit.
  const edge = day < data.first ? data.first : data.end;
  const phase = ((day - edge) % periods[index]) / periods[index];
  return evaluate(moon, edge)
    .clone()
    .applyAxisAngle(pole, tau * phase);
}

// Local position relative to the six-body Pluto system barycenter. A
// two-body mass ratio would miss the small moons' displacement of Pluto.
// Copy results so a caller converting units cannot mutate the cached state.
export function plutoPosition(id: number, day: number, out = new Vector3()) {
  if (!Number.isFinite(day)) throw new RangeError('Invalid Pluto date');
  if (id === 999) {
    out.set(0, 0, 0);
    for (let i = 0; i < moons.length; i++) {
      out.addScaledVector(moonPosition(i, day), moons[i].gm);
    }
    return out.divideScalar(-PLUTO_GM);
  }
  if (!Number.isInteger(id) || id < 901 || id > 905) throw new RangeError('Unknown Pluto satellite');
  return out.copy(moonPosition(id - 901, day));
}
