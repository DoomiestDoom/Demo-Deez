import anchors from './futureAnchors.json' with { type: 'json' };
import { evolutionFor, orbitAt, solarAU } from './stellarEvolution.ts';
import { stellarAt, type StellarSample } from './stellarTracks.ts';
import { DAYS_PER_GYR } from './windOrbit.ts';

export { DAYS_PER_GYR };
export const WATCH_SECONDS = 80;
export const solarHistory = evolutionFor({})!;
export const FUTURE_ANCHOR_END = anchors.first + anchors.stride * (anchors.count - 1);

export function solarAge(day: number) {
  return solarHistory.reference.age + day / DAYS_PER_GYR;
}

export function ageDay(age: number) {
  return (age - solarHistory.reference.age) * DAYS_PER_GYR;
}

export const solarEnd = ageDay(solarHistory.track.points.at(-1)!.age);
const encounters = solarHistory.planets
  .filter((p) => Number.isFinite(p.engulfed))
  .map((p) => solarHistory.timeline.position(p.engulfed));

const peak = solarHistory.timeline.position(solarHistory.peak.age);
const pulses = solarHistory.timeline.position(
  solarHistory.track.points.find((s) => s.stage === 'Thermal pulses')!.age,
);

export function advanceSun(day: number, seconds: number) {
  const { timeline } = solarHistory;
  const u = timeline.position(solarAge(day));
  // Ease through both encounters and hold the very narrow peak in view.
  // Bound long frames so even resuming a suspended tab cannot skip them.
  const distance = Math.min(...encounters.map((x) => Math.abs(x - u) * WATCH_SECONDS));
  const fromPeak = Math.abs(peak - u) * WATCH_SECONDS;
  const pace = Math.min(
    0.22 + 0.78 * (distance / 0.9) ** 2,
    0.045 + 0.955 * (fromPeak / 0.58) ** 2,
    u > pulses && u < peak + 2 / WATCH_SECONDS ? 0.55 : 1,
  );
  return ageDay(timeline.ageAt(u + (pace * Math.min(seconds, 0.12)) / WATCH_SECONDS));
}

// The JPL states and their numerical interpolation use a fixed solar GM.
// Start the first wind segment at that same mass at the handoff, then
// meet the original stellar track at its next knot.
const start = { ...solarHistory.reference, age: solarAge(FUTURE_ANCHOR_END) };
export const solarWindTrack = {
  ...solarHistory.track,
  points: [start, ...solarHistory.track.points.filter((p) => p.age > start.age)],
};

// Use the same Earth–Moon perihelion as the contact calculation. The
// planet's position in the scene depends on the illustrative phase.
export function earthClearance(s: StellarSample) {
  const { planets, reference } = solarHistory;
  const { axis, peri } = orbitAt(planets[2], reference, s);
  const radius = s.radius * solarAU;
  return { age: s.age, axis, peri, radius, gap: peri - radius };
}

export const earthTrack = [solarHistory.reference, ...solarWindTrack.points].map(earthClearance);
// This track has positive gaps. For any d >= 0, peri - radius >= d
// iff (radius + d)(M + m) <= constant. Between knots radius and mass
// interpolate exponentially, so this product is convex and its maximum
// is at an endpoint. Checking the knots therefore finds the minimum gap.
export const closestEarthOrbit = earthTrack.reduce((a, b) => (b.gap < a.gap ? b : a));

// During Watch only, let 40 orbital days pass per second of the compressed
// stellar timeline. Keep the real stellar mass, dimensions and speed scale.
export const watchDay = (age: number) => solarHistory.timeline.position(age) * WATCH_SECONDS * 40;
export const watchStart = watchDay(start.age);
export const watchTrack = {
  ...solarWindTrack,
  points: solarWindTrack.points.map((p) => ({ ...p, age: (watchDay(p.age) - watchStart) / DAYS_PER_GYR })),
};

export function solarSample(day: number): StellarSample {
  return day <= FUTURE_ANCHOR_END ? solarHistory.reference : stellarAt(solarWindTrack, solarAge(day));
}

// Match the first photosphere/perihelion contact in the evolution view.
// A later contraction never restores a lost world, but rewinding does.
const contacts = solarHistory.planets.map((p) => ageDay(p.engulfed));
export function isEngulfed(index: number, day: number) {
  const planet = index === 9 ? 3 : index; // Moon follows the Earth.
  const contact = contacts[planet - 1];
  return Number.isFinite(contact) && day >= contact;
}
