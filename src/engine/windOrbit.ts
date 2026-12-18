import type { StellarSample, StellarTrack } from './stellarTracks.ts';

export const DAYS_PER_GYR = 365.25e9;

// Average of exp(x t) over 0 <= t <= 1, including flat portions of a track.
const exponentialMean = (x: number) => (x === 0 ? 1 : Math.expm1(x) / x);

/**
 * Adiabatic, isotropic mass loss. With a μ conserved, period scales as a².
 * See Veras et al. (2011), sections 2.4.2–3, https://arxiv.org/abs/1107.1239
 * Integrate n/n₀ = (μ/μ₀)² in days of the reference orbit, using the same
 * geometric mass interpolation as stellarAt. Computing time / current period
 * instead would make planets jump or run backwards during rapid winds.
 * restMass is the non-evolving part of the binary in solar masses.
 */
export function windOrbit(
  track: StellarTrack,
  reference: StellarSample,
  restMass: number,
  periodDays: number,
) {
  const initial = reference.mass + restMass;
  const phase = (days: number) => {
    const value = days % periodDays;
    return value < 0 ? value + periodDays : value;
  };
  const knots = track.points
    .filter((p) => p.age !== reference.age)
    .concat(reference)
    .sort((a, b) => a.age - b.age)
    .map((p) => ({
      day: (p.age - reference.age) * DAYS_PER_GYR,
      mass: p.mass,
      slope: 0, // d ln(M) / day
      phase: 0,
    }));
  type Knot = (typeof knots)[number];
  function integral(k: Knot, dt: number) {
    if (!k.slope) {
      // Reduce long spans on the constant-mass remnant before multiplying.
      const rate = ((k.mass + restMass) / initial) ** 2;
      return (dt % (periodDays / rate)) * rate;
    }
    const x = k.slope * dt;
    const m = k.mass / initial,
      c = restMass / initial;
    return dt * (m * m * exponentialMean(2 * x) + 2 * m * c * exponentialMean(x) + c * c);
  }
  // Cache the phase at each knot modulo one orbit. A seek is then just a
  // binary search and one partial interval, independent of the elapsed age.
  const origin = knots.findIndex((k) => k.day === 0);
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i],
      b = knots[i + 1];
    a.slope = Math.log(b.mass / a.mass) / (b.day - a.day);
    if (i >= origin) b.phase = phase(a.phase + integral(a, b.day - a.day));
  }
  for (let i = origin - 1; i >= 0; i--) {
    const a = knots[i],
      b = knots[i + 1];
    a.phase = phase(b.phase - integral(a, b.day - a.day));
  }
  const first = { ...knots[0], slope: 0 };
  return (elapsedDays: number) => {
    let i = 0,
      j = knots.length;
    while (j - i > 1) {
      const mid = (i + j) >> 1;
      if (knots[mid].day <= elapsedDays) i = mid;
      else j = mid;
    }
    const k = elapsedDays < first.day ? first : knots[i];
    const dt = elapsedDays - k.day;
    const mass = k.mass * Math.exp(k.slope * dt);
    return {
      scale: initial / (mass + restMass),
      phaseDays: phase(k.phase + integral(k, dt)),
      expansionPerDay: (-k.slope * mass) / (mass + restMass),
    };
  };
}
